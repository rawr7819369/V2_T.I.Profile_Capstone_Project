-- Draft only. Do not apply without reviewing the live schema and deployment plan.
-- CREATE INDEX CONCURRENTLY must run outside a transaction.
CREATE EXTENSION IF NOT EXISTS pg_trgm;

CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_documents_extracted_text_trgm
    ON public.documents USING GIN (extracted_text gin_trgm_ops);
