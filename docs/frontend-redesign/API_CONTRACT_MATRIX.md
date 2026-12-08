# Frontend contracts

All paths retain the existing Spring contracts. Vite proxies /api and /ws in development. REST callers use the configured API base. See the [Phase 0 inventory](PHASE_0_HANDOVER.md) for additional backend endpoints.

| Consumer | Contract | Interpretation |
|---|---|---|
| Session | POST /api/auth/login, /google, /refresh, /logout under the same auth prefix | Existing access token, user and refresh cookie handling |
| Shell | GET /api/dashboard/summary with bearer token | Checks totalAssets on mount and every minute, with an eight-second timeout. Failure means this request was unavailable |
| Assistant | POST /api/agents/chat and GET summary | Offline answers and illustrative citations remain possible |
| Assets | GET /api/assets/{id}, prediction and summary | Fixed selection and fallback values remain |
| Documents | GET /api/documents, POST /api/documents/upload | Existing three-second polling and multipart flow |
| Graph | GET /api/graph/nodes | Trace remains predefined |
| Twin | Local Three.js | Simulation only |
| Workforce | /api/agents/retirement-risk | Schedule stays in browser storage |
| Console | STOMP /ws/websocket, subscription /topic/events | Independent of REST. Legacy console can generate example events |

No server changes. Future work needs durable shared schedules, explicit evidence and simulation provenance, and reliable stream state. The existing global refresh interceptor and concurrent refresh behavior still warrant dedicated tests.
