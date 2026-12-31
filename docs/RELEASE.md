# TacitIQ release candidate

**Recommended candidate v1.0.0-rc.1** on codex/core-intelligence. Reserve v1.0.0 for a separately approved stable release. Use the local offline rehearsal for the hackathon. Keep live Gemini and physical sensor claims out of the presentation.

## What changed

* The evidence pipeline tracks document versions, page references, OCR results, retrieval and graph projection. Durable jobs reconcile PostgreSQL and Neo4j after interruptions.
* The asset and workspace changes connect LAB condition history and alerts to the twin, investigations, citations and review. Existing module navigation, visual design and models are retained.
* The release build packages CPU inference in the Spring container. A project-scoped Compose stack provides persistent storage, health checks and loopback access. The rehearsal provisions a separate operator and generates synthetic records.

## Verification record

|Check|Result and scope|
|---|---|
|Build|Java 21 build targeting Java 17, Python 3.12.4, Node 22.18.0, Docker Compose 5.1.4 on Windows with Linux containers. Clean source archive at 184777b passed Maven package, checksum-verified model download, npm ci, lint, production build, JavaScript budget (991,129 bytes total) and Compose configuration validation. The running stack was tested separately in the working tree.|
|Backend|21 tests passed, zero failures or skips including mocked provider timeout, one transient retry and no retry on HTTP 403.|
|Prior integration evidence|21 Python checks passed against private captures. These cover earlier experiments including invalid files, prompt injection, conflicting evidence, review, graph reconciliation, history and alert lifecycle. See [hardening](intelligence/HARDENING.md).|
|Browser|14 Playwright tests passed, zero failures or skips in 4.1 minutes. Authenticated journeys and stubbed failure cases. Eight workspaces, responsive layouts, document upload event, graph, assistant, history and twin. No overflow or page errors in the visual matrix.|
|Fresh data services|PostgreSQL with pgvector, Redis and Neo4j healthy. Flyway V1 through V9 succeeded. Uploads use a separate named volume.|
|Documents|Digital manual and raster-only PDF reached DONE. OCR found ZETA-81 on page 1. Vector-only query returned the manual, keyword query returned the scan. Neo4j held P-897 evidence links. A separate report replacement preserved version 1 and updated the graph from 81 C to 85 C at version 2.|
|LAB readings|Missing before first reading. Stale input detected. Normal score 1.0 with zero alerts, critical score 0.0 with three alerts. Duplicate rejected. Browser observed normal in 3464 ms and critical in 4645 ms during one run. These are observations, not latency guarantees.|
|Investigation|Local evidence renderer returned F42, ZETA-81, page and reading identity. Unknown serial was withheld. Operator decision persisted as needs_evidence.|
|Access|Anonymous request denied. Unsupported executable rejected. Restricted user denied private scan, processing, reindex, review and SENSOR submission. The restricted assistant answer omitted the private document ID and ZETA-81.|
|Interruption|Initial restart failed with a stale Neo4j PID. Temporary runtime storage and longer shutdown grace corrected it. Graph retry and reindex after backend interruption passed on the existing rehearsal volumes. A full stop and startup took 98.4 seconds. OCR evidence, vector retrieval, graph links, measurement history and review passed verification afterward.|
|Gemini|Six-case live trial skipped. No authorized key was available. Earlier 403 remains unresolved. No current account/model entitlement or successful external generation established.|

Initial data-service startup took 73 seconds. A later Compose up took 75 seconds with data services running and cached build layers. These timings exclude host compilation and first image downloads. Allow several minutes for a cold setup and rehearse before presenting. A preliminary backend-only startup exited 137 during an overlapping full Compose build. The complete stack subsequently passed its health checks. Run startup commands sequentially.

## Release gates

- [x] Keep secrets, raw captures, model files, generated bundles and local volume contents out of the commit. Preserve the npm lockfile and all migrations.
- [x] Exercise the [demonstration](DEMO.md) on disposable storage. Label all LAB readings and indicate offline mode.
- [ ] Configure an authorized Gemini key privately, verify model access and run the live matrix before claiming cloud inference. A prior 403 does not establish its cause. Never record the request header.
- [ ] Resolve development-tool advisories before stable distribution. npm audit reported 11 moderate, five high and two critical findings including Vite and cross-spawn. The production-only npm audit reported zero. Avoid exposing the development server. Review major upgrades separately and rerun tests. No comprehensive image, Maven or supply-chain audit was performed.
- [ ] Review historical credentials and rotate any reused secrets before sharing Git history. The working tree removes setup password defaults. Existing seed migrations retain historical demo records. Do not reuse the rehearsal database or credentials in the field.
- [ ] Validate backups and restore, TLS, retention, access policies and hardware integration in a dedicated deployment. Image tags can move and Python transitive dependencies are not fully locked.
- [ ] Obtain explicit approval for any push, merge, tag or publication.

The release does not establish calibrated failure prediction, industrial certification or safe equipment operating limits. Rehearsal data should never be used to control machinery.
