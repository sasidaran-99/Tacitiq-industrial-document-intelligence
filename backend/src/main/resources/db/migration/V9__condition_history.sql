ALTER TABLE operational_samples ADD COLUMN evaluation jsonb;
CREATE INDEX evaluated_history ON operational_samples(asset_id,origin,at_time DESC) WHERE evaluation IS NOT NULL;
