# TacitIQ — Flagship Frontend Reconstruction & Interactive Experience Transformation

## 1. Role and objective

Act as a principal frontend engineer, award-winning product designer, creative developer, Three.js specialist, data visualization engineer and senior enterprise UX architect.

Your objective is to completely transform the existing TacitIQ frontend into a visually distinctive, highly interactive, dynamic and production-quality Industrial Intelligence Operating System.

The existing application is functional, but its visual execution is extremely average.

I do not want another incremental styling update, basic dashboard redesign, dark-mode conversion or generic AI-generated SaaS interface.

I want a comprehensive frontend reconstruction that demonstrates exceptional frontend engineering, interaction design, visualization capabilities and attention to detail.

TacitIQ should become a flagship portfolio project that visually and technically demonstrates advanced frontend engineering.

## 2. Existing project context

Repository:

`C:\Users\Sasidaran\Desktop\Sasidaran\Projects\TacitIQ\EconomicTimes`

Development branch:

`frontend/tacitiq-experience-redesign`

Original verified baseline:

`cf13ff9910b626d9da39a9b2e327d3c1ec6fcbc1`

Frontend:

`http://localhost:3001`

Backend:

`http://localhost:8090`

Existing infrastructure:

- React
- TypeScript
- Vite
- Tailwind CSS
- Three.js
- Spring Boot
- PostgreSQL with pgvector
- Redis
- Neo4j
- REST APIs
- STOMP WebSockets
- JWT authentication

The project has already undergone Phase 0 repository restoration, synchronization, build verification and functional verification.

Some frontend foundation improvements may already have been implemented after Phase 0.

Inspect the current repository and preserve all meaningful existing improvements.

Do not blindly revert to the original baseline commit.

Read:

- `docs/frontend-redesign/PHASE_0_HANDOVER.md`
- Existing implementation progress documentation
- Existing screenshots
- Frontend source files
- Package configuration
- Relevant backend API contracts

Use the current application as the functional foundation, not as a visual template.

## 3. Problems with the current frontend

The screenshots provided by the user demonstrate the following shortcomings:

- Washed-out white and pale-blue backgrounds.
- Generic mint-green buttons and gradients.
- Weak visual hierarchy.
- Excessive empty space.
- Ordinary form layouts.
- Uninteresting typography.
- Basic navigation.
- Overlapping knowledge graph nodes and labels.
- Unattractive graph edges.
- Oversized charts without sufficient analytical context.
- Extremely primitive-looking 3D equipment.
- Unnecessary rounded white cards.
- Limited contextual interactions.
- Lack of visual storytelling.
- No distinctive product identity.
- Insufficient animation and motion design.
- Weak connection between individual application modules.

Do not preserve these visual patterns simply because they already exist.

Reconstruct layouts, components and interactions wherever necessary.

## 4. Creative direction

Design TacitIQ as a next-generation industrial intelligence command center.

The product should communicate:

- Precision
- Engineering
- Operational awareness
- Connected intelligence
- Industrial reliability
- Technical sophistication
- Premium execution

Draw conceptual inspiration from:

- Palantir Foundry — connected operational intelligence.
- Siemens industrial software — engineering-focused interfaces.
- Linear — exceptional interaction quality.
- Vercel — polished typography and product storytelling.
- Modern aerospace control interfaces — technical information hierarchy.
- Professional CAD and digital twin software — interactive equipment visualization.

Do not directly copy these products.

Create an original and identifiable TacitIQ design language.

The experience should feel premium without looking like a gaming dashboard or science-fiction HUD.

## 5. Completely replace the color theme

Implement a new dark-first design system called Midnight Industrial.

Use the following palette as the starting point:

| Token | Color |
|---|---|
| Primary background | #080C14 |
| Secondary background | #0C121D |
| Standard surface | #101824 |
| Elevated surface | #192638 |
| Interactive surface | #1D2D40 |
| Border | #29394C |
| Primary accent | #4F8CFF |
| Secondary accent | #22D3EE |
| Industrial warning | #FFB454 |
| Success | #34D399 |
| Critical | #F87171 |
| Primary text | #EAF0F8 |
| Secondary text | #A3B2C5 |
| Muted text | #748399 |

Refine the tokens where accessibility requires it.

Use:

- Deep midnight backgrounds.
- Layered navy and graphite surfaces.
- Controlled electric-blue accents.
- Subtle cyan data highlights.
- Amber reserved primarily for warnings and operational attention.
- Crisp, readable typography.
- Carefully designed borders.
- Subtle shadows.
- Restrained gradients.

Do not use:

- Excessive neon glow.
- Unnecessary glassmorphism.
- Rainbow gradients.
- Purple everywhere.
- Washed-out pastel surfaces.
- Oversized border radii.
- Excessively pill-shaped controls.
- Heavy drop shadows on every card.
- Low-contrast gray text.

Make the dark theme the default.

If implementing a light theme, build it as an intentional alternative using the same centralized token system. Do not allow it to compromise the primary dark experience.

Persist the user's theme preference locally.

## 6. Typography and design system

Use Geist or Inter for interface typography.

Use JetBrains Mono or an appropriate monospace font for:

- Equipment identifiers
- Telemetry measurements
- Timestamps
- Technical metrics
- Document references
- Event IDs
- Confidence values

Build a centralized design system covering:

- Color tokens
- Typography scales
- Spacing
- Grid systems
- Border radii
- Elevation
- Focus states
- Animation timing
- Responsive breakpoints
- Semantic status colors

Implement reusable primitives for buttons, inputs, tabs, tooltips, menus, popovers, dialogs, drawers, data tables, charts, skeleton loaders, notifications, status indicators and contextual inspection panels.

Use an intentional spacing system rather than arbitrary component-level margins.

Maintain high information density while keeping the interface readable.

## 7. Premium public-facing landing page

Build a completely redesigned public-facing landing page if the current application does not already have a premium product experience.

The landing page must not look like a generic startup template.

### Hero experience

Create an immersive interactive industrial intelligence visualization.

Potential concept:

An industrial centrifugal pump positioned within a technical engineering environment, surrounded by animated telemetry signals, document references, knowledge connections and operational intelligence.

The visual should communicate how TacitIQ connects physical equipment to digital knowledge.

Include:

- Distinctive TacitIQ branding.
- Strong product headline.
- Concise product proposition.
- Primary application CTA.
- Secondary product exploration CTA.
- Interactive engineering visualization.
- Technical annotations.
- Subtle cursor-responsive interactions.
- Animated data connections.

Use custom SVG, Canvas or Three.js where appropriate.

The visual should have meaningful depth and interaction, not merely decorative floating cubes.

### Scroll-driven storytelling

Create a cinematic but usable sequence explaining:

1. Industrial knowledge fragmentation.
2. Document ingestion and extraction.
3. Connected knowledge graph.
4. Asset intelligence.
5. Interactive digital twins.
6. AI-assisted operational decisions.
7. Workforce knowledge preservation.

Use scroll-triggered reveals, animated connections, progressive diagrams, interactive product demonstrations, equipment inspection sequences and layered visual compositions.

Consider sticky storytelling sections where appropriate.

Do not hijack native scrolling.

Do not invent customer logos, commercial deployments, testimonials or performance statistics.

Clearly identify illustrative product demonstrations.

## 8. Application shell reconstruction

Completely rebuild the authenticated application shell where necessary.

### Desktop navigation

Create a sophisticated collapsible sidebar with:

- TacitIQ brand identity and symbol.
- Logical module grouping.
- Consistent icons.
- Animated active-route indicator.
- Collapsed icon-only mode.
- Hover tooltips.
- Smooth expansion and collapse.
- User account controls.
- Appropriate workspace context.

Keep important navigation accessible without unnecessary nesting.

### Application header

Create a compact, professional header containing:

- Current workspace title.
- Breadcrumbs where useful.
- Global search.
- Command palette trigger.
- Actual API connection status.
- Notification or event access where supported.
- User avatar and account menu.

Distinguish API connectivity from AI, OCR and WebSocket availability.

### Command palette

Implement a functional keyboard-accessible command palette using Ctrl+K or Cmd+K.

Support:

- Module navigation.
- Searching known assets.
- Searching available documents where supported.
- Frequently used actions.
- Relevant application shortcuts.

Do not display non-functional placeholder actions.

### Responsive behavior

Desktop should use the available screen width effectively.

Tablet layouts should adapt to available space rather than compressing every desktop panel.

Mobile should use an accessible navigation drawer, stacked workspaces and appropriately sized controls.

Never recreate the original fixed-sidebar mobile issue.

## 9. Unified operational overview

Consider introducing an authenticated overview page called Overview or Command Center.

This should provide a meaningful entry point connecting the existing seven modules.

Include only data supported by existing backend capabilities:

- Asset health summary.
- Active incidents.
- Operational alerts.
- Recent documents.
- Equipment requiring attention.
- Recent events.
- Relevant AI assistant actions.
- Workforce risk information.
- System connectivity status.

Provide direct navigation into the underlying modules.

Design this as a carefully composed operational workspace, not a collection of generic cards.

If backend aggregate metrics do not exist, derive valid summaries from available records or display an honest unavailable state.

Do not invent operational values.

## 10. Operations Assistant — Complete reconstruction

Replace the current plain chat interface with a professional industrial intelligence workspace.

### Initial experience

Create a meaningful assistant welcome state with:

- Distinctive assistant identity.
- Context-aware suggested queries.
- Equipment-focused quick actions.
- Relevant document or investigation entry points.
- Available intelligence capabilities.

Avoid enormous empty white or dark space with a single generic prompt.

### Conversation workspace

Use an intentional desktop layout:

- Conversation workspace.
- Optional conversation history where supported.
- Collapsible contextual intelligence panel.
- Related assets and documents.
- Evidence and references.
- Fixed or sticky message composer.

### Message presentation

Support well-structured responses containing:

- Headings
- Explanations
- Findings
- Tables
- Recommendations
- Document references
- Confidence indicators
- Related equipment

Render content safely.

Add useful interactions:

- Expand and collapse evidence.
- Inspect genuine citations.
- Copy response.
- Retry failed requests where safe.
- Open referenced equipment.
- Navigate to associated documents.
- Expand technical explanations.

Implement subtle message entrance animations and meaningful processing indicators.

Do not pretend to stream responses if the backend does not support streaming.

Fix confidence percentage formatting using the actual response contract.

Never fabricate sources, citations or supporting evidence.

The Gemini API key is currently unavailable and deterministic offline fallback is active. Clearly communicate this mode.

Remove or clearly label illustrative event feeds.

## 11. Document Intelligence — Document studio

Replace the current generic upload form and library list with an interactive document intelligence studio.

### Desktop composition

Use a flexible three-region layout where screen size permits:

- Document library and filters.
- Main document inspection workspace.
- Metadata and connected intelligence panel.

### Upload experience

Implement:

- Drag-and-drop file area.
- File type validation.
- File selection and removal.
- Category selection.
- Upload progress when measurable.
- Processing lifecycle.
- Clear success and error states.

Visualize the actual document processing lifecycle where backend status supports it.

Do not animate fictional OCR or indexing progress.

### Document library

Support:

- Search.
- Sorting.
- Category filters.
- Processing status filters.
- List or compact table presentation.
- Selected document state.
- Useful metadata.

### Document inspection

Where supported, show:

- Actual document preview.
- Extracted text.
- Document metadata.
- Extracted entities.
- Related knowledge graph nodes.
- Processing information.
- Document references.

Use a structured fallback when preview content is not available.

Enable direct navigation from a document to associated knowledge graph information where actual relationships exist.

Preserve the existing upload-to-DONE functionality.

Native Tesseract is currently unavailable. Clearly distinguish mock OCR from genuine extraction.

## 12. Knowledge Graph — Advanced intelligence explorer

The current Knowledge Graph is one of the weakest visual areas and requires substantial reconstruction.

Do not simply enlarge the existing SVG or recolor the circles.

Inspect the existing graph data contracts and dependencies.

Use Cytoscape, a compatible graph library or a properly implemented custom visualization, selecting the approach that best supports actual graph data and required interactions.

### Graph canvas

Implement:

- Collision-aware graph layout.
- Non-overlapping readable labels.
- Zoom.
- Pan.
- Fit-to-view.
- Reset layout.
- Responsive canvas sizing.
- Mini-map where useful.
- Fullscreen mode where appropriate.
- Node type legend.
- Optional layout selection.

### Node design

Create visually distinct node types for entities supported by the backend, such as:

- Industrial assets
- Incidents
- Root causes
- Documents
- Safety protocols
- Maintenance procedures
- Workforce entities where present

Use meaningful icons and accessible visual distinctions.

Display full labels in contextual inspection panels when abbreviated canvas labels are necessary.

### Graph interactions

Clicking a node should:

- Highlight the selected node.
- Highlight connected relationships.
- Reduce unrelated visual noise.
- Open a contextual inspector.
- Display actual node metadata.
- Show supported related entities and actions.

Implement:

- Search and focus.
- Entity-type filtering.
- Relationship filtering.
- Expandable neighborhoods where supported.
- Keyboard-accessible entity inspection.
- Selection history where useful.

### Root cause analysis

Create an interactive RCA traversal experience.

When a valid trace is selected:

- Highlight each relationship in sequence.
- Animate traversal along actual edges.
- Present the ordered investigation path.
- Display associated root causes.
- Show supporting documents and evidence where available.

Replace hardcoded P-101 paths with genuine backend traversal results wherever possible.

If an existing path is only illustrative, clearly mark it as an example.

Never invent relationships or operational evidence.

The graph should become one of TacitIQ's signature visual experiences.

## 13. Asset Dashboard — Industrial monitoring center

Replace the current three generic asset cards and oversized charts with a professional industrial monitoring workspace.

### Asset overview

Display the actual available asset inventory rather than a hardcoded subset.

Provide:

- Asset identifiers.
- Equipment names.
- Health indicators.
- Operational state.
- Risk indicators.
- Search and filtering.
- Selected asset context.

### Asset details

For the selected asset, display available:

- Health index.
- Remaining useful life.
- Vibration.
- Bearing temperature.
- Rotational speed.
- Maintenance information.
- Risk factors.
- SHAP or explainability data.
- Recent telemetry.

### Charts

Reconstruct all telemetry charts using a consistent visual language.

Include where supported:

- Interactive tooltips.
- Crosshair inspection.
- Time range selection.
- Zoom.
- Series visibility controls.
- Meaningful axis units.
- Timestamp formatting.
- Threshold lines backed by valid values.
- Normal and warning regions where justified.
- Data freshness indicators.

Animate chart transitions subtly when switching assets.

Do not animate values in a way that misrepresents actual measurements.

Avoid oversized charts with little information.

Use compact trend summaries and a more detailed analysis workspace.

Enable contextual navigation between an asset, its digital twin, documents and graph relationships where supported.

## 14. Digital Twin 3D — Signature engineering experience

The current equipment model looks like an extremely primitive collection of basic geometries.

This must become a major visual and technical showcase.

### Equipment model

Inspect the existing Three.js model.

Reconstruct or significantly improve the centrifugal pump assembly using:

- Detailed pump housing.
- Motor assembly.
- Base plate.
- Couplings.
- Shaft.
- Bearings.
- Inlet and outlet pipes.
- Flanges.
- Fasteners.
- Appropriate equipment proportions.
- Metallic and painted industrial materials.

Use custom procedural geometry or properly licensed glTF/GLB assets where suitable.

If external models are used, document their origin and license.

If the model is an illustrative reconstruction rather than a manufacturer-verified model, label it accordingly.

Avoid a visually simplistic sphere-and-cylinder model.

### Scene composition

Create a professional engineering viewport with:

- Midnight technical environment.
- Subtle engineering grid.
- Balanced physically based lighting.
- Metallic material highlights.
- Controlled shadows.
- Camera orientation indicator.
- Equipment annotations.
- Selected-component highlighting.

The equipment should be immediately recognizable as industrial machinery.

Avoid excessive glowing effects.

### Camera interactions

Implement:

- OrbitControls.
- Smooth rotation.
- Pan.
- Zoom.
- Reset camera.
- Front view.
- Side view.
- Top view.
- Isometric view.
- Fullscreen inspection.

### Component inspection

Make suitable equipment components independently selectable.

Selecting a component should:

- Highlight the relevant geometry.
- Show the component name.
- Display technical information supported by the application.
- Open a contextual inspector.
- Update relevant parameter information.

Provide meaningful hover interactions.

### Interactive equipment modes

Where geometry permits, implement:

- Assembled view.
- Exploded view.
- Transparent housing view.
- Internal component inspection.
- Equipment isolation.
- Thermal or condition visualization.

Animate exploded-view transitions smoothly.

Do not claim accurate engineering simulation without supporting physical models.

### Simulation controls

Reconstruct existing controls into a professional engineering control panel.

Include:

- Rotational speed.
- Vibration.
- Other existing supported parameters.
- Play/pause.
- Reset.
- Live versus simulation mode indicators.

Make the visual model react meaningfully to simulation parameter changes.

Clearly distinguish simulated data from measured telemetry.

### Performance

Optimize Three.js carefully:

- Cap device pixel ratio.
- Optimize geometry.
- Reuse materials.
- Reduce unnecessary shadows.
- Pause inactive animation loops.
- Dispose resources correctly.
- Lazy-load the visualization.
- Provide low-quality rendering mode when useful.
- Provide WebGL-unavailable fallback.

Do not allow the headless WebGL performance issue to block unrelated tests.

## 15. Workforce Planning

Transform Workforce Planning into a professional industrial knowledge retention workspace.

Create meaningful visualizations for available:

- Retirement risk.
- Employee or role information.
- Knowledge retention.
- Skills and knowledge distribution.
- Training needs.
- Workforce risk concentration.

Improve the scheduling workflow with a proper modal or contextual scheduling panel.

Replace native browser alerts with accessible in-app interactions.

If scheduling remains local-only, identify it clearly.

Do not imply that local actions are persisted to the backend.

## 16. Live Event Console

Reconstruct the event console as a professional real-time operational monitoring interface.

Include:

- Actual connection status.
- Live event stream.
- Severity indicators.
- Event categories.
- Timestamp.
- Search.
- Filtering.
- Pause and resume display.
- Event inspection drawer.
- Reconnection feedback.
- Empty and disconnected states.

Use subtle entrance animations for incoming events.

Do not continuously animate the entire console.

Prevent excessive event accumulation and duplicate WebSocket subscriptions.

Preserve the verified STOMP communication.

Only display a connected state after connection confirmation.

## 17. Cross-module intelligence

The application must feel like a unified intelligence platform instead of seven independent pages.

Where supported by existing data relationships, enable navigation between:

- Assets and digital twins.
- Assets and related documents.
- Assets and incidents.
- Documents and knowledge graph entities.
- Graph entities and asset details.
- Assistant citations and documents.
- Live events and related assets.

Preserve relevant context when navigating.

For example, selecting Pump P-101 in the Asset Dashboard should allow the user to inspect its corresponding digital twin if that mapping exists.

Use real identifiers and supported relationships.

Do not introduce fictional links merely to demonstrate interactivity.

## 18. Authentication experience

Completely redesign the login page to match the new premium product identity.

Consider a split-screen composition with:

- Industrial product visualization.
- TacitIQ branding.
- Concise product positioning.
- Professional authentication form.
- Subtle technical motion.

Ensure:

- Existing email/password authentication remains functional.
- Password visibility control.
- Accessible validation.
- Clear authentication errors.
- Loading states.
- Session-expiration handling.
- Functional logout.

Google OAuth is currently blocked by the localhost origin configuration.

Handle this honestly without weakening authentication.

Never hardcode demo credentials into publicly delivered frontend code.

## 19. Advanced motion and micro-interactions

The application should feel dynamic, responsive and carefully crafted.

Introduce meaningful motion for:

- Route transitions.
- Sidebar transitions.
- Command palette.
- Dropdowns.
- Modal entrances.
- Contextual inspector panels.
- Tab transitions.
- Selected asset changes.
- Graph traversal.
- Graph node selection.
- Chart updates.
- Document processing states.
- 3D component inspection.
- Exploded-view transitions.
- Landing page storytelling.
- Notification entrances.
- Loading skeletons.

Use CSS transitions for simple effects.

Consider Motion or GSAP for more complex sequences if compatible with the current dependencies and justified by the experience.

Prefer one coherent animation approach rather than unnecessary overlapping libraries.

Use transform and opacity animations where appropriate.

Respect reduced-motion preferences.

Avoid decorative motion that distracts users from operational information.

## 20. Real functionality requirements

Every visible interactive control must have a meaningful purpose.

Do not create:

- Fake search bars.
- Non-functional dropdowns.
- Decorative buttons.
- Placeholder export controls.
- Fake notification counts.
- Invented live metrics.
- Artificial AI streaming.
- Fake operational alerts.
- Simulated API connection indicators presented as real.

If a capability cannot be supported by the current backend, either implement an honest local-only interaction, clearly identify its limitation or omit it.

Preserve all verified functionality.

## 21. Frontend architecture

Improve the existing architecture where necessary.

Separate:

- Application layouts.
- Shared UI primitives.
- Feature modules.
- Authentication.
- API clients.
- State management.
- Custom hooks.
- Visualization components.
- Types.
- Utilities.
- Design tokens.
- Animation utilities.

Avoid enormous components containing unrelated responsibilities.

Use strict TypeScript typing.

Do not use widespread `any` to bypass type errors.

Prefer reusable components without introducing excessive abstractions.

Review unused dependencies and remove them only after verification.

Keep backend contracts unchanged unless an exceptional issue requires a separately documented minimal correction.

## 22. Performance requirements

The previous frontend production bundle was approximately 1.3 MB before compression.

Improve initial load performance through:

- Route or module-level code splitting.
- Lazy-loading Three.js.
- Lazy-loading graph visualization.
- Deferred expensive components.
- Optimized image and model assets.
- Efficient chart rendering.
- Avoiding unnecessary re-renders.
- Appropriate memoization.
- Proper subscription cleanup.
- Proper animation cleanup.

Set measurable performance budgets after recording the current baseline.

Report before-and-after bundle sizes and actual performance measurements.

Do not fabricate Lighthouse scores.

Ensure the redesigned application remains usable on ordinary laptops and mobile devices.

## 23. Responsive and accessibility requirements

Verify every important screen at:

- 1920 × 1080
- 1440 × 900
- 1280 × 720
- 1024 × 768
- 768 × 1024
- 390 × 844
- 360px mobile width

Desktop should take advantage of multi-panel layouts.

Mobile should use drawers, stacked content, compact summaries and dedicated inspection views.

Avoid making desktop layouts merely smaller.

Ensure:

- No unintended horizontal overflow.
- No inaccessible navigation.
- No overlapping text.
- No clipped controls.
- No illegible chart labels.
- Visible keyboard focus.
- Accessible dialogs.
- Appropriate touch targets.
- Semantic HTML.
- Accessible contrast.
- Reduced-motion support.

Target WCAG 2.2 AA for critical workflows.

## 24. Implementation strategy

Execute the complete transformation in logical internal phases.

Phase A — Inspect and protect current repository state.

Phase B — Replace the design system, typography and application shell.

Phase C — Reconstruct landing and authentication experiences.

Phase D — Reconstruct Operations Assistant, Document Intelligence and Asset Dashboard.

Phase E — Reconstruct Knowledge Graph and Digital Twin 3D.

Phase F — Reconstruct Workforce Planning and Live Event Console.

Phase G — Introduce cross-module interactions and advanced motion.

Phase H — Optimize responsiveness, accessibility and performance.

Phase I — Conduct comprehensive functional and visual verification.

Maintain a working application throughout the process.

Unlike the earlier frontend foundation task, do not stop after changing the sidebar and design tokens.

Continue through every application module.

Use logical local Git checkpoint commits so each implementation phase remains recoverable.

## 25. Testing and verification

Inspect and preserve existing tests.

If frontend testing infrastructure is still missing, introduce a compatible testing setup.

Test:

- Authentication.
- Logout.
- Protected navigation.
- All seven existing modules.
- Theme behavior.
- Responsive navigation.
- Global search and command palette.
- Operations Assistant.
- Document upload and processing.
- Asset selection.
- Knowledge graph filtering and inspection.
- Digital twin controls.
- Workforce scheduling.
- Live WebSocket connection states.
- Error states.
- Loading states.

Execute the appropriate repository commands for lint, TypeScript checks, frontend tests and production build.

Use bounded Playwright browser verification where available.

Do not wait indefinitely for network idle on pages with continuous telemetry or WebSockets.

Capture actual browser screenshots of every redesigned page.

Inspect those screenshots visually.

If a page looks generic, unfinished, poorly aligned or visually inconsistent, revise it before declaring completion.

A successful build does not prove successful design.

## 26. Git and infrastructure safety

Preserve the current redesign branch.

Before changes:

- Inspect Git status.
- Review existing modifications.
- Review current branch history.
- Preserve meaningful uncommitted work.
- Establish a recoverable checkpoint.

Do not:

- Force-push.
- Reset meaningful existing work.
- Delete database volumes.
- Disrupt FoodFlow or SynTrace.
- Commit environment secrets.
- Rewrite backend architecture.
- Change authentication semantics.
- Push directly to main.

Keep the existing isolated infrastructure configuration.

Frontend: 3001.

Backend: 8090.

PostgreSQL: 5435.

Redis: 6380.

Neo4j: 7474 and 7687.

## 27. Documentation and final deliverables

Update the existing frontend redesign documentation.

Provide:

- Design system documentation.
- Implementation summary.
- Complete route inventory.
- Component architecture changes.
- API contract preservation report.
- Test results.
- Performance comparison.
- Known limitations.
- Final Git branch and commits.

Capture:

- Landing page screenshots.
- Login screenshots.
- Application overview screenshots if implemented.
- All seven module screenshots.
- Desktop and mobile screenshots.
- Important interaction states.
- Digital twin inspection and exploded-view screenshots where implemented.
- Knowledge graph traversal screenshots.

Keep baseline screenshots intact for comparison.

Where practical, create a local visual QA report displaying before-and-after screenshots and describing the relevant improvements.

Keep the application running at localhost:3001 with the existing backend integration.

## 28. Definition of done

The task is complete only when:

- The current washed-out visual identity is completely replaced.
- Every existing module has received a meaningful design reconstruction.
- The landing page has a distinctive interactive identity.
- The application shell feels like professional industrial software.
- The Digital Twin is visually recognizable and genuinely interactive.
- The Knowledge Graph supports meaningful exploration without the known label collisions.
- Asset monitoring has useful analytical interactions.
- Document Intelligence provides a structured inspection experience.
- The Operations Assistant supports evidence-focused interaction.
- Cross-module navigation is coherent.
- Mobile layouts are usable.
- All verified backend integrations remain functional.
- Animations are smooth and purposeful.
- No fabricated operational information is presented as real.
- Lint, tests and production builds pass.
- Actual browser screenshots demonstrate the implementation.
- Remaining limitations are explicitly documented.

## 29. Final execution instruction

Start by opening the existing application in the browser and inspecting every current page.

Review the six user-provided screenshots and compare them with the live implementation.

Identify the architecture, existing component structure and current design deficiencies.

Then immediately begin implementation.

Do not merely return another implementation plan, mood board, design explanation, mockup or list of recommendations.

Do not restrict implementation to changing CSS colors.

Reconstruct the actual working frontend.

Make appropriate architectural and creative decisions autonomously while preserving existing functionality.

Use custom illustrations, technical diagrams, interactive visualizations, high-quality 3D geometry and purposeful animations wherever they materially improve the experience.

Work through all implementation phases with functional checkpoints.

Evaluate each completed page critically from the perspective of a senior frontend engineer, professional product designer and industrial software user.

The final product must feel intentionally designed, technically impressive, cohesive, dynamic, interactive and worthy of being presented as a flagship engineering portfolio project.

Build TacitIQ as a product experience, not as a collection of dashboard components.

Begin the complete frontend reconstruction now.