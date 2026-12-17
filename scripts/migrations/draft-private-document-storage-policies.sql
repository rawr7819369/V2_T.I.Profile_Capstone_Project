-- DRAFT ONLY: do not run against Supabase until approved.
-- Review scripts/inspect-document-access.sql first. PostgreSQL permissive
-- policies are OR-ed, so replace any existing broad storage.objects policies.
-- This draft depends on public.normalize_department_key() from the RLS drafts.
-- Existing documents with blank storage_path need a separate approved repair
-- before this bucket is made private.

BEGIN;

-- This intentionally changes only the documents bucket.
UPDATE storage.buckets
SET public = false
WHERE id = 'documents';

DROP POLICY IF EXISTS "Documents: read by department" ON storage.objects;
DROP POLICY IF EXISTS "Documents: upload to own path" ON storage.objects;
DROP POLICY IF EXISTS "Documents: delete scoped orphans" ON storage.objects;
DROP POLICY IF EXISTS "Documents: delete by department admin" ON storage.objects;

CREATE POLICY "Documents: read by department"
ON storage.objects
FOR SELECT
TO authenticated
USING (
    bucket_id = 'documents'
    AND EXISTS (
        SELECT 1
        FROM public.documents AS document
        JOIN public.profiles AS current_profile
          ON current_profile.id = auth.uid()
        WHERE document.storage_path = storage.objects.name
          AND (
              current_profile.role = 'super-admin'
              OR (
                  nullif(
                      public.normalize_department_key(document.department_id),
                      ''
                  ) IS NOT NULL
                  AND public.normalize_department_key(document.department_id)
                      = public.normalize_department_key(current_profile.department)
              )
          )
    )
);

CREATE POLICY "Documents: upload to own path"
ON storage.objects
FOR INSERT
TO authenticated
WITH CHECK (
    bucket_id = 'documents'
    AND (storage.foldername(name))[1] IN (
        'staff-documents',
        'admin-documents'
    )
    AND (storage.foldername(name))[2] = auth.uid()::text
    AND EXISTS (
        SELECT 1
        FROM public.profiles AS current_profile
        WHERE current_profile.id = auth.uid()
          AND current_profile.role IN ('staff', 'admin', 'super-admin')
    )
);

-- Upload cleanup may remove a just-uploaded object when document creation
-- fails. It cannot remove an object that is already referenced by a document.
CREATE POLICY "Documents: delete scoped orphans"
ON storage.objects
FOR DELETE
TO authenticated
USING (
    bucket_id = 'documents'
    AND (storage.foldername(name))[1] IN (
        'staff-documents',
        'admin-documents'
    )
    AND (storage.foldername(name))[2] = auth.uid()::text
    AND NOT EXISTS (
        SELECT 1
        FROM public.documents AS document
        WHERE document.storage_path = storage.objects.name
    )
);

CREATE POLICY "Documents: delete by department admin"
ON storage.objects
FOR DELETE
TO authenticated
USING (
    bucket_id = 'documents'
    AND EXISTS (
        SELECT 1
        FROM public.documents AS document
        JOIN public.profiles AS current_profile
          ON current_profile.id = auth.uid()
        WHERE document.storage_path = storage.objects.name
          AND (
              current_profile.role = 'super-admin'
              OR (
                  current_profile.role = 'admin'
                  AND nullif(
                      public.normalize_department_key(document.department_id),
                      ''
                  ) IS NOT NULL
                  AND public.normalize_department_key(document.department_id)
                      = public.normalize_department_key(current_profile.department)
              )
          )
    )
);

-- No UPDATE policy is created: current document uploads use upsert=false.

COMMIT;
