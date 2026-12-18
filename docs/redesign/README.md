# TacitIQ · Industrial intelligence

[Visual comparisons](VISUAL_QA.html) · [Original screens](before/) · [New screens](after/) · [Local site](http://localhost:3001)

Branch `frontend/tacitiq-experience-redesign` starts this review at `7b7e7ea`. Changes stay in the frontend, its tests and documentation. Existing Spring, database, refresh, Google and credential flows remain in place.

## Page guide

| Page | What to try |
|---|---|
| Landing | Orbit the real pump, inspect components and follow the guided separation. Workflow selectors explain authenticated tools without publishing fictitious readings, answers or relationships. |
| Sign-in | Return to the product or sign in from a compact form beside the model. Password visibility and provider configuration are preserved. |
| Command Center | Select the lowest health entry. Compare its open records, matching graph links and fleet position. Use the asset action for actual readings or the separate engineering model for simulation. |
| Asset Dashboard | Open a register entry, change measurement and time window, inspect timestamps with the pointer or keyboard and use Start and End to zoom. Check forecast drivers and expand an incident under Records. |
| Knowledge Graph | Follow the [graph guide](GRAPH_ARCHITECTURE.md). Inspect a relationship, use the list, switch between network, neighborhood and incident-cause views and return through linked records. |
| Operations Assistant | Start from a category or selected equipment. Adjust the context width on desktop, inspect returned references, and retry failed requests. |
| Document Intelligence | Filter the library, switch between list and grid, inspect extracted groups, jump to linked records and check the reported processing state. Upload shows measured transfer progress and waits for the server's response. |
| Digital Twin | Change the camera, select parts, isolate or explode the assembly and inspect the difference between registry health and local control settings. |
| Event Console | Check the broker state, follow the newest received row, pause display, filter by type or severity and inspect the payload. |
| Workforce Planning | Compare assessed expertise, filter by skill and schedule a knowledge capture session in the local calendar. |

The shell uses section-specific accents, grouped navigation, a collapsible rail or drawer, breadcrumb links, a summary API probe and a separate broker state. Ctrl/Cmd+K searches loaded assets, documents, incidents, graph nodes and modules. Use arrows and Enter. Equipment context survives reload in the tab and clears at logout.

## Evidence

- [Audit](AUDIT.md), [design system](DESIGN_SYSTEM.md), [dependency decisions](DEPENDENCIES.md), [stage notes](PROGRESS.md), [limits](LIMITATIONS.md) and [changed files](FILES.md).
- The gallery pairs desktop and phone baselines and exposes all six final widths. Use original size to inspect full names and markers. Viewport captures are from a local development account, with reduced motion for consistent framing. The separate interaction tests cover normal motion and WebGL.
- The initial review detected narrow dashboard overflow, graph duplicate keys and label occlusion near the minimap. The layout now wraps telemetry selectors, sizes the plot to its container, separates React keys from graph IDs and places the minimap in the toolbar. Network starts fitted. Low zoom hides labels to preserve separation. Zoom in, search or use List for full identification.

## Verification

Run commands from `frontend` with Vite on port 3001 and the configured development API. The browser runs used Playwright Chromium with SwiftShader. Set CHROMIUM_PATH if the local browser is installed outside Playwright's defaults. Provide the local test account using TACITIQ_TEST_EMAIL and TACITIQ_TEST_PASSWORD for authenticated checks. Credentials are not stored in these reports.

| Check | Actual result |
|---|---|
| npm run lint | Passed with zero warnings allowed |
| npm run build | TypeScript and Vite passed. The lazy Scene chunk still triggers Vite's 500 kB advisory. |
| npm run budget | Passed without relaxing the existing thresholds |
| npm test | 11 passed in 4.9 minutes. One opt-in persistent upload and broker test skipped. Fixture upload, status polling and broker inspection passed. |
| npm test -- journey.spec.mjs | Passed again after URL and layout refinements. Checks asset selection, telemetry zoom, actual incident navigation, graph modes and filters, reload at two hops, document filters and grid, assistant context, history and keyboard palette. |
| node tests/review.mjs --after | 10 routes at 1920×1080, 1440×900, 1280×720, 1024×768, 768×1024 and 390×844. Before captures used the same script at 1440 and 390 without --after. |

The initial stage 1 build exposed a missing font stylesheet alias. Loading the actual local WOFF2 fixed it. The original asset test expected an immediate link before selecting the second asset. It now verifies the ranked selection and then follows its dashboard link. The full suite exercised the authenticated engineering controls, stream state, graphical traversal, assistant requests, account preferences, mobile drawer and public fallback. Final URL persistence and event layout edits were followed by the targeted journey, lint, build, budget and browser capture checks.

### Production output

The previous local production report recorded 1,349,468 raw JavaScript bytes, including a 175,138-byte entry. The final build contains 976,437 total and a 176,257-byte entry. Total output fell by 373,031 bytes (27.6%). The lazy dashboard chunk is 12,508 bytes after replacing the Recharts import with the local SVG signal inspector. The Three.js scene is 508,944 bytes and remains lazy. Raw output sizes do not predict network transfer time.

### Checkpoints

| Stage | Local commit |
|---|---|
| Baseline | 3f694ad |
| Design system | c85dd87 |
| Shell | 9079698 |
| Graph | 11321c2 |
| Command Center and assets | 4469f08 |
| Assistant and library | 4e630de |
| Twin, events and workforce | 64bdba6 |
| Public site and navigation | 800df8f |

The verification commit contains this report. See PROGRESS.md for the checks after each stage.

The final capture run reported 60 of 60 layouts without horizontal overflow in the measured containers. The only HTTP errors recorded were the expected anonymous refresh responses described in LIMITATIONS.md. A separate Chromium check decoded all 80 gallery images and verified their native widths. The graph capture was refreshed after spacing the inspector ID and attribution.
