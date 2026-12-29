# Plant explorer

[Previous landing page](../after/landing-1440.png) · [Desktop](plant1440.png) · [Phone](plant390.png) · [Tablet](plant768.png) · [1024](plant1024.png) · [1280](plant1280.png) · [1920](plant1920.png) · [Guide](graph-guide.png) · [Sign-in](gate.png)

The home page opens on an illustrated facility. Select a numbered area or use the previous and next buttons, then follow the link below the map.

| Area | Where it leads |
| --- | --- |
| Process towers | Compare graph views and follow a relationship |
| Tank farm | Compare telemetry, forecasts and supporting records |
| Workshop | Inspect the pump assembly, parts and internal views |
| Control room | Choose a question and take the unsent draft through sign-in |

The map and guide diagrams are original SVG illustrations. They display no live readings. Motion can be paused. On phones, the workshop loads the 3D scene on request. Component notes remain available when WebGL is unavailable.

## Workspace checks

- In Graph, select List and filter by Document. Edges with a document at either end remain visible. Center moves to the selected node and Fit view restores the graph bounds.
- Select a document or asset and search for an unrelated term. The previous record clears when there are no matches. Clearing the search restores the selection.
- Open a document from Graph, change filters, then ask about the file. Back should restore the same document URL. Canceling a linked upload closes the dialog and clears the upload route.
- Open a workspace link while signed out. Email sign-in should preserve the destination.

## Scope

The updates cover the public page, plant illustration, guide components, graph, document library, asset register and browser tests. No backend, schema or dependency changes. The [existing data and integration limitations](../LIMITATIONS.md) still apply.

## Verification

From `frontend`, `npm run lint`, `npm run build` and `npm run budget` passed. The entry bundle was 176,355 bytes and total JavaScript was 986,349 bytes before compression.

`npm test` ran with the local development account and Chromium using software WebGL. Twelve tests passed in 4.2 minutes. The live matrix covered eight workspace modules at widths from 360 to 1920 pixels and reported no page errors or horizontal overflow. Controlled fixtures covered failure handling, upload processing and event delivery. The opt-in upload that creates a persistent record and waits for a live broker event was skipped. Google sign-in is unavailable on this local origin.
