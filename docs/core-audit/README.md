# TacitIQ core intelligence verification

> Historical lab record. For a fresh rehearsal use the [release setup](../../README.md). The old scripts require TACITIQ_TEST_EMAIL and TACITIQ_TEST_PASSWORD in the environment for a matching isolated lab account.

## Verdict

TacitIQ is a working industrial records application with partial intelligence services. It is not verified as a live AI or sensor-driven platform. A file can now produce persistent, searchable text, document relationships and source excerpts after a restart. The asset dashboard, alarms and 3D model cannot establish that a physical machine is overheating. No authenticated generative answer was observed.

The audit compared local commit `7aee1ba` with the working tree. The disposable stack used Java 21, Spring Boot, PostgreSQL 16 with pgvector, Neo4j 5.12 Community, Redis 7, Vite and Chromium. No production records, external plant files or existing application databases were used for test writes. The only external inference probe sent one synthetic capacity question to Google's Gemini API. The UI was unchanged.

## Test accounting

| Suite | Passed | Failed | Skipped | What was tested |
| --- | ---: | ---: | ---: | --- |
| Maven package | 9 | 0 | 0 | Spring context, H2 schema and creation timestamps, section boundaries, absent findings, scan failure, exact tags, no phantom citations, unavailable model |
| Playwright | 13 | 0 | 0 | All workspace modules, eight viewport widths, live upload and event receipt, navigation, 3D, plus controlled error fixtures |
| Python integration assertions | 7 | 0 | 0 | Real captured HTTP, database, graph, source text, assistant, access and restart results |
| **Total** | **29** | **0** | **0** | Distinct tests, excluding reruns |

The counts do not include manual probes, intermediate build failures or unavailable product capabilities. A test can pass because a failure was correctly reported. The suite did not establish real OCR, working cloud inference or telemetry ingestion. The full browser run used the repaired offline backend before the last dashboard and answer-template cleanup. Those final changes were checked separately. The capture tests use stored results from a live run, not seven additional database restarts. No UI implementation files changed.

The final Maven package passed all nine tests. On this package, `python audit/lab.py verify` compared the dashboard API with PostgreSQL after the browser upload. Both reported six assets, four class A assets, zero open incidents and six processed documents. The endpoint returned NOT_ASSESSED for compliance. The final check also verified the capacity and document title, abstention for P-799 and HTTP 503 without a fabricated RCA report. These are additional checks outside the 29-test count. Ruff and Git whitespace checks passed.

The first packaging attempt encountered a Windows lock on the running development JAR. The original source was repackaged in a private directory and the local baseline JAR restored. Subsequent builds used separate target directories. The audit server ran on port 18091. Changes have not been deployed to the regular development instance or any other environment.

## Provider and grounding

**Live inference was not verified.** The configured integration is Spring AI Vertex AI Gemini. The dev profile uses a placeholder project and the normal configuration selects offline responses. A separate request to the Gemini Developer API for the configured model name `gemini-1.5-pro` with the local key returned HTTP 403 PERMISSION_DENIED. That API uses a different authorization path from Vertex. The response does not establish the cause of the Vertex failure.

In the isolated dev process with the configured key and the offline override disabled, ChatService logged an attempted Gemini request followed by a RuntimeException and an explicit offline fallback. The returned text began “P-786 · Offline evidence review”. HTTP success on chat did not establish inference. The dedicated RCA endpoint previously tried to put a null report in an immutable map, causing HTTP 500. It now returns 503 without a report when the model is unavailable. The code now looks up the incident's own asset instead of substituting P-101.

The answer tests establish source presence and lack of a guessed serial number for an unknown asset. They do not measure hallucination rate, establish that a named document was chosen correctly for every query or prove that industrial advice is safe. The graph answer uses a combined API representation and cannot prove a given edge came exclusively from Neo4j.

## Workspace coverage

| Workspace | Actual path | Assessment |
| --- | --- | --- |
| Command Center | Dashboard summary, assets, incidents, documents and graph nodes | **Partially operational.** Registry count and average health are calculated. The baseline counted closed incidents, estimated six entities per file and hardcoded risk. The corrected summary counts open incidents and distinct extracted terms and marks compliance unassessed. Last document uses processing time, not upload order. |
| Operations Assistant | POST /api/agents/chat → KnowledgeAgent → QueryRouter, ContextBuilder, PromptBuilder, ChatService | **Partially operational.** Offline routing, direct records, graph results and excerpts work. No verified live inference. Conversation context is process memory. |
| Document Intelligence | Multipart upload, PDFBox, POI, Tika, SQL metadata, filesystem, async Spring event, STOMP | **Partially operational.** Digital text works on the fixtures. No OCR. Classification comes from the caller. |
| Knowledge Graph | /api/graph/nodes and /traverse, Neo4j asset and incident traversal, SQL document overlay | **Partially operational.** Direct Cypher verified persisted document references. The displayed graph remains a composite. |
| Asset Dashboard | Assets, maintenance, incidents, documents, graph, telemetry and /agents/predict | **Partially operational.** Registry and record reads work. The signal history is **simulated only**. |
| Digital Twin | Asset registry by tag plus local 3D component state | **Simulated only** for equipment state. The registry supplies tag and overall health. The pump model, RPM, vibration, temperature, isolation and heat controls are local. No component health feed or model selection by digitalTwinId was found. |
| Workforce / Knowledge Loss | /agents/retirement-risk, user retirement and experience fields | **Partially operational.** Rule-based proximity and experience weights. The documentation gap uses a fixed tier. Capture schedules stay in browser storage. |
| Live Event Console | Spring simple broker /topic/events and REST record lookup | **Partially operational.** Upload events are real. Anomaly and compliance broadcasters use random triggers. No durable incident feed was established. |

## Evidence from the original implementation

- The original Maven context test passed although H2 logged a DDL failure for vector(768). The original suite never queried document_chunks. An earlier launcher mistake passed a PostgreSQL URL to H2 and was corrected before recording the baseline.
- PDF manual `b33b9414-50d9-467b-b797-fc316614a062` moved from PENDING to DONE and reported one chunk. In the initial batch six files reached DONE, one malformed PDF failed and an empty file returned 500. Direct SQL found zero chunks. Neo4j contained the same 3 assets, 2 incidents, 2 failure modes and 2 procedures before and after. The displayed graph nevertheless contained 25 nodes, 28 edges and six duplicate IDs.
- The parser copied the Procedures and Recommended Actions headings into the failure list. It turned a scan containing P-783 into an unrelated E-205 record and mapped P-1010 to P-101. It synthesized findings and estimated Neo4j counts without a write. Unknown asset P-799 acquired a fabricated INC-01 traversal. No actual document-to-Neo4j projection was present.
- Registration returned 500 because Lombok's builder bypassed the timestamp initializers. The original eight prompts returned missing-context or invalid-tag answers. There was no registered P-783. One repeat reached the old JVM because of a Windows launcher child process. That repeat and the first repair trial were excluded from the final isolated dataset.
- In the first repair trial the API showed zero duplicates while Cypher returned duplicate references. Concurrent projections during registration and document processing could merge the same data twice. The final code projects only after document commit and serializes writes in one application instance. Registration updates the SQL associations separately.

## Final controlled investigation

All test documents are synthetic, with no operational authority. See [machine-readable observations](observations.json) and the [test driver](../../backend/audit/lab.py).

1. **Fully operational for the tested files.** Seven nonempty uploads were stored byte-for-byte. Five text-bearing files reached DONE, including the duplicate maintenance record. The PNG and malformed PDF reached FAILED, with no invented tags. Empty input returned 400. PDF and plain text were exercised. Word, spreadsheets, TIFF and multilingual content are **unverified**. OCR is **not implemented**.
2. **Partially operational extraction.** The P-786 manual `d3510fc0-e631-47b2-8102-a1d6390404f8` yielded Rotor rub, SOP-ORBIT-84, a 43-day interval and the QZ84 instruction. The report produced WO-783458 and the SOP contained ZETA-43. The 137 L/min rating and separate 17 kW datum remained text, not normalized engineering fields. P-1010 stayed distinct from P-101. Equipment type, tags, dates and phrases are heuristics, without calibrated confidence.
3. **Fully operational for exact text retrieval in this fixture.** Five SQL chunks, zero vectors. Each successful fixture fit one chunk. The parser uses 150 words and 20-word overlap. The GIN-backed text query returned the manual and SOP for QZ84, each with PostgreSQL text rank about 0.1, and no result for unrecorded99. The former 0.88 constant was removed. No demonstrated embedding generation or semantic ranking. The migration permits null embeddings without creating fake vectors.
4. **Partial graph.** The final Neo4j store held 5 assets, 5 documents, 3 failure modes, 2 incidents and 3 procedures. Twelve distinct REFERENCES edges included three from the manual to P-786, Rotor rub and SOP-ORBIT-84. They express mentions only. No component extraction, verified causal inference or automatic maintenance event was established. The API returned 20 nodes and 18 edges, with zero duplicated IDs or dangling edges. Scoped traversal returned 7 nodes and 11 edges. P-799 returned no nodes. Separate uploads of identical content still create separate UUIDs. A graph tag can exist without a registered SQL asset.
5. **Fully operational for the registration scenario.** An administrator registered P-786 after the manual upload. SQL showed one manual association after registration. Reusing the tag returned 409. Invalid health returned 400. A lower-privilege engineer received 403. The score was supplied by the caller.
6. **Not implemented for sensor ingestion.** Attempts to POST normal (45, 2), overheating (110, 2), high vibration (45, 12) and combined degradation (99, 10) to the telemetry resource each returned 405. These are test inputs, not physical thresholds. No recorded sensor history or alert triggered by those inputs was established.
7. **Simulated only.** Changing stored health from 0.96 to 0.58 increased generated samples from 45.25 °C and 2.20 mm/s to 63.19 °C and 3.08 mm/s. AssetService multiplies generated baselines by 1.4 below 0.8 health and adds noise at synthetic five-minute intervals. The forecast changed from 52.15% to 68.67% at 30 days using a separate random sample and a rule involving vibration and age. The displayed feature weights are hand-coded. The anomaly scheduler draws a random asset every 30 seconds with a 5% or 35% trigger chance. Compliance uses a 20% draw every minute. None demonstrates fault detection on measured data.
8. **Partial assistant.** Eight prompts covered capacity, procedure, diagnosis, troubleshooting, cross-document markers, graph relationships, unknown serial number and health. The first six and the health question retrieved source text. The graph answer included REFERENCES. The unknown tag returned an unregistered-asset message. These are deterministic, often repetitive excerpts from up to eight linked chunks with title, UUID and chunk number. Seeing 137 L/min in an excerpt proves retrieval, not reasoning. The assistant cannot establish a physical diagnosis, validate an instruction or infer a safe intervention. The recommendation endpoint was changed to avoid prescribing an unsupported torque or spare part from generated data.

## Persistence, failure and access controls

- PostgreSQL, Neo4j and Redis were restarted along with the Java process. The first Neo4j restart failed with a stale PID indication. Actuator returned DOWN for Neo4j while PostgreSQL and Redis stayed UP. The SQL-only graph still served 14 nodes and 12 edges, with no invented incident for the unknown asset. Starting the same container again recovered its original volume. All services returned UP and the full graph returned 20 nodes and 18 edges.
- Before and after restart, the test compared all seven upload file IDs and file existence, per-document status and associations, SQL chunk contents, stored health, graph label counts, 12 individual graph relationships, and both text search results. All matched. The capacity excerpt was retrieved again. Initial upload bytes were compared directly. The restart check verified filesystem presence, not a second byte comparison. Redis DB size remained zero in these snapshots. A successful Redis health check is not evidence of conversation persistence.
- Protected asset reads without credentials and a maintenance engineer's registration attempt both returned 403. Administrator registration and refresh returned 200. Logout cleared the test cookie and the next refresh returned 401. Blank chat and negative sample counts returned 400. These tests do not establish tenant isolation or access-token revocation. The assistant's in-memory conversation key is now scoped to the authenticated principal.
- Duplicate asset insertion returned 409 and left one record. The invalid score was rejected before persistence. The SQL transaction includes the chunk rows and document metadata. File cleanup on SQL rollback was added but a forced filesystem fault was not tested. Neo4j projects after commit, without distributed transactions, a durable retry queue or multi-instance uniqueness guarantees. A projection failure is logged and can leave the SQL overlay ahead of Neo4j. A completed text extraction does not prove graph or embedding success.
- Environment files and lab secrets are ignored by Git. No credential values are included here. Source review found development JWT and database defaults, browser token storage, refresh cookies with Secure disabled, public actuator paths with detailed health, wildcard WebSocket origins and public messaging paths. API document responses also contain filesystem paths. Isolate these surfaces and confirm session, origin and tenant controls before any production use. This was a defensive functionality review, not a penetration test.

## Changes by source file

All paths below are in `backend`. No frontend files or dependency manifests changed.

| Files | Change |
| --- | --- |
| DocumentParserService, DocumentService, DocumentController, EventListenerService | Reject empty and mismatched files, report failed scans, use POI workbook detection, separate labeled sections, avoid invented OCR, findings and graph counts, store chunk content and update processing status. |
| DocumentChunk, DocumentChunkRepository, EmbeddingService, SearchController, V6__allow_unembedded_text.sql | Nullable vectors, real text index, query ranking and typed retrieval. No synthetic embeddings. H2 can now create the test table. |
| Asset, AssetDto, AssetService, AssetController, DocumentRepository | Fix creation timestamps, validate input, bound sample requests, handle conflicts, reconcile exact existing tag associations on registration. |
| GraphService, DocumentProjection, DocumentGraphWriter | Persist mentions after commit, use document UUIDs for graph storage, avoid duplicate display IDs, scope traversal and remove fabricated outage and unknown-tag paths. |
| QueryRouter, ContextBuilder, PromptBuilder, ChatService, AgentController | Match full tags before seed prefixes, attach SQL excerpts, render scoped graph references, remove canned citations, isolate conversations and limit provider error logging. |
| RcaAgent, RecommendationAgent, DashboardController | Resolve the incident's actual asset instead of always P-101, report model unavailability, remove ungrounded prescriptions and replace fabricated dashboard counters. |
| TacitIqApplicationTests, DocumentVerificationTests, audit/lab.py, audit/test_evidence.py | Test schema and registration, parser boundaries, provider failure, document attribution, isolated HTTP scenarios, SQL/Cypher checks and restart comparisons. |

The offline telemetry formatter still labels its source as an OPC-UA simulator. The underlying service generates samples in Java. No OPC-UA transport was demonstrated. The frontend evidence panel also searches for document titles in answer text, so a panel match alone is not proof of retrieval.

## Remaining work in priority order

1. Require a configured, authorized provider and verify grounded answers against a labeled corpus. Evaluate source relevance, abstention, prompt injection defenses and citations before allowing maintenance recommendations. The current excerpt renderer does not synthesize a diagnosis.
2. Add a real, timestamped telemetry ingestion and storage path before deriving health, testing anomaly rules or synchronizing the twin. Keep simulated controls separate. Gate safety and compliance statements on verified evidence.
3. Add OCR and measured extraction quality for diagrams, tables and scans. Extend testing to long, multilingual and mixed-format documents. Add deduplication or explicit version semantics, durable projection reconciliation and ingestion retry.
4. Harden access boundaries, credential configuration and cookie handling. Remove development seed assumptions from production profiles. Audit legacy documents separately. This change does not reprocess existing data or remove previously created false associations.

## How to reproduce

Run from a clean Windows checkout with Java 21 (JAVA_HOME set to the JDK), Maven on PATH with the project dependencies already cached, Python with requests, reportlab and Pillow, Docker Desktop and the frontend dependencies and Playwright Chromium installed. The driver uses the repository's documented local login. Do not point it at existing application services.

1. In backend set `$env:AUDIT_LAB='final'` in each terminal. On a fresh machine with unused lab names and ports run `python audit/lab.py init`. It creates loopback-only pgvector, Redis and Neo4j containers on 15439, 16389 and 17689, then runs Maven offline in a private copy under target. It refuses to overwrite the generated local secret. If these fixtures already exist, reuse the stopped containers with `docker start tiq-final-pg tiq-final-cache tiq-final-graph` and run `python audit/lab.py build` as needed. Do not reset data to repeat the write test.
2. Run `python audit/lab.py serve fixed`. Once the isolated server on port 18091 is healthy run `python audit/lab.py fixed` once in a second terminal against fresh fixtures. It checks the migration and absence of P-786 before writing. The original baseline used a separate lab and P-783. Originals and repaired runs must never share an asset tag or use production services.
3. Create the file `target/core-final/stop-fixed` in the backend directory and wait for the JVM to exit. Restart only the three lab containers with `docker restart -t 60 tiq-final-pg tiq-final-cache tiq-final-graph`. Run `python audit/lab.py serve restart`, then `python audit/lab.py restart` when healthy. Run `python audit/test_evidence.py` before additional uploads. This compares captured JSON, including actual SQL and Cypher results. The optional outage and recovered commands measure the current state without creating failures.
4. For Playwright, run Vite from frontend with VITE_PORT=13001 and VITE_DEV_PROXY_TARGET=http://127.0.0.1:18091. Set TEST_URL=http://localhost:13001, TEST_UPLOAD=1, CHROMIUM_PATH to the installed browser and TACITIQ_TEST_EMAIL and TACITIQ_TEST_PASSWORD from the documented dev fixture. Run `npm.cmd test` only against this disposable lab. It creates a further test document. Run `python audit/lab.py verify` in backend against the normal offline server to check dashboard SQL parity, RCA failure handling and answer grounding.
5. For an authorized external check, `python audit/lab.py provider` sends a synthetic capacity question to Google using the ignored root .env key. The separate `serve provider` and `probe` commands exercise the Spring path on synthetic records. Stop the current audit JVM before changing phase by creating the file `target/core-final/stop-<phase>`. Use `docker stop -t 60 tiq-final-pg tiq-final-cache tiq-final-graph` to preserve the test containers when done. Keep target directories, generated secrets and raw logs private.

The shared observations file contains selected API output and database results. Authentication material, raw logs, absolute paths, repeated chat output and fabricated baseline findings are excluded. Source evidence is synthetic and unsuitable for use as operating instructions.
