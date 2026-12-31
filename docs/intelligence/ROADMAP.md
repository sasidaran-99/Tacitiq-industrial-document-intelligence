# Local intelligence implementation

The baseline is the uncommitted audit on codex/plant-explorer. See ../core-audit/README.md and observations.json for original measurements. Keep the Spring monolith, PostgreSQL with pgvector, Neo4j, Redis, STOMP and React. No live model, OCR or sensor feed was established. The old health simulator generated values and forecasts, the twin used local state and the graph persisted only references. Run the baseline lab and browser tests before the upgrade.

| Phase | Acceptance check |
|---|---|
|1 Provider | Distinguish live, rejected, unavailable and offline requests. Test transient errors. |
|2 Extraction | Recover known scanned text with page attribution and preserve original bytes. |
|3 Retrieval | Rank paraphrases and verify persistent vectors and filters. |
|4 Graph | Inspect source-backed typed relationships with Cypher. |
|5 Ingestion | Validate authenticated timestamped batches, units and replay. |
|6 Health | Exercise threshold, sustained, stale, missing and recovery cases. |
|7 Twin | Verify poll-driven changes in a browser without touching sliders. |
|8 Investigation | Match source identifiers, observations and uncertainty, then check unknowns. |
|9 Workspace | Preserve the eight modules, status labels and existing interactions. |
|10 Reliability | Check validation, concurrent writes, restart and failure reporting. |
|11 Scenario | Run the synthetic pump scenario across actual stores. |
|12 Tests | Maven, live Playwright, build, lint, budget and database assertions. |
|13 Handoff | Publish local evidence and unresolved deployment dependencies. |
