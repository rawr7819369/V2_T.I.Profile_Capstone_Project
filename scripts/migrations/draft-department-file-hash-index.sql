-- DRAFT ONLY: do not run until the user approves the schema change.
-- No existing document names, files, or records are modified by this draft.

-- Preflight: confirm whether file_hash already exists before running the
-- duplicate query below.
SELECT EXISTS (
    SELECT 1
    FROM information_schema.columns
    WHERE table_schema = 'public'
      AND table_name = 'documents'
      AND column_name = 'file_hash'
) AS file_hash_column_exists;

-- Run this read-only duplicate query only when file_hash_column_exists is true:
-- SELECT
--     department_id,
--     lower(file_hash) AS file_hash,
--     count(*) AS matching_documents,
--     array_agg(id ORDER BY uploaded_at) AS document_ids
-- FROM public.documents
-- WHERE nullif(trim(file_hash), '') IS NOT NULL
-- GROUP BY department_id, lower(file_hash)
-- HAVING count(*) > 1
-- ORDER BY matching_documents DESC, department_id;

-- Preflight: inspect any existing file_hash indexes or constraints.
SELECT
    indexname,
    indexdef
FROM pg_indexes
WHERE schemaname = 'public'
  AND tablename = 'documents'
  AND indexdef ILIKE '%file_hash%';

-- Apply only after reviewing the preflight results and approving the change.
-- If preflight confirms a global unique index exists on file_hash, it must be
-- reviewed and removed separately; do not drop an index or constraint blindly.
-- Example only, after confirmation that this exact index is global and not
-- constraint-backed:
-- DROP INDEX IF EXISTS public.documents_file_hash_unique;
BEGIN;

ALTER TABLE public.documents
    ADD COLUMN IF NOT EXISTS file_hash TEXT;

CREATE INDEX IF NOT EXISTS idx_documents_department_file_hash
    ON public.documents (department_id, file_hash);

COMMIT;
