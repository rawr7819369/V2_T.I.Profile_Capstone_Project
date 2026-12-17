BEGIN;

-- Disable RLS for migration
ALTER TABLE profiles DISABLE ROW LEVEL SECURITY;
ALTER TABLE audit_logs DISABLE ROW LEVEL SECURITY;

-- Drop existing policies to avoid conflicts
DROP POLICY IF EXISTS "Users can view all profiles" ON profiles;
DROP POLICY IF EXISTS "Users can update own profile" ON profiles;
DROP POLICY IF EXISTS "Admins can update profiles" ON profiles;

DROP POLICY IF EXISTS "Users can view audit logs" ON audit_logs;
DROP POLICY IF EXISTS "Users can insert audit logs" ON audit_logs;

DROP POLICY IF EXISTS "Users can view documents in their department" ON documents;
DROP POLICY IF EXISTS "Staff can insert documents" ON documents;
DROP POLICY IF EXISTS "Admins can update documents" ON documents;
DROP POLICY IF EXISTS "Admins can delete documents" ON documents;

CREATE OR REPLACE FUNCTION public.normalize_department_key(value TEXT)
RETURNS TEXT
LANGUAGE SQL
IMMUTABLE
PARALLEL SAFE
AS $$
    WITH raw_values AS (
        SELECT
            lower(regexp_replace(coalesce(value, ''), '[^a-z0-9]+', '', 'g')) AS full_key,
            lower(regexp_replace(split_part(coalesce(value, ''), '(', 1), '[^a-z0-9]+', '', 'g')) AS prefix_key,
            lower(regexp_replace(coalesce(substring(value FROM '\(([^)]+)\)'), ''), '[^a-z0-9]+', '', 'g')) AS inner_key
    ),
    aliases(alias_key, department_key) AS (
        VALUES
            ('ccs', 'ccs'), ('collegeofcomputerstudies', 'ccs'),
            ('cea', 'cea'), ('collegeofengineering', 'cea'),
            ('cbe', 'cbe'), ('collegeofbusiness', 'cbe'),
            ('cas', 'cas'), ('collegeofartsandsciences', 'cas'),
            ('chs', 'chs'), ('collegeofhealthsciences', 'chs'),
            ('coe', 'coe'), ('collegeofeducation', 'coe'),
            ('hr', 'hr'), ('hrdepartment', 'hr'),
            ('finance', 'finance'), ('financedepartment', 'finance'),
            ('library', 'library'), ('admissions', 'admissions'),
            ('registrar', 'registrar'),
            ('itadmin', 'itadmin'), ('itadministration', 'itadmin'),
            ('itso', 'itso'),
            ('executiveoffice', 'executiveoffice'),
            ('graduateschool', 'graduateschool'),
            ('guidancecenter', 'guidancecenter'),
            ('guidanceandcounselingcenter', 'guidancecenter'),
            ('clinic', 'clinic'), ('clinicmedicaldental', 'clinic'),
            ('alumnioffice', 'alumnioffice'),
            ('mathphysics', 'mathphysics'), ('mathandphysics', 'mathphysics'),
            ('general', 'general'), ('generalinstitution', 'general')
    )
    SELECT coalesce(
        (
            SELECT aliases.department_key
            FROM aliases
            WHERE aliases.alias_key IN (
                raw_values.full_key,
                raw_values.prefix_key,
                raw_values.inner_key
            )
            LIMIT 1
        ),
        nullif(raw_values.prefix_key, ''),
        raw_values.full_key
    )
    FROM raw_values;
$$;

CREATE POLICY "Users can view documents in their department" ON documents FOR SELECT USING (
    EXISTS (
        SELECT 1
        FROM profiles AS current_profile
        WHERE current_profile.id = auth.uid()
          AND (
              current_profile.role = 'super-admin'
              OR (
                  nullif(public.normalize_department_key(documents.department_id), '') IS NOT NULL
                  AND public.normalize_department_key(documents.department_id)
                      = public.normalize_department_key(current_profile.department)
              )
          )
    )
);

CREATE POLICY "Staff can insert documents" ON documents FOR INSERT WITH CHECK (
    uploaded_by_uid = auth.uid()::text
    AND EXISTS (
        SELECT 1
        FROM profiles AS current_profile
        WHERE current_profile.id = auth.uid()
          AND (
              current_profile.role = 'super-admin'
              OR (
                  nullif(public.normalize_department_key(documents.department_id), '') IS NOT NULL
                  AND public.normalize_department_key(documents.department_id)
                      = public.normalize_department_key(current_profile.department)
              )
          )
    )
);

CREATE POLICY "Admins can update documents" ON documents FOR UPDATE
USING (
    EXISTS (
        SELECT 1
        FROM profiles AS current_profile
        WHERE current_profile.id = auth.uid()
          AND (
              current_profile.role = 'super-admin'
              OR (
                  nullif(public.normalize_department_key(documents.department_id), '') IS NOT NULL
                  AND public.normalize_department_key(documents.department_id)
                      = public.normalize_department_key(current_profile.department)
                  AND (
                      current_profile.role = 'admin'
                      OR auth.uid()::text = ANY(documents.assigned_to)
                  )
              )
          )
    )
)
WITH CHECK (
    EXISTS (
        SELECT 1
        FROM profiles AS current_profile
        WHERE current_profile.id = auth.uid()
          AND (
              current_profile.role = 'super-admin'
              OR (
                  nullif(public.normalize_department_key(documents.department_id), '') IS NOT NULL
                  AND public.normalize_department_key(documents.department_id)
                      = public.normalize_department_key(current_profile.department)
                  AND (
                      current_profile.role = 'admin'
                      OR auth.uid()::text = ANY(documents.assigned_to)
                  )
              )
          )
    )
);

CREATE POLICY "Admins can delete documents" ON documents FOR DELETE USING (
    EXISTS (
        SELECT 1
        FROM profiles AS current_profile
        WHERE current_profile.id = auth.uid()
          AND (
              current_profile.role = 'super-admin'
              OR (
                  current_profile.role = 'admin'
                  AND nullif(public.normalize_department_key(documents.department_id), '') IS NOT NULL
                  AND public.normalize_department_key(documents.department_id)
                      = public.normalize_department_key(current_profile.department)
              )
          )
    )
);

ALTER TABLE documents ENABLE ROW LEVEL SECURITY;

COMMIT;