# Precision Industrial · Phase 2

The shell uses a 226 px navigation rail, a compact icon mode and a mobile drawer. The top bar owns breadcrumbs, search, service inspection and account access. Page headings identify the current task. Body text uses Inter, with tabular digits for comparisons and monospace reserved for identifiers, payloads and compact readings. Cyan identifies current technical selections. Severity always has a text label.

Use the shared controls in `frontend/src/ui/precision.tsx` for equipment glyphs, filenames, processing badges, record links and segmented choices. Arrow keys, Home and End move between choices. Layout rules live in `ui/precision.css` alongside the existing shell and public styles. Keep long prose across the entire field grid. Display a compact filename and expose the full value in the reader.

Show asset health and estimated failure as labeled fractions. Keep remaining life in days and use a common probability scale for forecast horizons. The register can collapse independently of chart state. Graph search supports arrow navigation, Enter and Escape.

On desktop, document panes scroll independently and the conversation scrolls above its composer. The graph measures its canvas and opens at reading scale. Fit view exposes the entire network. The twin keeps the model prominent and puts controls in a separate inspector. On phones the library folds, chat context starts closed and the twin switches between component and simulation controls. Retain keyboard focus indicators, reduced motion and the high-contrast preference.

Review [actual screens](precision/VISUAL_QA.html) before changing breakpoints.

---

## Earlier Midnight release (historical)

# Midnight Industrial

Use the [visual comparison](VISUAL_QA.html) alongside frontend/src/index.css and ui/system.css. The dark canvas separates the global rail, raised instruments and contextual panels. Blue identifies navigation and commands. Cyan marks technical context. Amber indicates uncertainty or attention. Green and red accompany written states. High contrast in the account dialog increases border and text contrast and persists under iq.theme.

Inter Variable is served locally. Equipment tags, values, times and labels use the system monospace stack. The shell uses a 4 px spacing unit, compact 6–9 px radii, restrained elevation, visible focus and short transitions. The 254 px rail collapses to 72 px. Below 960 px a native modal drawer replaces it. Three-region inspection reduces to two columns at 1240 px. Feature panels stack below 851 px.

Shared controls live in ui/controls.tsx and ui/parts.tsx. Use Button, IconButton, Dialog, ModuleBoundary, Loading, Panel, Metric, State, Bar and Select. Native disclosure, form and table semantics support local inspection. Drawers share dialog focus management. Shortcuts, button titles, status text and in-context errors accompany icons. The chart and graph remain feature-specific. There is no separate toast service or light theme.

Use entrance motion for changed information. CSS respects reduced motion. The twin suppresses continuous rotation and snaps separation under reduced motion. Controls remain usable. The public story follows ordinary scrolling. The pump model and mark are original repository assets. The JPEG preview is a browser rendering of the procedural assembly.
