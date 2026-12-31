-- Preserve extracted text even when no embedding provider is configured.
ALTER TABLE document_chunks ALTER COLUMN embedding DROP NOT NULL;
CREATE INDEX idx_chunks_text ON document_chunks USING gin (to_tsvector('simple', content));
