-- Read-only inspection queries. Run manually in the Supabase SQL Editor.

-- All indexes on public.documents, including any global file_hash uniqueness.
SELECT
    indexname,
    indexdef
FROM pg_indexes
WHERE schemaname = 'public'
  AND tablename = 'documents'
ORDER BY indexname;

-- RLS enable/force status for documents, profiles, and the checked-in audit table.
SELECT
    namespace.nspname AS schema_name,
    relation.relname AS table_name,
    relation.relrowsecurity AS row_level_security_enabled,
    relation.relforcerowsecurity AS row_level_security_forced
FROM pg_class AS relation
JOIN pg_namespace AS namespace
  ON namespace.oid = relation.relnamespace
WHERE namespace.nspname = 'public'
  AND (
      relation.relname IN ('documents', 'profiles')
      OR relation.relname ILIKE '%audit%'
  )
ORDER BY namespace.nspname, relation.relname;

-- Department values as stored, for checking label/code normalization.
SELECT
    'documents' AS source_table,
    department_id::text AS department_value,
    count(*) AS row_count
FROM public.documents
GROUP BY department_id
UNION ALL
SELECT
    'profiles' AS source_table,
    department::text AS department_value,
    count(*) AS row_count
FROM public.profiles
GROUP BY department
ORDER BY source_table, department_value;

-- Sample document/profile values, including the raw values policies compare.
SELECT
    document.id AS document_id,
    document.department_id AS document_department,
    profile.id AS profile_id,
    profile.department AS profile_department,
    profile.role
FROM public.documents AS document
LEFT JOIN public.profiles AS profile
  ON profile.id = document.uploaded_by_uid
ORDER BY document.uploaded_at DESC
LIMIT 50;

-- RLS policies for documents, profiles, audit tables, and Storage objects.
SELECT
    schemaname,
    tablename,
    policyname,
    permissive,
    roles,
    cmd,
    qual,
    with_check
FROM pg_policies
WHERE (schemaname = 'public'
       AND (tablename IN ('documents', 'profiles')
            OR tablename ILIKE '%audit%'))
   OR (schemaname = 'storage' AND tablename = 'objects')
ORDER BY schemaname, tablename, policyname;

-- The documents bucket's public/private setting and upload constraints.
SELECT
    id,
    name,
    public AS is_public,
    file_size_limit,
    allowed_mime_types
FROM storage.buckets
WHERE id = 'documents';
