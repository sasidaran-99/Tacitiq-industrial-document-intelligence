# TacitIQ · Precision Industrial

Open [the local app](http://localhost:3001) and [compare screenshots](precision/VISUAL_QA.html). Select a screen and a viewport, then open either image at full size. The laptop comparison uses the same local app before and after this phase. The wider desktop and phone comparisons reuse the Midnight archive. The seven separately referenced screenshots were unavailable in the attachment directory.

## Additional review of analytics and graph navigation

Open [expanded telemetry](precision/after/telemetry-focus.png) and [forecast comparison](precision/after/forecast.png). The register folds without losing chart state. On phones it starts closed and folds again after equipment selection. Health and failure indicators use the reported fractions. Life is shown in days. The forecast compares the three available horizons on a common probability scale. The graph header now provides keyboard search and keeps the inspector available for the selected record.

The visual review includes a separate comparison against the first Precision pass at commit `a3f0c6d`. No second verification upload was made during this review.

## What changed

| Screen | Workflow |
| --- | --- |
| Shared shell | Narrower collapsible rail, grouped breadcrumbs, record search, account controls and separate API, broker and unverified service status |
| Command Center | Compare fleet health against the mean, open a record, inspect an incident or enter the pump workspace |
| Operations Assistant | Keep conversation and selected equipment across module changes, switch context sources, inspect references and retry failures |
| Document Intelligence | Search and filter the library, inspect compact filenames, switch among five sections, group unavailable fields and check processing |
| Asset Dashboard | Choose equipment, compare generated traces, inspect a time range, then review forecasts or associated records |
| Knowledge Graph | Focus readable nodes, fit the network, inspect directions and follow a returned path one step at a time |
| Digital Twin | Use grouped camera and display tools, a component index, aligned setpoints and phone inspector tabs. Geometry and scene implementation are unchanged |
| Workforce Planning | Identify retirement horizons and scarce skills, then schedule local interviews |
| Live Event Console | Inspect a bounded stream by time, category, record and severity. Display pause keeps receiving messages |
| Landing and authentication | Navigate the product story, inspect the same pump and reveal the password inline |

## Operating limits

The backend can supply example graph edges, offline assistant responses, generated telemetry, estimated forecasts and heuristic or mock extraction. Verify them against original records. A matched name alone cannot establish evidence. There is no authorized original-file preview endpoint or independent AI/OCR health probe. Very long labels use ellipses, titles or the inspector. Fit view trades label size for coverage. Pan or focus to read a dense graph.

The pump is illustrative and local. Fullscreen expands within the app. Google sign-in needs a configured origin. Conversation state lasts until reload or sign-out. The event buffer ends when leaving the console. Schedules stay in this browser and send no invitations. Background polling is bounded. Use manual refresh for a long job.

The integration check added one labeled text file to the local library and confirmed its broker event. The earlier pending verification record was left intact. The existing development data containers were restarted to restore connectivity. No backend code, credentials, database schema or deployment settings changed in this phase.

See [checks](TEST_REPORT.md), [measurements](PERFORMANCE_REPORT.md), [design](DESIGN_SYSTEM.md) and [local history](IMPLEMENTATION_PROGRESS.md).

---

## Earlier Midnight release (historical)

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
