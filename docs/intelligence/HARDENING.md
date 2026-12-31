# Enterprise hardening verification

> Earlier host-lab measurements. See the [release report](../RELEASE.md) for subsequent container verification and current limitations.

**Readiness verdict.** TacitIQ can support a controlled, supervised single-plant evaluation. The local document-to-condition workflow is real. Live model reasoning, physical device trust, multi-tenant authorization and production performance remain unverified. Keep engineering decisions with qualified operators.

[Setup and API changes](OPERATIONS.md) · [Measurements and service evidence](hardening-evidence.json) · [Local change inventory](HARDENING-FILES.md) · [Previous baseline](README.md)

## Design decisions and results

1. **Assistant.** PostgreSQL filters ownership, current document state and tag before ranking. Ranking excludes the tag from the semantic query when possible. The application builds citations from stored chunk IDs, versions, page numbers and text. Graph retrieval restricts assertions by retrieved source revision and page. Suspicious excerpts are filtered and source records are untrusted. A configured model may select an existing passage by index. Free-form generated diagnoses, tool commands and invented citations cannot be substituted for that passage. Unsupported output falls back to the evidence renderer. This deliberately limits generative capability. The render includes evidence gaps, contradictions and uncertainty. A matching symptom is not proof of cause. A real provider call still requires a valid owner-supplied Gemini credential.
2. **Documents.** Digital PDF reading uses position sorting. OCR groups tokens by baseline and exposes likely columns. Section detection keeps source pages separate. Multiple matching labeled fields retain line and page coordinates. Unassigned measurement rows and OCR values are flagged for review. The first matched field remains for legacy consumers. Replacements retain the document UUID, advance revision, remove superseded chunks and archive metadata. A test changed an 81 C entry to 85 C while keeping a second 91 C entry. Neo4j returned only the two current entries. The contradiction check reported distinct values. It cannot infer equivalent engineering ranges or automatically determine the applicable operating condition.
3. **Graph.** PostgreSQL records processing and projection work in the same transaction as source changes via V8 triggers. Separate scheduler threads handle parsing and Neo4j independently from STOMP. A transaction-scoped advisory lock serializes each job and a generation check protects newer work. Current graph evidence is rebuilt in one Neo4j transaction. Removed documents queue a tombstone. Only unreferenced application-created reference nodes are pruned. SQL remains authoritative during graph delay. The graph was interrupted during ingestion and the JVM interrupted before driver retries completed. The pending projection restored T88 after restart before manual reconciliation. The first sample showed zero attempts for the new generation while the preceding transaction was retrying. This exercise demonstrates recovery across interruption, not a measured worst-case retry time.
4. **Investigation.** Incident RCA now uses the equipment evidence workflow and reports when measurements or manuals are missing. The original incident path incorrectly produced only a document lookup when no manual matched. A regression verifies the investigation still explains alternatives and missing inputs. Review decisions and notes are saved under the investigator's identity. The review is not independently certified. A P-897 investigation returned F42, ZETA-81, a page citation, the exact sample identifier and an explicit qualification. The serial number question returned insufficient evidence.
5. **Condition.** V9 stores evaluated condition snapshots. Registry health is supplied, condition is calculated. An upper threshold test used warning 70, critical 80 and hysteresis 2. Readings 60, 81, 79, 77, 69 and 67 produced normal, critical, critical, critical, warning and normal. The initial expectation at 77 missed the three-consecutive-breaches escalation. The corrected test requires the sustained explanation at that step, the hold explanation at 79 and stable alert identity through recovery. A separate unit test verifies a single 77 reading leaves the critical band. Trends indicate direction only. No predictive accuracy claim follows.
6. **Workspace.** Kept the existing design and models. Added previous-observation selection, component matching, freshness behavior, alert investigation links, revision and job diagnostics, source links by identifier and operator review. History shows earlier evaluations rather than recalculating old readings against new thresholds. The twin is a visualization. Manual controls, generated forecasts and seeded data remain illustrative.
7. **Background processing.** A real scanned report was interrupted in PROCESSING. It finished on attempt two, yielded one chunk and retained its known record code. Duplicate uploads converged on one UUID. The controller reports failure, retry and graph status. Same-host local inference uses a filtered environment. Page workers are bounded. The encoder uses a serialized, timeout-protected Python pipe and keeps verified weights resident. No additional network service was introduced.
8. **Security.** Owner or privileged access applies to document reads, search, graph overlays, summaries and assistant context. A separate maintenance account saw neither private test data nor private citations. Direct reads and processing returned 404, deletion returned 403, review of another user's record returned 404. An unbound gateway and a refresh token used for API access returned 403. Role checks, purpose-specific tokens, explicit production signing configuration, secure cookies outside dev, restricted broker subscriptions and the seed-account guard reduce exposure. Sensitive writes have SQL audit records. A planted instruction was excluded from the response. These tests do not constitute a full security assessment.
9. **Performance.** A query cache alone reduced repeated lookup latency but the first durable-worker version regressed to 29.67 seconds for 18 uploads. Reusing the local encoder removed the repeated process and model initialization. ORM fetching of related assets was grouped after observing dashboard latency. Memory cost and final timings appear below.

## Independent document checks

Public Danfoss installation and maintenance guides supplied the test material. The private lab used consecutive digital pages plus raster copies in a four-page PDF for each manual. The raw manuals, outputs, private filenames and logs are excluded from the report. No source was sent to a hosted model.

| Official manual | Pages | Before digital / raster | After digital / raster |
|---|---|---|---|
| [PAHT G 256–308, WEG motor](https://assets.danfoss.com/documents/latest/244860/AQ325941540697en-000501.pdf#page=22) | 22–23 | 5/5 and 5/5 | 5/5 and 5/5 |
| [APP 16–22 operation guide, APP 21–30 table](https://assets.danfoss.com/documents/latest/614554/AQ115586503035en-001201.pdf#page=27) | 27–28 | 4/5 and 5/5 | 5/5 and 5/5 |

Each check compares selected product codes and numeric tokens with the first table page of each pair. Following pages had to yield text with the correct extraction method. Position sorting recovered 22.20 on the second digital table. All ten raster targets were already present before refinement. These results do not establish an OCR accuracy percentage for arbitrary forms or correctness of column assignments. Full source SHA-256 values are in the evidence file. The attempted Grundfos retrieval timed out and is excluded.

## Measurements

Windows loopback, development profile, disposable Docker PostgreSQL with pgvector, Redis and Neo4j, Spring JVM capped at 384 MiB heap, CPU inference. Baseline and tuned captures used the same workload on a growing corpus of 32 and 149 chunks respectively. Reported series are medians of five calls unless specified. Cold-start effects, changing workloads and local resource contention preclude a general performance guarantee.

| Measurement | Previous | Tuned |
|---|---:|---:|
| Scan upload through OCR, embedding and DONE, one run | 16.24 s | 12.77 s |
| 18 short files, three clients, through DONE | 22.59 s | 2.77 s |
| Same semantic query, five calls | 3467.9 ms | 23.2 ms |
| Graph API including SQL overlay | 230.6 ms | 217.9 ms |
| Condition read | 34.7 ms | 27.6 ms |
| Dashboard summary | 160.7 ms | 209.6 ms |
| 100 backfilled readings, four concurrent batches | 835.3 ms | 365.8 ms |
| JVM resident memory after workload | 423 MB | 428 MB |
| Resident encoder child after workload | none | 103 MB |

The last build handled 72 additional short documents using six client threads in 8.21 seconds. SQL counted 72 chunks with 72 embeddings, about 8.8 indexed chunks/s including upload and parsing. The corpus then contained 223 chunks. Five distinct searches took 90–191 ms. JVM and child RSS were 455 MB and 103 MB. During concurrent browser testing dashboard and graph medians reached 993.8 and 773.3 ms. One graph job was still active at the immediate load checkpoint. POST-to-display samples took 3474 ms for normal and 4049 ms for critical in the initial browser run. The final full suite recorded 3307 ms and 4787 ms respectively. These timings include browser and endpoint overhead. The adapter timing experiment below is separate. No memory high-water mark or hardware latency is inferred.

## Verification ledger

| Check | Passed | Failed | Skipped |
|---|---:|---:|---:|
| Maven package and JUnit | 20 | 0 | 0 |
| Private capture regression assertions | 8 | 0 | 0 |
| Final Playwright suite | 14 | 0 | 0 |

The initial full browser run passed 13 of 14. The journey discovered a real empty chart when the selected asset recorded only temperature. The first available recorded metric now appears automatically. The original journey passed in isolation and in the complete rerun. The twin test also selects a prior normal observation and returns to current critical state. ESLint, TypeScript, production build and bundle budget passed. The budget measured 176,643 entry bytes and 993,683 total bytes. A large lazy-loaded 3D chunk still produces a Vite warning.

With competing work finished, initial five-request medians were 30.6 ms for dashboard, 79.2 ms for graph and 19.7 ms for the repeated search. A direct check returned 151 completed SQL documents and 151 graph documents with no pending jobs, orphaned evidence or duplicate ASSERTS or REFERENCES edges. These are count and relationship checks, not an exhaustive every-field comparison.

In the first live outage, the observation ended while a retry was still running. The driver recovered on its own within one job attempt. A longer follow-up kept the backend running until the driver exhausted its internal retries. The SQL-backed processing endpoint showed IllegalStateException after 65.2 seconds. The recovered projection contained the expected fault code on attempt 2, with no manual replay. A final check found 154 completed SQL and graph records after additional uploads, with zero pending work, duplicate document edges or orphaned facts.

The isolated adapter benchmark used the same local inspection PNG and batches of 32 short texts. OCR took 4502 ms and 4190 ms in single fresh-process measurements. Fresh encoder batches took 1946 ms and 2101 ms respectively. The final loaded encoder had a median of 144 ms per batch over three warm trials, approximately 222 vectors per second for this narrow workload. This includes Python pipe I/O. The process remains resident between calls. These microbenchmarks cannot predict performance on long technical pages.

No automated test was counted as live Gemini or physical equipment verification. Historical provider contracts were tested with doubles.

## Reproduction and limitations

Use the isolated setup in OPERATIONS.md. Reuse an isolated lab with the seeded P-897 scenario, the maintenance fixture and originals. Never run against operational data. The additional harness uses PyMuPDF and psutil under backend/target/core-final/bench. Place the linked PDFs in target/core-final/industry1.pdf and industry2.pdf in the listed order. Use the same AUDIT_LAB setting as the existing lab.

- The backend/audit/harden.py phases before, after and tuned benchmark a server started under the matching lab phase name. The two manual runs manual1 and manual2 compare parser versions. Replaying both on new code does not reconstruct historical performance.
- Run checks, safety and pump for document boundaries, replacement, alert behavior, RCA, hostile text filtering and the full investigation. The load phase uses the process ID in verified.log. Test outputs remain under target/core-final. These are synthetic inputs and public manuals.
- For interruption testing stop only the isolated graph, run queue, then crash against a lab JVM named tuned. Restart the isolated graph and the lab as verified. Run resume, recover and settled. Reconciliation can take time to drain. Allow the jobs to finish before a final comparison. For the second outage run delayed with only the graph stopped, restart that graph and run retry with the backend still active. Run settled again after it drains. For the adapter timing comparison use python audit/model_timing.py followed by the previous and current local_model.py paths, with the same pinned model directory and Python environment. The private baseline here came from the prior lab build mirror. Use python audit/test_hardening.py to validate the private captures and the frontend commands in the operations guide for browser checks.
- The current access model is single-plant. Administrators and plant managers have broad read privileges. Sensor identities are account bindings, not hardware attestations. No independent penetration test, external identity rollout, production secret rotation, physical acquisition, equipment calibration or engineering validation was performed.
- Reconciliation covers application-managed records. It is not a continuous audit of arbitrary external Neo4j modifications. Retention and secure erasure of archived originals, independent backups, distributed load tests and high-availability failover are open. Parsing is bounded but lacks OS-level isolation or malware scanning. Review tables, ambiguous identifiers, mixed-content pages and conflicting units manually.
- The private OCR and embedding packages must be provisioned for the runtime. The existing application container was not rebuilt for those dependencies. Live Gemini quality, unsupported languages, cross-plant authorization and production-scale throughput are unverified.
