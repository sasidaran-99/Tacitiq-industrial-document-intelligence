# TacitIQ — Comprehensive Frontend Experience Transformation

## Role

Act as a principal frontend engineer, senior product designer, creative developer, enterprise UX architect and application performance engineer.

You are responsible for transforming TacitIQ into a premium, production-quality Industrial Intelligence and Operations Platform.

This is not a simple CSS refresh, dashboard recoloring or typography replacement. It is a comprehensive reconstruction of the frontend experience while preserving existing backend capabilities and functional integrations.

## 1. Project context

Project: TacitIQ — Industrial Document Intelligence and Operations Intelligence Platform

Repository:

`C:\Users\Sasidaran\Desktop\Sasidaran\Projects\TacitIQ\EconomicTimes`

Current branch:

`frontend/tacitiq-experience-redesign`

Verified upstream baseline:

`cf13ff9910b626d9da39a9b2e327d3c1ec6fcbc1`

Frontend: `http://localhost:3001`

Backend: `http://127.0.0.1:8090`

Infrastructure:

- PostgreSQL with pgvector: 5435
- Redis: 6380
- Neo4j: 7474 / 7687
- Spring Boot 3.3.0
- Java 21
- React, TypeScript and Vite
- Three.js
- REST APIs
- STOMP WebSocket communication
- Local JWT authentication

Phase 0 has already been completed by Antigravity.

Do not repeat the entire restoration process.

## 2. Mandatory initial inspection

Before writing implementation code, read:

- `docs/frontend-redesign/PHASE_0_HANDOVER.md`
- `docs/frontend-redesign/screenshots/`
- `README.md`
- `frontend/package.json`
- `frontend/vite.config.ts`
- Complete frontend source directory
- Relevant backend controllers, DTOs and service contracts
- Existing environment variable templates

Inspect the current Git status, staged and unstaged changes, branch history and latest commit.

Phase 0 introduced minimal changes in:

- `ChatInterface.tsx`
- `DocumentIntelligence.tsx`
- `vite.config.ts`

Preserve these verified improvements.

Determine whether the Phase 0 changes and handover documentation are committed. If not, review them and establish a safe local baseline checkpoint containing only appropriate files.

Never commit credentials, tokens, `.env.local`, generated dependency directories or unrelated files.

Do not reset, force-push, overwrite teammate work or merge the redesign into main.

Inspect the existing running processes before starting additional instances.

## 3. Baseline findings

The previous verification established:

- Backend compilation, tests and packaging passed.
- 20 REST endpoint checks passed.
- Frontend lint and production build passed.
- 28 API and WebSocket browser calls returned expected responses.
- Local JWT authentication worked.
- Document upload reached DONE.
- STOMP WebSocket reached CONNECTED.
- Fourteen baseline screenshots were captured.

Known deficiencies:

- At 390 × 844 viewport size, the fixed 256px sidebar leaves only 134px for main content.
- Frontend lacks an automated test script.
- Initial JavaScript bundle is approximately 1.3 MB.
- Knowledge graph nodes collide due to simplistic positioning.
- Knowledge graph contains a hardcoded P-101 trace path.
- Digital twin lacks OrbitControls.
- Digital twin calculations are partly client-side simulations.
- Asset dashboard displays a hardcoded subset of assets.
- Some chat citations, alerts and metrics are mocked.
- Chat user message contrast is poor.
- Confidence percentage formatting is inconsistent.
- Workforce scheduler persistence is local only.
- Profile interactions use browser alert dialogs.
- Some Tailwind classes are undefined.
- Some declared libraries may be unused.

Confirm these findings against actual source files.

## 4. Product identity

Position TacitIQ as an Industrial Intelligence Operating System that connects:

- Industrial documents
- Operational knowledge
- Equipment telemetry
- AI-assisted decision-making
- Asset health
- Workforce intelligence
- Digital twins
- Real-time industrial events

The interface should communicate that these capabilities belong to one unified product rather than seven unrelated modules.

Design inspiration:

- Palantir Foundry: connected operational intelligence
- Siemens industrial platforms: equipment monitoring and engineering interfaces
- Linear: precise interaction quality
- Vercel: product storytelling and visual execution

Do not clone these interfaces.

Create an original TacitIQ identity.

## 5. Visual design system

Develop a cohesive enterprise design system.

Suggested starting palette:

- Application background: #0B0F14
- Primary surface: #151C24
- Elevated surface: #1C2630
- Industrial amber: #F5A524
- Technical cyan: #22D3EE
- Primary text: #E5E7EB
- Secondary text: accessible muted slate
- Success: semantic green
- Warning: semantic amber
- Critical: semantic red

Treat these as initial design recommendations rather than rigid requirements.

Use Geist or Inter for interface typography and a suitable monospace font for technical values, timestamps, identifiers and telemetry.

Establish centralized tokens for:

- Colors
- Typography
- Spacing
- Borders
- Surface elevation
- Shadows
- Focus rings
- Responsive breakpoints
- Animation durations
- Easing curves
- Semantic states

Create reusable components for:

- Buttons
- Icon buttons
- Inputs
- Selects
- Tabs
- Dropdowns
- Dialogs
- Drawers
- Tooltips
- Data tables
- Status indicators
- KPI cards
- Charts
- Skeleton loaders
- Empty states
- Error states
- Toast notifications
- Command palette
- Page headers
- Section headers
- Evidence panels

Avoid excessive glassmorphism, unnecessary gradients, oversized rounded cards, decorative glowing borders and generic AI-generated dashboard aesthetics.

Maintain professional industrial information density without sacrificing readability.

## 6. Premium landing page

Create or reconstruct a public-facing landing page while preserving access to the existing authentication flow.

### Hero

Build a distinctive hero experience communicating industrial knowledge, intelligence and operational visibility.

Include an interactive visual demonstrating the relationship between:

Industrial document → Knowledge extraction → Connected knowledge graph → Equipment intelligence → Operational insight

Use a lightweight interactive SVG, Canvas or Three.js visualization according to performance requirements.

Avoid a generic floating dashboard mockup as the only visual.

The hero should include:

- Clear product proposition
- Concise supporting description
- Primary CTA leading to authentication or application access
- Secondary CTA leading to product exploration
- Interactive visual elements
- Subtle technical motion

### Scroll-driven storytelling

Create a sequence of product capability sections.

Demonstrate:

1. Transforming industrial documents into actionable knowledge.
2. Connecting information through knowledge graphs.
3. Monitoring physical equipment through digital twins.
4. Understanding asset health and operational risks.
5. Assisting industrial teams with contextual AI.
6. Preserving workforce knowledge and expertise.

Use purposeful scroll-triggered transitions, animated relationship lines, progressively revealed content and interactive demonstrations.

Do not add animation merely for decoration.

Use real application screenshots, original technical illustrations or clearly labeled illustrative demonstrations.

Do not fabricate customer logos, industrial deployments, customer testimonials, performance statistics or commercial achievements.

### Landing performance

- Lazy-load expensive visualizations.
- Provide lightweight mobile alternatives.
- Respect prefers-reduced-motion.
- Prevent scroll jank.
- Avoid hijacking normal browser scrolling.
- Ensure calls to action remain functional.

## 7. Application shell

Reconstruct the authenticated application layout.

Include:

- Collapsible desktop sidebar
- Mobile navigation drawer
- Consistent application header
- Breadcrumbs where appropriate
- Global search or command palette where supported
- User profile menu
- Meaningful service connection indicators
- Contextual page actions
- Consistent content layout
- Responsive main workspace

Organize the seven existing modules into logical navigation groups.

Ensure users understand:

- Their current location
- Available actions
- Selected asset or document context
- Relevant operational status
- Whether information is live, simulated, stale or unavailable

Fix the existing mobile sidebar issue completely.

Preserve all existing module accessibility and authentication protections.

If restructuring navigation into dedicated routes, preserve existing entry points and ensure refresh and back/forward navigation work.

## 8. Operations Assistant redesign

Transform the Operations Assistant into an industrial intelligence workspace.

Include:

- Professional conversational layout
- Readable user and assistant messages
- Streaming indicators only if genuinely supported
- Suggestion prompts relevant to industrial operations
- Contextual asset selection where supported
- Evidence and citation panels
- Related document references
- Confidence indicators
- Structured responses
- Clear loading and failure states
- Conversation controls where supported by existing functionality

Fix user bubble contrast and percentage formatting.

Inspect backend response semantics before converting confidence scores into percentages.

Never fabricate citations, evidence or source documents.

Do not present deterministic offline responses as live LLM-generated responses.

Clearly communicate when the Gemini integration is unavailable and the offline fallback is active.

## 9. Asset Dashboard redesign

Create an industrial asset monitoring workspace.

Include:

- Asset inventory
- Equipment selection
- Asset health indicators
- Remaining useful life
- Telemetry trends
- Maintenance information
- Operational risk indicators
- SHAP or explainability visualizations where supported
- Alert summaries
- Contextual equipment details

Use the actual asset inventory returned by the backend instead of a hardcoded subset.

Implement effective visual hierarchy for normal, warning and critical states.

Include meaningful chart units, timestamps and data freshness.

Never replace unavailable backend data with invented operational metrics.

Use honest empty, unavailable and simulated-data states.

## 10. Digital Twin 3D redesign

This should become one of TacitIQ's strongest visual experiences.

Inspect the existing Three.js implementation and equipment model.

Enhance it with:

- Orbit controls
- Pan and zoom
- Reset camera
- Equipment component inspection
- Interactive component hotspots
- Selected-component highlighting
- Contextual equipment information
- Operational status overlays
- Telemetry visualization
- Adjustable simulation controls
- Play and pause controls
- Camera presets
- Responsive viewport
- Optional fullscreen mode

Consider exploded-view transitions only where supported by the existing geometry.

Do not visually misrepresent client-side simulations as real equipment telemetry.

Clearly separate live values from calculated or illustrative values.

### Three.js performance

- Dispose geometries, materials and textures when appropriate.
- Avoid unnecessary animation loops.
- Pause rendering when hidden or inactive where feasible.
- Cap device pixel ratio.
- Optimize shadows and lighting.
- Avoid excessive post-processing.
- Provide low-performance and WebGL-unavailable fallbacks.
- Respect reduced-motion settings.

The existing headless Chromium WebGL performance issue must not prevent unrelated browser tests.

## 11. Knowledge Graph redesign

Transform the current graph into a professional intelligence exploration interface.

Replace simplistic coordinate generation with a suitable graph layout algorithm or graph-rendering library.

Inspect existing dependencies before choosing a library.

Implement:

- Non-overlapping or collision-aware node layout
- Zoom and pan
- Fit-to-view
- Node selection
- Relationship highlighting
- Node-type filters
- Search
- Contextual information panel
- Expandable related entities where supported
- Relationship labels
- Trace visualization
- Reset layout
- Clear legend

Remove hardcoded trace paths where genuine graph traversal results are available.

Preserve backend node and relationship identifiers.

Never fabricate relationships or graph evidence.

Handle disconnected graphs, large graphs and empty datasets.

## 12. Document Intelligence redesign

Build a professional document-processing workspace.

Include:

- Drag-and-drop upload
- File selection
- Supported file information
- Upload progress when genuinely measurable
- Processing status
- Document inventory
- Search and filters where supported
- Document inspection
- Extracted information
- Document metadata
- Related graph entities
- Processing failures
- Retry controls where supported

Preserve the verified upload-to-DONE workflow.

Clearly distinguish genuine text extraction from mock OCR.

Native Tesseract is currently unavailable. Do not suggest that simulated OCR is equivalent to real OCR.

Maintain the connection between documents and knowledge graph entities.

## 13. Workforce Planning redesign

Create a cohesive workforce intelligence workspace.

Include:

- Retirement risk visualization
- Knowledge retention indicators
- Workforce overview
- Skill or knowledge distribution where supported
- Training session scheduler
- Contextual risk information
- Clear scheduling controls

Replace generic browser alerts with accessible dialogs or notifications.

The existing scheduler is local-only. Do not imply server persistence unless the backend supports it.

Clearly identify local-session limitations.

Do not introduce backend persistence changes without separately identifying and justifying the required scope.

## 14. Live Event Console redesign

Create an industrial event monitoring interface.

Include:

- Live connection indicator
- Event stream
- Severity filters
- Search
- Pause and resume display
- Event details
- Timestamps
- Reconnection states
- Clear empty states
- Accessible status colors
- Connection failure handling

Preserve existing STOMP WebSocket communication.

Avoid unnecessary duplicate subscriptions.

Ensure subscriptions are cleaned up correctly.

Do not fabricate live events or claim a connection is active without confirmation.

Consider list virtualization or bounded event retention if the event volume requires it.

## 15. Authentication and account experience

Redesign:

- Login interface
- Registration if implemented
- Profile dropdown
- Account actions
- Session-expired experience
- Logout confirmation where appropriate

Preserve local JWT authentication and existing authorization behavior.

Google OAuth currently fails on localhost:3001 due to an unauthorized origin.

Handle this limitation gracefully.

Do not weaken authentication, remove authorization checks or expose tokens to solve frontend integration problems.

## 16. Motion and interaction system

Introduce meaningful animations throughout the product.

Examples:

- Page transitions
- Sidebar expansion
- Context panel transitions
- Equipment selection
- Graph relationship highlighting
- Chart updates
- Upload states
- Command palette interactions
- Loading skeletons
- Dialog transitions
- Scroll-driven landing page storytelling

Use CSS transitions for simple interactions and an animation library only where it provides meaningful value.

Animations must improve understanding and usability.

Avoid:

- Constant unrelated floating effects
- Excessive glowing objects
- Long blocking transitions
- Animating every card on every render
- Layout instability
- Heavy background animations on operational pages

Respect prefers-reduced-motion across the application.

## 17. Frontend architecture improvements

Inspect actual source architecture before restructuring.

Improve separation between:

- Application shell
- Shared UI components
- Feature-specific components
- API service layer
- Authentication
- State management
- Custom hooks
- Visualization components
- Types and interfaces
- Design tokens
- Utilities

Prefer incremental refactoring over unnecessary full rewrites.

Do not replace working API contracts.

Review declared dependencies, including potentially unused Zustand and Cytoscape.

Remove dependencies only after confirming they are genuinely unused and unnecessary.

Introduce route-level or module-level lazy loading, especially for Three.js, graph rendering and other expensive visualizations.

## 18. Responsive design and accessibility

Verify at minimum:

- 1920 × 1080
- 1440 × 900
- 1280 × 720
- 1024 × 768
- 768 × 1024
- 390 × 844
- 360px mobile width

Ensure:

- No unintended horizontal overflow
- Responsive charts
- Mobile navigation
- Usable tables
- Readable typography
- Touch-friendly controls
- Accessible dialogs
- Keyboard navigation
- Visible focus indicators
- Semantic HTML
- Accessible contrast
- Reduced-motion support

Aim for WCAG 2.2 AA accessibility in critical workflows.

## 19. Testing infrastructure

The existing frontend lacks automated tests.

Introduce a lightweight and maintainable frontend testing setup compatible with the repository.

Prefer Vitest, React Testing Library and Playwright where appropriate.

Cover:

- Login and logout
- Protected navigation
- Application shell
- Responsive sidebar
- Chat message rendering
- Confidence score formatting
- Document processing states
- Asset selection
- Knowledge graph interactions
- Digital twin controls
- Workforce scheduler
- WebSocket connection states
- Error and loading states

Do not delete meaningful tests simply to obtain passing results.

Use bounded browser verification with explicit timeouts.

Do not wait for network idle on pages with persistent WebSocket connections or continuous telemetry.

## 20. Performance optimization

Record a pre-redesign performance baseline.

Measure:

- Initial JavaScript bundle
- Route-level chunks
- Build size
- Main rendering bottlenecks
- Expensive component mounts
- WebGL performance
- Graph performance
- Unnecessary re-renders

Improve initial loading through:

- Code splitting
- Lazy loading
- Efficient asset handling
- Appropriate memoization
- Deferred expensive visualization initialization
- Cleanup of subscriptions and animation loops

Report measured before-and-after results.

Do not invent Lighthouse scores or performance improvements.

## 21. Backend preservation

The project is a frontend-focused redesign.

Do not:

- Replace Spring Boot services
- Rewrite database architecture
- Change API contracts without necessity
- Modify authentication semantics
- Introduce unnecessary microservices
- Delete database volumes
- Reset existing infrastructure
- Modify unrelated projects
- Fabricate AI responses
- Fabricate telemetry or document evidence

Where existing backend limitations prevent a desired frontend capability, implement an honest limitation state and document the required future backend enhancement.

## 22. Execution phases

Execute the transformation in the following sequence:

### Phase 1 — Design foundation
- Baseline review
- Design system
- Shared component library
- Application shell
- Responsive navigation
- Testing foundation

### Phase 2 — Public-facing experience
- Landing page
- Product storytelling
- Interactive hero
- Authentication experience

### Phase 3 — Core intelligence workspace
- Operations Assistant
- Asset Dashboard
- Document Intelligence

### Phase 4 — Advanced visualizations
- Digital Twin 3D
- Knowledge Graph
- Telemetry visualizations

### Phase 5 — Enterprise modules
- Workforce Planning
- Live Event Console
- Profile and global interactions

### Phase 6 — Refinement
- Motion
- Accessibility
- Responsiveness
- Performance
- Cross-module consistency

### Phase 7 — Final verification
- Automated tests
- Production build
- Backend integration smoke tests
- Browser verification
- Screenshot comparison
- Final documentation

Complete each phase with a functioning application state.

At the end of every phase:

- Run relevant lint and test commands.
- Run the production build.
- Verify changed workflows in a browser.
- Capture screenshots.
- Review Git differences.
- Create a logical local checkpoint commit containing only reviewed changes.
- Document remaining issues.

Do not push or merge changes into main without explicit user instruction.

## 23. Documentation

Create and maintain:

`docs/frontend-redesign/DESIGN_SYSTEM.md`

`docs/frontend-redesign/IMPLEMENTATION_PLAN.md`

`docs/frontend-redesign/IMPLEMENTATION_PROGRESS.md`

`docs/frontend-redesign/API_CONTRACT_MATRIX.md`

`docs/frontend-redesign/TEST_REPORT.md`

`docs/frontend-redesign/PERFORMANCE_REPORT.md`

`docs/frontend-redesign/FINAL_HANDOVER.md`

Store redesigned screenshots separately from the Phase 0 baseline screenshots.

Document design decisions, implementation changes, known limitations and verification evidence.

## 24. Final acceptance criteria

The transformation is successful only when:

- All seven existing application modules remain accessible.
- The landing page has a distinctive premium identity.
- The application has a cohesive enterprise design system.
- The Digital Twin offers genuinely useful interactive controls.
- The Knowledge Graph supports meaningful exploration without the known layout collisions.
- Existing REST API and WebSocket integrations remain functional.
- Document upload and processing remain functional.
- Authentication and authorization remain intact.
- Mobile layouts are usable.
- Mock and simulated data are clearly distinguished from real data.
- Frontend tests, lint and production builds pass.
- Performance is measured and unnecessary initial bundle weight is reduced.
- No unrelated projects or production infrastructure are affected.
- Git history remains recoverable.
- All reported results are supported by actual verification.

## 25. Immediate instruction

Begin by inspecting the existing repository, Phase 0 handover document and baseline screenshots.

Produce a concise implementation plan and identify the actual frontend architecture.

Then immediately implement Phase 1: Design System, Frontend Foundation and Application Shell.

Do not merely return design suggestions or an implementation plan.

Complete Phase 1 with working code, tests, screenshots, a verified production build and a local Git checkpoint.

Stop at the Phase 1 review checkpoint so the user can evaluate the new visual direction before the remaining modules are redesigned.

Preserve the complete master roadmap for subsequent execution.

The objective is to make TacitIQ a flagship portfolio project with the visual quality, technical depth and operational usability of a genuine industrial intelligence product.