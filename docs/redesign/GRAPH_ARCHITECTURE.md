# Graph architecture and guide

GraphService sends Cytoscape-shaped elements. Nodes have id, type and label. Edges have id, source, target and label. Document references and traversals can repeat. The service can silently return examples. These are API relationships with uncertain provenance. No edge proves a cause.

| Option | Layout, scale and interaction | Accessibility and shipping cost |
|---|---|---|
| Cytoscape.js with fCoSE | Direct data fit, compounds and force clusters. Directed layers need another layout. Position preservation requires constraints. | Installed but currently outside the bundle. Canvas needs a keyboard mirror and separate labels. |
| Sigma.js with Graphology | WebGL suits much larger networks. Separate graph conversion, clustering and directed layout. | Adds a second GPU renderer and dependencies. Requires DOM navigation alongside canvas. |
| React Flow with ELK | Custom React nodes and layered routing. Requires converting handles and mapping parallel edges. | Keyboard support, but DOM nodes plus layout engine and worker assets add weight. |
| Typed SVG with deterministic ordering | Reuses the existing viewBox, traversal and keyboard events. One immutable slot per entity, grouped by type with repeated neighbor-order sweeps to reduce crossings. | No new library bytes. DOM cost scales with visible nodes and edges. Revisit canvas and server pagination for large graphs. |

The baseline graph returned about twenty entities. Use the fourth option for this workload. Compute layout on graph changes, preserve the source records and their direction, and derive filters without mutating the source. React keys disambiguate repeated edge records independently of stored IDs. A missing endpoint cannot be drawn. No layout algorithm guarantees crossing-free rendering for arbitrary graphs.

## Operation

Network groups nodes by entity family. Toggle a family in the legend to collapse or expand it. Drag to pan, use fit for an overview and zoom to reveal details. Search by label or ID, use arrows then Enter. Focus centers the selected entity and limits the view to one or two hops. Root cause follows only explicit Incident → CAUSED_BY → FailureMode links. List offers sortable directional rows. Select an endpoint to continue. The inspector exposes the exact ID, adjacent relations and links to matching records. Trace relationships requests a directed asset traversal. The path player bounds enumeration to 100 paths and 30 steps.

The URL keeps the graph ID, mode, hop depth and active type filters. Document URLs retain category, processing state and sort order. Selection changes replace the current history entry. Navigation between modules uses browser history. A new trace requests the traversal endpoint and starts a fresh view.
