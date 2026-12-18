# Baseline · 7b7e7ea

The public route loads Public and motion/Landing, with Exhibit, Story and Evidence. #login renders the email form and optional Google OAuth entry. App owns JWT restoration, fetch refresh/retry, sign-in, logout and the public/workspace boundary. Workspace dispatches hashes, stores preferences locally and lazy loads all eight authenticated views. Session shares event status. api/config resolves the origin, api/data supplies typed authenticated requests, cancellable polling, hash links and formatting. Component state is mostly React hooks. No global store migration is needed.

| Hash | View and data | Baseline issue |
|---|---|---|
| #overview | Overview, summary, assets, incidents, graph, retirement risk, documents | Dense repeated panels |
| #dashboard/id | AssetDashboard, telemetry, prediction, maintenance and incidents | Narrow-screen overflow |
| #graph/id | GraphVisualizer, nodes and traversal | Fixed rectangular columns, duplicate React keys, no alternate list |
| #documents/id or /upload | DocumentIntelligence, DocumentReader, library, status and upload | Evidence and processing compete for attention |
| #chat/context | ChatInterface, queries, assets and references | Context consumes working width |
| #twin | DigitalTwin3D, Scene, pumpModel, local simulation | Controls displace model |
| #events | LiveEventFeed, STOMP and local history | Connection and severity need stronger hierarchy |
| #heatmap | KnowledgeLossHeatmap, retirement risk and local scheduling | Skills hard to compare |
| / and #login | Public and App | Prior scripted examples conflict with stricter data rules |

Reuse ui/controls, parts, precision, typed links, dialog focus, service checks, Scene and the existing keyboard interactions. Consolidate provenance, duplicated tool strips and repeated panel styles. Styles currently cascade from index, public, motion, system and precision CSS. React, Vite, TypeScript, Inter, Lucide, Three, Recharts, Markdown/GFM, STOMP and Google OAuth are in use. Cytoscape and Zustand are installed but not needed for the current renderer or state. Playwright provides integration coverage. See DEPENDENCIES.md for additions.

Baseline lint and npm run build (tsc then Vite) passed. See PROGRESS.md for test outcome. tests/review.mjs captures all ten pages at 1440 and 390 under before/. Anonymous refresh returns 401 without a cookie, expected during session discovery. The asset page overflowed at 390 and the graph warned about duplicated keys.
