ALTER TABLE documents ADD COLUMN content_hash varchar(64), ADD COLUMN failure_reason text,
 ADD COLUMN progress integer NOT NULL DEFAULT 0, ADD COLUMN detected_type text;
CREATE UNIQUE INDEX document_fingerprint ON documents(content_hash,uploaded_by) WHERE content_hash IS NOT NULL;
ALTER TABLE document_chunks ADD COLUMN page_number int, ADD COLUMN section_title text,
 ADD COLUMN extraction text, ADD COLUMN confidence double precision, ADD COLUMN vector_model text;
CREATE INDEX document_chunk_pages ON document_chunks(document_id,page_number,chunk_index);
CREATE TABLE operational_samples(
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), asset_id uuid NOT NULL REFERENCES assets(id),
 at_time timestamptz NOT NULL, origin text NOT NULL, source_id varchar(80) NOT NULL,
 readings jsonb NOT NULL, units jsonb NOT NULL, recorded_by text NOT NULL,
 UNIQUE(asset_id,origin,source_id,at_time));
CREATE INDEX sample_history ON operational_samples(asset_id,at_time DESC);
CREATE TABLE operating_limits(asset_id uuid PRIMARY KEY REFERENCES assets(id), rules jsonb NOT NULL);
CREATE TABLE condition_alerts(
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),asset_id uuid NOT NULL REFERENCES assets(id),
 sample_id uuid NOT NULL REFERENCES operational_samples(id),metric text NOT NULL,
 origin text NOT NULL, severity text NOT NULL, observed_at timestamptz NOT NULL,
 description text NOT NULL, acknowledged_by text, resolved_at timestamptz);
CREATE UNIQUE INDEX one_open_alert ON condition_alerts(asset_id,origin,metric) WHERE resolved_at IS NULL;
CREATE TABLE investigations(id uuid PRIMARY KEY DEFAULT gen_random_uuid(), owner_name text NOT NULL,
 question text NOT NULL, answer text NOT NULL, mode text NOT NULL, created_at timestamptz NOT NULL DEFAULT now());
