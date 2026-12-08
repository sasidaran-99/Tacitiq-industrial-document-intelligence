# Midnight Industrial

Use the [visual comparison](VISUAL_QA.html) alongside frontend/src/index.css and ui/system.css. The dark canvas separates the global rail, raised instruments and contextual panels. Blue identifies navigation and commands. Cyan marks technical context. Amber indicates uncertainty or attention. Green and red accompany written states. High contrast in the account dialog increases border and text contrast and persists under iq.theme.

Inter Variable is served locally. Equipment tags, values, times and labels use the system monospace stack. The shell uses a 4 px spacing unit, compact 6–9 px radii, restrained elevation, visible focus and short transitions. The 254 px rail collapses to 72 px. Below 960 px a native modal drawer replaces it. Three-region inspection reduces to two columns at 1240 px. Feature panels stack below 851 px.

Shared controls live in ui/controls.tsx and ui/parts.tsx. Use Button, IconButton, Dialog, ModuleBoundary, Loading, Panel, Metric, State, Bar and Select. Native disclosure, form and table semantics support local inspection. Drawers share dialog focus management. Shortcuts, button titles, status text and in-context errors accompany icons. The chart and graph remain feature-specific. There is no separate toast service or light theme.

Use entrance motion for changed information. CSS respects reduced motion. The twin suppresses continuous rotation and snaps separation under reduced motion. Controls remain usable. The public story follows ordinary scrolling. The pump model and mark are original repository assets. The JPEG preview is a browser rendering of the procedural assembly.
