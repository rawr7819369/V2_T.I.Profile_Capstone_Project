-- T.I.Pro-File Supabase Database Schema

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- USERS TABLE
-- Supabase Auth users are linked through auth.users(id).
-- firebase_uid is retained as a legacy compatibility field.
CREATE TABLE IF NOT EXISTS profiles (
    id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    firebase_uid TEXT UNIQUE NOT NULL,
    email TEXT NOT NULL,
    full_name TEXT,
    role TEXT NOT NULL CHECK (role IN ('super-admin', 'admin', 'staff')),
    position TEXT,
    department TEXT,
    employee_id TEXT,
    phone TEXT,
    status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'deactivated', 'suspended', 'locked', 'pending')),
    created_by TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    last_login_at TIMESTAMPTZ,
    avatar_url TEXT,
    office_location TEXT,
    gender TEXT,
    birthdate DATE,
    institution TEXT
);

-- DEPARTMENTS TABLE
CREATE TABLE IF NOT EXISTS departments (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name TEXT NOT NULL,
    code TEXT UNIQUE NOT NULL,
    office TEXT,
    administrator TEXT,
    administrator_email TEXT,
    administrator_phone TEXT,
    administrator_avatar TEXT,
    staff_count INTEGER DEFAULT 0,
    files_count INTEGER DEFAULT 0,
    storage_used TEXT DEFAULT '0 B',
    status TEXT DEFAULT 'Active' CHECK (status IN ('Active', 'Archived', 'Pending', 'Maintenance', 'Inactive')),
    department_type TEXT CHECK (department_type IN ('Academic', 'Administrative', 'Research', 'Student Services')),
    created_at TIMESTAMPTZ DEFAULT NOW(),
    description TEXT,
    storage_quota TEXT DEFAULT '10 GB',
    retention_policy TEXT DEFAULT '5 years',
    max_upload_size TEXT DEFAULT '50 MB',
    color TEXT DEFAULT '#3B82F6',
    workspace TEXT,
    folder_count INTEGER DEFAULT 0,
    team_members INTEGER DEFAULT 0,
    ocr_jobs INTEGER DEFAULT 0,
    archive_files INTEGER DEFAULT 0,
    shared_workspace BOOLEAN DEFAULT FALSE
);

-- DOCUMENTS TABLE
CREATE TABLE IF NOT EXISTS documents (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    firebase_doc_id TEXT UNIQUE, -- Legacy compatibility field
    file_name TEXT NOT NULL,
    file_type TEXT NOT NULL,
    file_size BIGINT NOT NULL, -- Changed to BIGINT to handle large files
    file_url TEXT NOT NULL,
    storage_path TEXT NOT NULL,
    file_hash TEXT,
    staff_file_url TEXT, -- Original staff upload URL
    admin_file_url TEXT, -- Admin copy URL
    extracted_text TEXT,
    ocr_confidence DECIMAL(3,2) DEFAULT 0,
    ocr_processed BOOLEAN DEFAULT FALSE,
    ocr_processed_at TIMESTAMPTZ,

    -- Metadata (JSONB for flexibility)
    metadata JSONB NOT NULL DEFAULT '{}'::jsonb,

    -- Department info
    department_id TEXT NOT NULL,

    -- Upload info
    uploaded_by TEXT NOT NULL,
    uploaded_by_uid TEXT NOT NULL,
    uploaded_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),

    -- Access control
    is_public BOOLEAN DEFAULT FALSE,
    shared_with TEXT[] DEFAULT '{}',

    -- Document status tracking
    status TEXT NOT NULL DEFAULT 'Pending Verification'
        CHECK (status IN ('draft', 'Pending Verification', 'Verified', 'Returned for Correction', 'Archived', 'deleted')),
    current_stage TEXT,
    assigned_to TEXT[] DEFAULT '{}',
    reviewed_by TEXT[] DEFAULT '{}',
    approved_by TEXT,
    approved_at TIMESTAMPTZ,
    archived_by TEXT,
    archived_at TIMESTAMPTZ,
    retention_expiry TIMESTAMPTZ,

    -- OCR classification
    ocr_approved_by TEXT,
    ocr_approved_at TIMESTAMPTZ,
    classification_suggestions JSONB,

    -- Version control
    current_version INTEGER DEFAULT 1,
    versions JSONB DEFAULT '[]'::jsonb,

    -- History tracking
    tracking_history JSONB DEFAULT '[]'::jsonb
);

-- AUDIT LOGS TABLE
CREATE TABLE IF NOT EXISTS audit_logs (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    action TEXT NOT NULL,
    actor TEXT NOT NULL DEFAULT 'System', -- Add default value
    target TEXT,
    category TEXT,
    document_id UUID REFERENCES documents(id) ON DELETE SET NULL,
    document_name TEXT,
    submitted_by TEXT,
    submitted_by_name TEXT,
    approved_by TEXT,
    approved_by_name TEXT,
    submission_time TIMESTAMPTZ,
    approval_time TIMESTAMPTZ,
    timestamp TIMESTAMPTZ DEFAULT NOW(),
    department TEXT,
    metadata JSONB DEFAULT '{}'::jsonb
);

-- INDEXES FOR PERFORMANCE
CREATE INDEX IF NOT EXISTS idx_documents_department_id ON documents(department_id);
CREATE INDEX IF NOT EXISTS idx_documents_department_file_hash
    ON documents(department_id, file_hash);
CREATE INDEX IF NOT EXISTS idx_documents_status ON documents(status);
CREATE INDEX IF NOT EXISTS idx_documents_uploaded_by_uid ON documents(uploaded_by_uid);
CREATE INDEX IF NOT EXISTS idx_documents_uploaded_at ON documents(uploaded_at DESC);
CREATE INDEX IF NOT EXISTS idx_documents_metadata ON documents USING GIN(metadata);
CREATE INDEX IF NOT EXISTS idx_documents_ocr_processed ON documents(ocr_processed);
CREATE INDEX IF NOT EXISTS idx_documents_assigned_to ON documents USING GIN(assigned_to);

CREATE INDEX IF NOT EXISTS idx_audit_logs_timestamp ON audit_logs(timestamp DESC);
CREATE INDEX IF NOT EXISTS idx_audit_logs_action ON audit_logs(action);
CREATE INDEX IF NOT EXISTS idx_audit_logs_document_id ON audit_logs(document_id);
CREATE INDEX IF NOT EXISTS idx_audit_logs_actor ON audit_logs(actor);
CREATE INDEX IF NOT EXISTS idx_audit_logs_department ON audit_logs(department);

CREATE INDEX IF NOT EXISTS idx_profiles_role ON profiles(role);
CREATE INDEX IF NOT EXISTS idx_profiles_department ON profiles(department);
CREATE INDEX IF NOT EXISTS idx_profiles_status ON profiles(status);

CREATE INDEX IF NOT EXISTS idx_departments_code ON departments(code);
CREATE INDEX IF NOT EXISTS idx_departments_status ON departments(status);

-- TRIGGERS FOR UPDATED_AT
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ language 'plpgsql';

CREATE TRIGGER update_profiles_updated_at BEFORE UPDATE ON profiles
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_documents_updated_at BEFORE UPDATE ON documents
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- ROW LEVEL SECURITY (RLS) POLICIES
-- Profiles and audit logs remain unprotected by RLS; documents are protected below.
ALTER TABLE profiles DISABLE ROW LEVEL SECURITY;
ALTER TABLE audit_logs DISABLE ROW LEVEL SECURITY;

-- UNCOMMENT THE FOLLOWING AFTER MIGRATION IS COMPLETE:
/*
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE audit_logs ENABLE ROW LEVEL SECURITY;
*/

-- Profiles RLS
CREATE POLICY "Users can view all profiles" ON profiles FOR SELECT USING (true);
CREATE POLICY "Users can update own profile" ON profiles FOR UPDATE USING (auth.uid()::text = firebase_uid);
CREATE POLICY "Admins can update profiles" ON profiles FOR UPDATE USING (
    EXISTS (
        SELECT 1 FROM profiles
        WHERE id = auth.uid() AND role IN ('admin', 'super-admin')
    )
);

-- Documents RLS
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

DROP POLICY IF EXISTS "Users can view documents in their department" ON documents;
DROP POLICY IF EXISTS "Staff can insert documents" ON documents;
DROP POLICY IF EXISTS "Admins can update documents" ON documents;
DROP POLICY IF EXISTS "Admins can delete documents" ON documents;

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

-- Audit Logs RLS
CREATE POLICY "Users can view audit logs" ON audit_logs FOR SELECT USING (true);
CREATE POLICY "Users can insert audit logs" ON audit_logs FOR INSERT WITH CHECK (true);

-- FUNCTIONS FOR COMMON QUERIES
CREATE OR REPLACE FUNCTION get_department_documents(dept_id TEXT)
RETURNS SETOF documents AS $$
BEGIN
    RETURN QUERY SELECT * FROM documents
    WHERE department_id = dept_id
    ORDER BY uploaded_at DESC;
END;
$$ LANGUAGE plpgsql;

CREATE OR REPLACE FUNCTION get_user_documents(user_uid TEXT)
RETURNS SETOF documents AS $$
BEGIN
    RETURN QUERY SELECT * FROM documents
    WHERE uploaded_by_uid = user_uid
    ORDER BY uploaded_at DESC;
END;
$$ LANGUAGE plpgsql;

CREATE OR REPLACE FUNCTION get_assigned_documents(user_uid TEXT)
RETURNS SETOF documents AS $$
BEGIN
    RETURN QUERY SELECT * FROM documents
    WHERE user_uid = ANY(assigned_to)
    ORDER BY uploaded_at DESC;
END;
$$ LANGUAGE plpgsql;
