# TacitIQ implementation plan

[Original brief and acceptance criteria](MASTER_ROADMAP.md) · [Baseline](PHASE_0_HANDOVER.md)

React 18 and TypeScript run under Vite 5. App owns the JWT session, Google sign-in, refresh interceptor and login form. Originally it also mounted one of seven statically imported components by tab name. Features own their fetch calls and local state. Tailwind and global CSS style them. Three.js, hand-positioned SVG, Recharts and STOMP serve distinct modules. No active source imports of Zustand or Cytoscape were found. Keep both pending the graph and state decisions.

1. **Foundation.** Protect the baseline, extract the authenticated shell, introduce tokens and shared controls, lazy-load modules, verify navigation and stop for review.
2. **Public experience.** Build the interactive document-to-insight story and refresh sign-in.
3. **Core intelligence.** Rework assistant evidence, asset discovery and document processing. Replace placeholder values with explicit unavailable states.
4. **Visualization.** Add camera controls, telemetry provenance, collision-free graph layout and API-backed traversal.
5. **Enterprise workflows.** Improve workforce scheduling, stream lifecycle and account interactions.
6. **Refinement.** Audit keyboard access, motion, mobile module interiors, contrast and runtime performance.
7. **Release verification.** Repeat API, upload, socket, browser and production gates. Compare screenshots and complete handover.

At each gate review the diff, run lint, tests and build, capture browser evidence, record limitations and commit locally. No push or merge is planned.
