# Evidence processing and operations

> Historical lab record. For a fresh rehearsal use the [release setup](../../README.md). The old scripts require TACITIQ_TEST_EMAIL and TACITIQ_TEST_PASSWORD in the environment for a matching isolated lab account.

The Spring application is the single API and worker. Apply Flyway V7, V8 and V9 in order. V8 adds durable work, revision records, gateway ownership, reviews and an operational audit trail. V9 stores condition snapshots. V7 adds nullable processing and provenance columns, a per-uploader document fingerprint, page and history indexes, operational_samples, operating_limits, condition_alerts and investigations. Apply through normal Flyway startup after backup and staging validation. Keep the existing pgvector extension, PostgreSQL credentials, Redis, Neo4j, JWT secret and private document volume. Never reset a database to apply this change. Rows from older migrations do not acquire evidence by migration alone. Reindex privately stored originals in a controlled window.

## Deployment changes

Supply a private JWT_SECRET of at least 32 random bytes via a secret store before starting the backend. The old default has been removed. Existing tokens need reauthentication after the token-purpose change. Use an explicit non-development profile and HTTPS for production. The seeded account namespace is blocked outside dev, including when prod and dev are both active. Provision independent named users with appropriate roles before rollout. The application defaults to prod. Local developer credentials require explicit dev configuration. The lab creates its own isolated signing secret. Verify CORS_ALLOWED_ORIGINS covers the exact frontend origins. The STOMP CONNECT frame requires the access token in its Authorization header and permits only the events subscription.

Documents are visible to their owner, administrators and plant managers. Legacy documents without owners require privileged access. The current deployment is single-plant. A new Google account with only the USER role needs role assignment. Do not enable shared cross-plant use based on these controls alone.

## Local processing

Use a CPU with AVX2, Java 21 (Java 17 source level), Python 3.11 or 3.12 with compatible wheels and the project's Maven, Node and Docker prerequisites. In a dedicated Python environment install the following from the backend directory.

~~~powershell
python -m pip install requests Pillow reportlab rapidocr_onnxruntime==1.4.4 onnxruntime==1.22.1 tokenizers==0.21.4
$env:TACITIQ_MODELS=(New-Item -ItemType Directory -Force target/core-final).FullName
$env:TACITIQ_PYTHON=(Get-Command python).Source
python audit/setup_models.py
~~~

Use a persistent private model directory outside target for regular operation. The installer downloads pinned tokenizer and quantized ONNX weights for sentence-transformers/all-MiniLM-L6-v2 and checks SHA-256. RapidOCR uses the package's local recognition models. Runtime inference requires no model download. A single ordered local encoder process reuses verified weights. Each OCR page uses an independent bounded Python process. Account for cold start overhead. Benchmark before sizing a deployment.

PDFBox reads digital pages. Image-only pages are rendered at 180 dpi. Raster files use local OCR directly. OCR scores are mean recognition confidences, not measured accuracy. Short labeled lines supply fields. Check spacing, unit transcription, tables, handwritten forms, mixed-content pages and ambiguous identifiers against originals. A blank scan must fail. A missing vector encoder leaves keyword retrieval available.

Use authenticated multipart POST /api/documents/upload with file and docType. Poll GET /api/documents/{id}/processing. Privileged POST /api/documents/{id}/reindex processes the stored original again. Pass an optional replaces UUID on multipart upload to replace a completed source owned by the same administrator or plant manager. GET /api/documents/{id}/revisions returns archived revision numbers, hashes and processing state to privileged operators. DELETE /api/documents/{id} is administrator-only and retains private revision evidence. A 409 signals processing already in progress or a conflicting existing file. A newly submitted revision can take time to propagate. Wait for processing DONE and graph_pending false without graph_error.

On startup PostgreSQL workers resume outstanding parses and graph projections. A per-job transaction lock prevents simultaneous ownership. Completion checks the generation to avoid erasing a newer request. One automatic parser retry follows a reported failure. Inspect attempts, diagnostic and failure_reason. Persistent infrastructure errors have capped retries. For a failed parse correct the source or runtime before reindexing. For graph lag run administrator POST /api/documents/reconcile. Inspect pending jobs privately with the following read-only query.

~~~sql
SELECT kind, diagnostic, count(*) AS jobs, min(due) AS next_run
FROM work_jobs WHERE due IS NOT NULL OR diagnostic IS NOT NULL
GROUP BY kind, diagnostic
~~~

Confirm retained graph nodes match SQL document IDs and versions. Reconciliation replays SQL state rather than scanning unknown, externally created graph nodes. Search POST /api/search accepts query and optional assetTag and docType. Results include source UUID, page, chunk, text, extraction method, similarity, lexical rank and method. MiniLM mean pooling and normalization produce 384 values padded with zeros for the existing 768-column vector type. Only matching encoder versions participate in cosine comparisons. The encoder sees at most 256 tokens per input. PostgreSQL combines cosine similarity of at least 0.32 or a full text match with a bounded lexical bonus. The cutoff is heuristic. Exact vector scans need corpus-scale evaluation.

Documents reference assets, procedures and failure modes in Neo4j. ASSERTS links each document to field evidence keyed by document UUID and field. The kind property distinguishes component, symptom, fault, specification, procedure and manufacturer facts. OBSERVED_IN associates evidence to an unambiguous asset tag. ConditionAlert nodes carry SQL alert and sample IDs. Reprocessing replaces outgoing references. PostgreSQL remains authoritative. Graph updates happen after commit. The job runner retries failed graph writes. Use the administrative reconciliation endpoint to requeue all retained source IDs after a long outage. Administrative deletion removes the current row, cascades to chunks and queues graph deletion. Private originals and archived metadata remain subject to a separate retention policy.

## Controlled ingestion

Authenticate normally. Use Bearer auth on all requests. Resolve the asset UUID from GET /api/assets. All paths below are relative to /api/assets/{id}. Administrators and plant managers configure limits. SENSOR also requires an administrator binding of the authenticated account to the asset and source ID. Maintenance and reliability engineers can also submit LAB and SIMULATED records. Do not use an administrative bearer token as a permanent device credential.

PUT /limits replaces the asset's rules. Have a qualified owner verify alarm thresholds and unit conversions separately. Extracted numbers never enable automatic control.

~~~json
{
  "temperature":{"unit":"C","warning":70,"critical":80,"lower":false,"component":"Bearings"},
  "vibration":{"unit":"mm/s","warning":4,"critical":7,"lower":false,"component":"Bearings"},
  "flow":{"unit":"m3/h","warning":100,"critical":70,"lower":true,"component":"Impeller"}
}
~~~

The optional numeric hysteresis on each rule defaults to zero and must be smaller than the warning-to-critical gap. A critical high threshold of 80 with a margin of 2 clears below 78 unless sustained conditions keep it critical. Low limits use the reverse direction. A threshold replacement resolves previously active alerts. Reassess with a new sample. The trend message describes three consecutive readings and makes no prediction.

Before SENSOR ingestion, an administrator registers PUT /gateways/{sourceId} with a JSON actor property matching the authenticated principal name. Rebinding replaces the prior actor. This is account authorization and cannot attest to the physical instrument. GET /playback?source=LAB returns up to 72 recorded condition snapshots. Only readings evaluated after V9 have snapshots. Historical backfills without evaluations are available through history.

POST /telemetry accepts one reading. Replace the example timestamp with the actual observation instant. POST /telemetry/batch accepts an array.

~~~json
{
  "timestamp":"2026-12-29T23:58:20Z",
  "source":"LAB",
  "sourceId":"bench-1",
  "values":{"temperature":86,"vibration":9,"flow":58,"rpm":1480,"pressure":6,"voltage":220,"current":4,"power":0.8},
  "units":{"temperature":"C","vibration":"mm/s","flow":"m3/h","rpm":"rpm","pressure":"bar","voltage":"V","current":"A","power":"kW"}
}
~~~

The example is synthetic. The LAB label identifies the controlled test client. SENSOR is a caller declaration and does not attest hardware. Each values key requires the corresponding canonical unit. Asset, origin, source ID and timestamp identify a reading. Matching replays are counted, conflicting replays return 409. Older samples remain in history. GET /history?points=72&source=LAB returns newest first. GET /condition?source=LAB returns latest values, rule set, active alerts, reasons and current score. GET /telemetry returns flattened stored history. Explicit demo=true requests generated series. POST /alerts/{alert}/acknowledge records the actor. An in-range sample resolves an open alert. Missing metrics do not resolve alerts.

Each configured warning costs 15 percentage points and each critical reading costs 40. Lower limits invert comparison. Boundaries are inclusive. Three consecutive abnormal samples from the same source ID within the freshness window escalate a warning. The floor is zero. Missing, unconfigured, incomplete or older-than-15-minute observations have no score. A partial sample may still identify an anomaly. The status is threshold-based. It does not measure remaining life or confirm a fault.

The selected pump twin polls every four seconds, reports origin, timestamp, score and measured values, flags mapped components and uses bounded display motion. Non-pump assets do not drive pump geometry. Stale and offline states return to a labeled local simulation. The model is illustrative. Use the asset dashboard to review history. The existing event stream publishes ConditionUpdated after commit.

## Investigation

GET /api/agents/provider reports availability. POST /api/agents/chat accepts a query including the asset tag and an optional conversationId. GET /api/agents/investigations returns recent saved answers for the signed-in account. In offline mode the answer is an evidence template. Inspect original pages and sample IDs. Procedure excerpts are untrusted data. Treat candidate fault matches as hypotheses for human review only.

Set AI_PROVIDER to gemini, GEMINI_MODEL to an entitled model, GEMINI_API_KEY through the process secret store, AI_OFFLINE to false and optionally AI_TIMEOUT_SECONDS (default 15). Restart the backend. A successful live test needs an approved source-backed question, mode live, an actual provider-selected passage and a citation check. The model selects a numbered excerpt. The application writes the evidence review and never renders free-form provider text as a recommendation. Offline mode is explicit. Optional vertex mode requires a configured Spring ChatModel. No vertex provider was exercised. Only send externally approved source data to a provider. The app does not validate every generated statement.

Use POST /api/agents/rca/{incidentId} with a permitted role for the incident-linked evidence workflow. A fallback record is labeled offline. POST /api/agents/investigations/{id}/review accepts decision (supported, disputed or needs_evidence) and a nonempty note up to 1500 characters. Only the author may review an investigation. The review is a user judgment and does not promote the finding into a verified fault.

## Isolated reproduction on Windows

Use an unused lab with no existing private state. Do not run init again in an existing lab. The bootstrap needs Docker, JAVA_HOME, a populated Maven cache, the Python packages above and installed frontend dependencies. Set AUDIT_LAB to final in every backend shell and run from backend. The lab exposes PostgreSQL, Redis, Bolt and Spring on loopback ports 15439, 16389, 17689 and 18091. Keep target/core-final private and do not run Maven clean there.

~~~powershell
$env:AUDIT_LAB='final'
python audit/lab.py init
python audit/lab.py build
python audit/lab.py serve integrated
~~~

Wait for actuator health UP. In another shell with the same lab environment run the following in order. The image generator currently uses the Windows Arial font. Its PDF contains a raster image only. The scenario uses the documented dev fixture without printing credentials. All measurements originate in test code.

~~~powershell
python audit/scenario.py index
python audit/scenario.py run
python audit/scenario.py failures
python audit/scenario.py access
docker stop -t 60 tiq-final-graph
try { python audit/scenario.py outage } finally { docker start tiq-final-graph }
~~~

Run Vite from frontend with VITE_PORT=13001 and VITE_DEV_PROXY_TARGET=http://127.0.0.1:18091. In the frontend test shell use TEST_URL=http://localhost:13001, TEST_UPLOAD=1, TACITIQ_SCENARIO_TAG=P-897, CHROMIUM_PATH pointing to installed Chromium and the dev fixture through TACITIQ_TEST_EMAIL and TACITIQ_TEST_PASSWORD. Run npm.cmd test. This writes a synthetic file and two LAB readings. Run npm.cmd run lint, npm.cmd run build and npm.cmd run budget.

Create the file target/core-final/stop-integrated in backend and wait for the lab JVM to exit. Restart only the disposable containers with docker restart -t 60 tiq-final-pg tiq-final-cache tiq-final-graph. Wait for Bolt before starting python audit/lab.py serve recovered. When healthy run python audit/scenario.py verify. Results are written to target/core-final/scenario.json. Stop the JVM with stop-recovered and stop the three disposable containers. Preserve the private work directory with its original files for later verification.

Default source selection gives SENSOR precedence over LAB and then SIMULATED even when stale. Supply an explicit source to inspect other streams. Batches allow 1 to 256 readings. Timestamps more than 30 seconds ahead of server time are rejected. The current threshold configuration is manual. Review existing open alerts after any rule change.

For the original pre-hardening capture run python audit/test_intelligence.py from backend to assert the new capture. The separate test_evidence.py expects pre-existing fixed and restart files from the earlier core audit. It is a historical comparison only. The stored scenario output contains account identifiers. Remove those before any publication. The sanitized evidence export retains source IDs for traceability.

A host deployment must provide the Python environment to the Spring process, including TACITIQ_PYTHON and TACITIQ_MODELS. The isolated lab verification used Python 3.12.4 with two package target directories on PYTHONPATH, one for ONNX Runtime and tokenizers and one for RapidOCR. Keep model artifacts outside the source tree. Use an externally managed secret for credentials. For a persistent installation use a separate writable directory for originals and keep a consistent database and file backup.
