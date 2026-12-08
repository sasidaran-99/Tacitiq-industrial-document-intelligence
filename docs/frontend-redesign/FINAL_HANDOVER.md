# TacitIQ · Midnight Industrial handover

Open [TacitIQ](http://localhost:3001) or the [visual comparison](VISUAL_QA.html). Signed-in sessions reopen a saved module. A fresh sign-in opens Command Center. Use Ctrl or Command + K for equipment, documents, actions and modules.

The public exhibit, authentication flow, overview and seven modules share a dark industrial design. The original procedural pump supports orbit, component inspection, isolation, transparency, separation and local controls. The graph uses actual returned edges and exposes the backend's fallback limitation. The assistant no longer generates client-side answers, citations or pretend microphone queries.

The redesign stays on `frontend/tacitiq-experience-redesign`. No push, merge, database reset or unrelated service change was made. The isolated TacitIQ backend was restarted with the tested transaction fix. Its API contracts and authentication semantics are unchanged.

## Review paths

- [Landing](midnight/landing-1440.png), [mobile](midnight/landing-390.png) and [overview](midnight/overview-1440.png)
- [Exploded twin](midnight/exploded.png), [internal inspection](midnight/inspection.png) and [graph traversal](midnight/traversal.png)
- [Assistant evidence](midnight/answer.png), [upload](midnight/upload.png) and [actual event](midnight/event-inspection.png)
- [Routes and architecture](IMPLEMENTATION_PLAN.md), [commits](IMPLEMENTATION_PROGRESS.md), [design](DESIGN_SYSTEM.md), [contracts](API_CONTRACT_MATRIX.md), [tests](TEST_REPORT.md) and [performance](PERFORMANCE_REPORT.md)

## Remaining limits

Google sign-in on the local origin, native OCR and external AI require configuration. The backend can return example graph relationships, generated telemetry, heuristic forecasts and offline responses. Confirm information against authoritative records. The twin is an illustrative model, with viewport expansion inside the app. It has no control connection. Graph labels abbreviate long names and fit mode can require zoom. Inspect the full label and relationships in the side panel.

Documents expose extracted fields without an authorized original-file preview API. Assistant links match record names and do not verify evidence. The backend supplies no separate assistant confidence value. Conversations and event buffers end on navigation. Schedules stay in this browser and send no invitations. High contrast is the alternate theme. Accessibility and performance coverage are bounded as described in the reports.

Two local upload checks remain visible. The pre-fix record is still PENDING. The new record persisted as DONE and produced the matching broker event. No historical record was silently changed.
