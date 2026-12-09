# Phase 2 contract notes

The frontend continues to use the existing HTTP and STOMP interfaces. No endpoint, database migration, authentication flow or protocol was added. The service menu separates a summary request from the event subscription. AI and OCR have no independent health probe here.

Record links carry encoded IDs or equipment tags. An unavailable explicit selection never silently opens the first asset, document or graph node. Document graph matches can depend on title equality. Assistant record mentions are navigation hints. Selected equipment is included in outgoing question text. Conversation state survives module navigation within the mounted workspace. Event payload inspection fetches related records on demand.

Processing refresh is bounded to 40 intervals of three seconds for a selected nonterminal record, with manual refresh available. Hidden intervals consume the budget without issuing a request. The calendar remains local to the current browser account. See the [current handover](FINAL_HANDOVER.md).

---

## Earlier Midnight release (historical)

# Integration and provenance

No route, DTO, database schema, authentication protocol or STOMP topic changed. Vite continues to proxy /api and /ws to the isolated backend. The API badge checks dashboard summary every minute. It says nothing about the model provider, native OCR or the broker.

| Consumer | Existing contract | Interpretation |
|---|---|---|
| Session | POST /api/auth/login, google, refresh and logout under the auth prefix | Existing JWT and refresh cookie behavior. Google remains unavailable on the configured localhost origin |
| Overview | GET /api/dashboard/summary, assets, incidents, documents, agents/retirement-risk under /api | Summary values and record lists can differ. Incident rows use closedAt |
| Assistant | POST /api/agents/chat with query and conversationId | Returns Markdown response and conversationId. No structured confidence, streaming or verified citation mapping. Links match returned text to records |
| Library | GET /api/documents every three seconds and POST /api/documents/upload | Multipart file and docType. Poll the persisted status. Preview uses extracted fields. Mock OCR, heuristic defaults and filename ambiguity remain possible |
| Fleet | GET /api/assets, /api/assets/{uuid}/telemetry, /api/agents/predict/{uuid}, /api/maintenance/asset/{uuid} | Registry health is a fraction. Generated samples and rule-based forecasts are explicitly identified. No supported live operating state or calibrated threshold |
| Graph | GET /api/graph/nodes and /api/graph/traverse?tagNumber= | Both may return examples without a flag. Traversal follows returned directed edges, bounded to 100 paths of 30 links. References remain inspectable. Document graph keys are titles |
| Twin | Local geometry and parameter controls | Generic centrifugal pump model. No manufacturer or sensor mapping is asserted |
| Workforce | GET /api/agents/retirement-risk | Composite ratio and expertise counts. Schedule is local to browser and account |
| Events | /ws/websocket and /topic/events | Connected follows STOMP confirmation. Receipt time is local. Missing severity stays unspecified |

## Exceptional backend correction

A short verification upload emitted DocumentProcessed while its stored row remained PENDING. DocumentService published inside the upload transaction. The asynchronous listener could finish before its independent lookup saw the new row, and the metadata writer silently ignored a missing row. Commit 57051af defers this listener until transaction commit and makes a missing metadata target an error. Other listeners retain their timing. This prevents the observed false success path without changing clients. It does not replay old uploads or provide a durable queue. A process crash still requires recovery support.
