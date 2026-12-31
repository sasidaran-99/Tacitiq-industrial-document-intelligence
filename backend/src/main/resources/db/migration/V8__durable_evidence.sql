CREATE TABLE work_jobs (
 kind text NOT NULL, target uuid NOT NULL, generation bigint NOT NULL DEFAULT 1,
 attempts int NOT NULL DEFAULT 0, due timestamptz DEFAULT now(), diagnostic text,
 PRIMARY KEY(kind,target)
);
CREATE INDEX pending_work ON work_jobs(due) WHERE due IS NOT NULL;
CREATE FUNCTION queue_work(task text, subject uuid) RETURNS void LANGUAGE sql AS $$
 INSERT INTO work_jobs(kind,target) VALUES(task,subject)
 ON CONFLICT(kind,target) DO UPDATE SET generation=work_jobs.generation+1, attempts=0,due=now(),diagnostic=NULL
$$;
CREATE FUNCTION sync_document() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
 IF TG_OP='DELETE' THEN
    DELETE FROM work_jobs WHERE target=OLD.id AND kind='parse';
    PERFORM queue_work('graph',OLD.id);
    RETURN OLD;
 END IF;
 IF NEW.embedding_status='PENDING' THEN PERFORM queue_work('parse',NEW.id); END IF;
 IF NEW.embedding_status<>'PROCESSING' THEN PERFORM queue_work('graph',NEW.id); END IF;
 RETURN NEW;
END $$;
CREATE TRIGGER document_work AFTER INSERT OR DELETE OR UPDATE OF embedding_status ON documents
 FOR EACH ROW EXECUTE FUNCTION sync_document();
CREATE FUNCTION sync_alert() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
 PERFORM queue_work('alerts',NEW.asset_id);
 RETURN NEW;
END $$;
CREATE TRIGGER alert_work AFTER INSERT OR UPDATE ON condition_alerts FOR EACH ROW EXECUTE FUNCTION sync_alert();
INSERT INTO work_jobs(kind,target) SELECT 'graph',id FROM documents;
INSERT INTO work_jobs(kind,target) SELECT 'parse',id FROM documents WHERE embedding_status IN ('PENDING','PROCESSING');
INSERT INTO work_jobs(kind,target) SELECT DISTINCT 'alerts',asset_id FROM condition_alerts;
CREATE TABLE source_revisions(
 id uuid NOT NULL, version int NOT NULL, snapshot jsonb NOT NULL, recorded_at timestamptz DEFAULT now(),
 PRIMARY KEY(id,version)
);
CREATE TABLE operational_audit(
 id bigserial PRIMARY KEY, recorded_at timestamptz DEFAULT now(), actor text NOT NULL,
 action text NOT NULL, target uuid, note text
);
CREATE TABLE investigation_reviews(
 investigation uuid REFERENCES investigations(id), actor text, decision text NOT NULL, note text NOT NULL,
 recorded_at timestamptz DEFAULT now(), PRIMARY KEY(investigation,actor)
);
CREATE TABLE sensor_owners(
 asset_id uuid REFERENCES assets(id), source_id text, actor text NOT NULL, PRIMARY KEY(asset_id,source_id)
);
CREATE INDEX investigation_owner_time ON investigations(owner_name,created_at DESC);
CREATE INDEX origin_history ON operational_samples(asset_id,origin,at_time DESC,id DESC);
CREATE INDEX chunk_text_rank ON document_chunks USING gin(to_tsvector('simple',content));
