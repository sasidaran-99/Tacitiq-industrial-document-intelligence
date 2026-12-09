# Phase 2 implementation record

The Precision changes are in the existing Vite app. No dependencies were added. See [progress](IMPLEMENTATION_PROGRESS.md), [visual comparisons](precision/VISUAL_QA.html), [verification](TEST_REPORT.md) and [performance](PERFORMANCE_REPORT.md). The earlier plan below is preserved for context.

---

## Earlier Midnight release (historical)

# Reconstruction and route inventory

The [flagship brief](FLAGSHIP_BRIEF.md) supersedes the stop at Phase 1 in the [original roadmap](MASTER_ROADMAP.md). Phase 0 and Phase 1 evidence remain in screenshots/ and phase-1/. The new evidence is in midnight/.

| Hash route | Screen and context |
|---|---|
| / or #home | Public product exhibit when signed out |
| #explore | Public story anchor |
| #login | Email sign-in and origin-dependent Google option |
| #overview | Command Center, default for a fresh authenticated account |
| #chat or #chat/{question} | Investigation workspace with optional draft |
| #documents or #documents/{uuid} | Document studio and selected record |
| #documents/upload | Upload dialog |
| #dashboard or #dashboard/{uuid-or-tag} | Asset register and telemetry |
| #graph or #graph/{entity-id} | Graph explorer with optional focus |
| #twin or #twin/{tag} | Illustrative assembly and optional return link |
| #heatmap | Workforce risk and browser-local schedule |
| #events | STOMP console |

Encode context segments. Authentication gates the workspace. Valid hashes take precedence over the saved module. Ctrl or Command + K finds modules, actions, asset records and document titles. The palette uses the same routes as contextual links.

## Architecture

App retains session storage, refresh, logout and Google verification. Public owns storytelling and the sign-in frame. Workspace owns navigation, account actions, connectivity and lazy boundaries. api/data centralizes authenticated feature requests, polling cancellation, record shapes, links and ratio formatting. The existing auth interceptor remains in App. Each module owns its transient state.

Scene manages WebGL and OrbitControls. pumpModel builds eight selectable groups. GraphVisualizer uses SVG and deterministic columns with fixed node bounds. Exact graph identifiers are used for matching. Recharts handles measurement selection, brushing and tooltips. STOMP owns one subscription per mounted console. Pausing freezes the display while the latest 300 events remain buffered.

Zustand and Cytoscape remain unused. No dependency removal was necessary. Future work should prioritize source provenance, durable scheduling, authorized file preview, event replay and measured telemetry.
