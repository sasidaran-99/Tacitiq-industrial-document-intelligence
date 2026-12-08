# TacitIQ — Phase 0 Handover Document

> **Phase:** 0 — Repository Synchronization, Restoration, Runtime Verification & Frontend Architecture Audit  
> **Handover Target:** Astra 6 (Comprehensive Frontend Redesign)  
> **Verified On:** 2026-12-08  
> **Repository Location:** `C:\Users\Sasidaran\Desktop\Sasidaran\Projects\TacitIQ\EconomicTimes`  
> **Remote Repository:** `https://github.com/sasidaran-99/Tacitiq-industrial-document-intelligence.git`

---

## 1. Executive Summary

Phase 0 restored the broken local working tree, synchronized `main` with `origin/main`, brought up isolated local infrastructure (`pgvector`, `Redis`, `Neo4j`) without disturbing existing unrelated projects running on default ports, verified backend compilation/tests/packaging/REST APIs, verified frontend dependency installation/lint/build/dev server, executed end-to-end browser verification across all 7 UI modules, captured baseline screenshots, and completed a comprehensive frontend architecture audit.

**Readiness Status:** **READY FOR ASTRA 6** on isolated local branch `frontend/tacitiq-experience-redesign` (with Google OAuth on `http://localhost:3001` and live Gemini LLM calls documented as external-credential blockers running safely via local JWT + offline AI fallback).

---

## 2. Repository Synchronization Report

### Initial Audit Findings (Before Restoration)
- **Local `main` commit:** `d711d65` (*Prepare application for production deployment*), **1 commit behind** `origin/main` (`cf13ff9` — *Update README.md*).
- **Unstaged deletions:** **79 tracked files** under `backend/src/` were deleted locally (73 Java source files under `backend/src/main/java/com/tacitiq/...`, 5 Flyway migrations `V1`–`V5`, and 1 test file `TacitIqApplicationTests.java`).
- **Root-cause determination:** Cross-checking the historical OneDrive directory (`C:\Users\Sasidaran\OneDrive\Desktop\Sasidaran\Projects\TacitIQ\EconomicTimes`) confirmed all 79 files existed there with `2026-10-08` timestamps and **0 diffs against `HEAD` (`d711d65`)**, confirming accidental loss during an incomplete move/OneDrive operation on `2026-10-08`.
- **Modified `README.md`:** Contained a single-line accidental typo (`admin@tacitiq.com` → `tacitiq.cadmin@om`).
- **Stashes / staged changes / untracked conflicts:** `git stash list` empty, `git diff --cached` empty, 0 untracked tracked-file conflicts.

### Synchronization Actions Taken (With User Approval)
1. Backed up the local `README.md` diff to `C:\Users\Sasidaran\.gemini\antigravity\brain\c7b53145-8686-4cc6-8ab0-41f5757aed34\scratch\local_readme_diff_backup.patch`.
2. Restored all 79 deleted backend files and `README.md` from `HEAD` (`git restore --source=HEAD -- backend README.md`, normalized LF via `git -c core.autocrlf=false restore --source=HEAD -- backend`).
3. Fast-forwarded `main` to `origin/main` (`git pull --ff-only origin main`), advancing `main` to `cf13ff9` with a clean working tree.
4. Created and switched to isolated branch `frontend/tacitiq-experience-redesign` from `cf13ff9`.

---

## 3. Current Git Branch and Baseline Commit

| Item | Verified Value |
|------|----------------|
| **Current Branch** | `frontend/tacitiq-experience-redesign` |
| **Baseline Commit SHA (and `main` / `origin/main`)** | `cf13ff9910b626d9da39a9b2e327d3c1ec6fcbc1` (`cf13ff9` — *Update README.md*) |
| **Previous Local `main` Commit** | `d711d65a3e2fecd40257af992993bfab07fb7a24` (*Prepare application for production deployment*) |
| **Sync Status (`main` vs `origin/main`)** | Up to date (`0` ahead, `0` behind) |
| **Tracked File Changes on Redesign Branch** | 3 minimal dev-readiness fixes (`+30/-22` lines; see Section 17) |
| **Untracked Phase 0 Deliverables** | `docs/frontend-redesign/PHASE_0_HANDOVER.md`, `docs/frontend-redesign/screenshots/*.png`, gitignored `frontend/.env.local` |

---

## 4. Technology Stack and Versions (Verified)

### Host Toolchain
- **OS:** Windows 11 (`amd64`)
- **Java:** Oracle JDK `21.0.12` LTS (Maven compiles with release `17` per `backend/pom.xml`)
- **Maven:** Apache Maven `3.9.14` (no `mvnw` wrapper present in repo)
- **Node.js / npm:** Node `v22.18.0` / `npm.cmd` `10.9.3` (note: PowerShell execution policy blocks `npm.ps1`; invoke `npm.cmd`)
- **Docker:** Docker `29.5.3` / Docker Compose `v5.1.4`

### Backend Dependencies (`backend/pom.xml`)
- **Spring Boot:** `3.3.0` (Web, Security, Data JPA, Data Neo4j, Data Redis, Validation, Cache, WebSocket, Actuator)
- **Spring AI:** `1.0.0-M1` (`spring-ai-vertex-ai-gemini-spring-boot-starter`, `spring-ai-pgvector-store-spring-boot-starter` with `PgVectorStoreAutoConfiguration` excluded in `application.yml`)
- **Database & Migrations:** PostgreSQL JDBC + `pgvector/pgvector:pg16` (`16.14`), Flyway (`flyway-core`, `flyway-database-postgresql`), Neo4j `5.12.0` (`neo4j:5.12-community`), Redis `7.4.9` (`redis:7-alpine`), H2 (test scope)
- **Document Parsing:** Apache Tika `2.9.2`, Apache PDFBox `3.0.2`, Apache POI `5.2.5` (plus built-in mock OCR fallback; native `tesseract` binary is not installed on host)
- **Security & Auth:** JJWT `0.12.5`, Nimbus JOSE JWT `9.37.3` (Google JWKS verification)
- **Utilities:** MapStruct `1.5.5.Final`, Lombok `1.18.32`, ShedLock `5.13.0`

### Frontend Dependencies (`frontend/package.json`)
- **React / React DOM:** `^18.3.1`
- **Vite / `@vitejs/plugin-react`:** `^5.3.1` (installed `5.4.21`) / `^4.3.1`
- **TypeScript:** `^5.4.5`
- **Styling:** Tailwind CSS `^3.4.4`, PostCSS `^8.4.38`, Autoprefixer `^10.4.19`
- **UI & Visualization:** `lucide-react` `^0.395.0`, `recharts` `^2.12.7`, `three` `^0.165.0` (`@types/three` `^0.165.0`), `react-markdown` `^10.1.0`, `remark-gfm` `^4.0.1`
- **Auth & Realtime:** `@react-oauth/google` `^0.12.1`, `@stomp/stompjs` `^7.3.0`
- **Installed but Unused in `src/`:** `zustand` `^4.5.2`, `cytoscape` `^3.29.2` (`@types/cytoscape` `^3.21.1`, `@types/lodash` `^4.17.5`)
- **Linting:** ESLint `^8.57.0` + `@typescript-eslint/*` `^7.13.0`

---

## 5. Project Architecture

```text
Browser (http://localhost:3001)
  │  React 18 + Vite + Tailwind + Three.js + Recharts + STOMP (@stomp/stompjs)
  ├── /api/*  ──(Vite dev proxy)──► Spring Boot REST API (http://127.0.0.1:8090)
  └── /ws/*   ──(Vite WS proxy)───► Spring STOMP Broker (/ws/websocket, /topic/events)
                                        │
        ┌───────────────────────────────┼───────────────────────────────┐
        ▼                               ▼                               ▼
PostgreSQL 16 + pgvector         Neo4j 5.12 Community              Redis 7
  (tacitiq-dev-postgres:5435)      (tacitiq-neo4j:7687)        (tacitiq-dev-redis:6380)
  - Flyway V1..V5 schema/seed      - Asset/Incident/FM/         - Spring Cache
  - Users, Assets, Docs,             Procedure RCA Graph
    Incidents, Rules, Chunks
```

### Key Notes on Services & Fallbacks
- **Host Port Isolation:** Default ports `3000`, `5432`, `6379`, and `8080` are occupied by unrelated active projects on this workstation (`Food_Distributed_System`, `TraceBack`, `syntrace-api`, `syntrace-postgres`, `foodflow-redis`, native `postgresql-x64-18`). TacitIQ was intentionally isolated on `:3001` (already permitted in `application.yml` default `CORS_ALLOWED_ORIGINS`), `:8090`, `:5435`, and `:6380`, leaving existing containers/volumes untouched.
- **AI & OCR Mode:** Root `.env` has an empty `GEMINI_API_KEY` (`tacitiq.ai.mock-fallback: true`), so `KnowledgeAgent` / `PromptBuilder` / `EmbeddingService` execute deterministic database-grounded offline logic rather than live Vertex AI Gemini calls. Document ingestion uses PDFBox/POI/Tika for text/PDF/Office docs and `DocumentParserService.performMockOcr()` for images/scanned docs.
- **Background Schedulers:** `AnomalyMonitoringScheduler` (every 30s) and `ComplianceScanScheduler` (every 60s) query JPA assets and broadcast simulated events to STOMP `/topic/events`.

---

## 6. Development Startup Commands

### Infrastructure (Isolated Local Docker Containers)
```powershell
docker start tacitiq-neo4j
docker start tacitiq-dev-postgres   # pgvector/pgvector:pg16 mapped 5435:5432
docker start tacitiq-dev-redis      # redis:7-alpine mapped 6380:6379
```

### Backend (`dev` Profile on Port `8090`)
```powershell
# Load .env into process env without exposing secrets, then run with isolated endpoints:
if (Test-Path .env) {
  Get-Content .env | ForEach-Object {
    if ($_ -match '^\s*([^#=]+?)\s*=\s*(.*)\s*$') {
      [Environment]::SetEnvironmentVariable($Matches[1], $Matches[2], "Process")
    }
  }
}
$env:SPRING_PROFILES_ACTIVE = "dev"
$env:PORT = "8090"
$env:SPRING_DATASOURCE_URL = "jdbc:postgresql://127.0.0.1:5435/tacitiq"
$env:SPRING_DATASOURCE_USERNAME = "postgres"
$env:SPRING_DATASOURCE_PASSWORD = Read-Host "Local service password" -MaskInput
$env:SPRING_DATA_REDIS_HOST = "127.0.0.1"
$env:SPRING_DATA_REDIS_PORT = "6380"
$env:SPRING_NEO4J_URI = "bolt://127.0.0.1:7687"
$env:SPRING_NEO4J_AUTHENTICATION_USERNAME = "neo4j"
$env:SPRING_NEO4J_AUTHENTICATION_PASSWORD = Read-Host "Local service password" -MaskInput
cd backend
java -jar target/backend-0.0.1-SNAPSHOT.jar
```

### Frontend (`frontend/.env.local` configures `VITE_PORT=3001`, `VITE_DEV_PROXY_TARGET=http://127.0.0.1:8090`, and `VITE_GOOGLE_CLIENT_ID`)
```powershell
cd frontend
npm.cmd run dev -- --port 3001 --strictPort
```

---

## 7. Running Services and Ports

| Service | Container / Process | Host Binding / URL | Status |
|---------|---------------------|--------------------|--------|
| **Frontend Dev Server** | Node/Vite (`task-234`, PID `26080`) | `http://localhost:3001/` | **RUNNING** |
| **Backend Spring Boot API** | Java 21 (`task-180`, PID `6596`) | `http://127.0.0.1:8090` (`/actuator/health` -> `UP`) | **RUNNING** |
| **PostgreSQL + pgvector** | `tacitiq-dev-postgres` (`pgvector/pgvector:pg16`) | `127.0.0.1:5435` (isolated volume `tacitiq_dev_postgres_data`) | **RUNNING** |
| **Redis Cache** | `tacitiq-dev-redis` (`redis:7-alpine`) | `127.0.0.1:6380` (isolated volume `tacitiq_dev_redis_data`) | **RUNNING** |
| **Neo4j Knowledge Graph** | `tacitiq-neo4j` (`neo4j:5.12-community`) | `127.0.0.1:7474` (HTTP), `127.0.0.1:7687` (Bolt) | **RUNNING (healthy)** |

*(Legacy stopped containers `tacitiq-postgres`, `tacitiq-redis`, `tacitiq-backend`, `tacitiq-frontend` and volumes `economictimes_*` were preserved untouched.)*

---

## 8. Backend Build and Test Results

| Command | Result | Details |
|---------|--------|---------|
| `mvn clean compile` | **PASS** | 73 main Java files compiled cleanly (Java release 17 target on JDK 21) |
| `mvn test` | **PASS** | `TacitIqApplicationTests`: `Tests run: 1, Failures: 0, Errors: 0, Skipped: 0` (H2 `test` profile + live Neo4j `7687`) |
| `mvn package -DskipTests` | **PASS** | Repackaged `backend/target/backend-0.0.1-SNAPSHOT.jar` |
| **Flyway Migrations** | **PASS** | Validated & applied `V1__init_schema.sql` through `V5__update_seeded_user_names.sql` on PostgreSQL 16.14 |
| **Actuator Health** | **PASS** | `GET /actuator/health` returned `UP` for `db`, `neo4j` (`5.12.0`), `redis` (`7.4.9`), `diskSpace`, `ping` |
| **REST API Bounded Smoke Tests (20 checks)** | **PASS** | `HTTP 200` on `/api/auth/login`, `/refresh`, `/me`, `/logout`, `/dashboard/summary`, `/assets`, `/assets/{id}/telemetry`, `/graph/nodes`, `/graph/traverse`, `/agents/chat`, `/agents/predict/{id}`, `/agents/retirement-risk`, `/agents/recommendations/{id}`, `/documents`, `/documents/upload`, `/incidents`, `/compliance/rules`, `/compliance/gaps`, `/maintenance`, `/knowledge`, `/search`; `HTTP 403` on unauthenticated `/api/assets`; CORS `OPTIONS` allows `http://localhost:3001` |

---

## 9. Frontend Build and Test Results

| Command | Result | Details |
|---------|--------|---------|
| `npm.cmd ci` | **PASS** | Installed 396 packages from `frontend/package-lock.json` |
| `npm.cmd run lint` (pre-fix baseline) | **FAIL** | Exit 1: 3 errors in `ChatInterface.tsx` (lines 214–215 regex escapes/surrogate character class), 1 hook warning in `DocumentIntelligence.tsx` (line 60) |
| `npm.cmd run lint` (post-minimal-fix) | **PASS** | Exit 0 (0 errors, 0 warnings with `--max-warnings 0`) |
| `npm.cmd run build` (`tsc && vite build`) | **PASS** | Exit 0; `2568` modules transformed; chunk size warning on `dist/assets/index-JLFwqRJD.js` (**1,298.47 kB** / `353.19 kB` gzip) |
| `npm run test` | **NOT IMPLEMENTED** | No `test` script or frontend unit test suite exists in `frontend/package.json` |

---

## 10. End-to-End Functional Verification Matrix

Verification combined a host webview browser session (`01`–`05b`, `06`) and a bounded Playwright script (`06b`, `07`–`11`, STOMP WebSocket, upload, mobile, logout).

| Module / Feature | Status | Verified Runtime Behavior & Evidence |
|------------------|--------|--------------------------------------|
| **Landing / Login Page** | **PASS** | Split layout renders cleanly at `1440x900`; email/password validation & submission work (`admin@tacitiq.com` / `password` -> `200 OK`) |
| **Local JWT Auth & Session Refresh** | **PASS** | Login stores `tacitiq_token` + `tacitiq_user`; `GET /api/dashboard/summary` returns `0.88`; unauthenticated startup triggers two expected `401` calls on `POST /api/auth/refresh` in `StrictMode` |
| **Google OAuth** | **BLOCKED** | Widget mounts, but `accounts.google.com/gsi/button` returns `403` with `[GSI_LOGGER]: The given origin is not allowed for the given client ID.` on `http://localhost:3001` (requires Google Cloud Console Authorized JS Origin update + live user sign-in) |
| **Operations Assistant (`chat`)** | **PARTIAL** | Real `POST /api/agents/chat` (`200 OK`) returns rich DB/document-grounded diagnostic markdown (`85% health`, `WO-849204`, `p101_inspection_test.txt`); **UI bugs:** user chat bubble renders dark text on teal gradient; right sidebar shows `0.88%` (raw score + `%`) and hardcoded mock alerts/agents/graph-node counts/citations |
| **Digital Twin 3D (`twin`)** | **PARTIAL** | Three.js WebGL `<canvas>` (`864x836`) renders & updates bearing color/health dynamically when sliders change (`61%` -> `1%`, `Critical failure shutdown threshold`); **limitations:** client-only math disconnected from backend assets/telemetry, no `OrbitControls` zoom/pan, hardcoded `Pump P-101` only, stalls SwiftShader software WebGL with `2048x2048` shadow map |
| **Asset Dashboard (`dashboard`)** | **PARTIAL** | Recharts telemetry charts (`P-101`, `K-201`, `E-205`), RUL, 30-day failure probability, SHAP values, and Doc Intelligence summary load live from `/api/assets/{id}/telemetry`, `/api/agents/predict/{id}`, and `/api/dashboard/summary`; **limitations:** asset list is hardcoded to 3 of 5 DB assets (`V-301`, `M-101` omitted), SHAP values exceed `100%` (`+123%`) |
| **Knowledge Graph (`graph`)** | **PARTIAL** | Loads Neo4j + Postgres doc nodes (`15` nodes, `12` edges, `200 OK`), node hover card works, `Trace P-101 Bearing RCA` highlights 3 edges blue; **bugs:** `(idx * 60) % 300` modulo layout stacks multiple nodes directly on top of each other; `K-201` trace button highlights `INC-01`/`FM-01`/`PR-01` instead of `K-201`'s path; `/api/graph/traverse` never called |
| **Document Intelligence (`documents`)** | **PASS** | `GET /api/documents`, real file upload (`sample_p101_sop.txt` -> `POST /api/documents/upload` `200 OK`), async processing (`DONE`), metadata extraction, confidence indicators, parsing console, and `"View Document Relationships"` graph navigation all verified end-to-end |
| **Workforce Planning (`heatmap`)** | **PARTIAL** | `GET /api/agents/retirement-risk` loads retiring expert (`engineer@tacitiq.com`, `CRITICAL RISK`, `4` months, `67%`); scheduler modal appends session in local React state only (lost on refresh/tab change; not persisted to backend) |
| **Live Event Console (`events`)** | **PASS** | Connects via Vite WS proxy to `ws://localhost:3001/ws/websocket`, completes STOMP `CONNECTED` handshake, `Pause Logging` / `Resume Logging` toggles cleanly (note: toggling recreates WS client due to `[isPaused]` effect dependency, and a client-side `setInterval` also generates random mock events) |
| **Header Controls & Profile Menu** | **PARTIAL** | Profile dropdown displays `Platform Administrator`, `admin@tacitiq.com`, `ADMIN`; Notifications bell, Settings, and Help trigger blocking native `window.alert()` dialogs |
| **Logout Flow** | **PASS** | `POST /api/auth/logout` returns `200`, clears `tacitiq_token` / `tacitiq_user` / `tacitiq_active_tab`, returns cleanly to Sign In view |
| **Responsive Mobile Layout (`390x844`)** | **FAIL** | Fixed `w-64` (`256px`) `<aside>` never collapses on mobile, leaving `<main>` squeezed to **`134px`**, breaking header alignment and crushing charts/cards |
| **User Registration / Settings / Incidents / Compliance / Maintenance / Search UIs** | **NOT IMPLEMENTED** | Backend endpoints exist for Incidents, Compliance, Maintenance, Knowledge, Search, `/auth/me`, but no dedicated frontend views/routes exist |

---

## 11. Complete Frontend Route Inventory

**Routing Architecture:** There is **no URL router** (`react-router-dom` is not installed). `frontend/src/App.tsx` gates rendering on `localStorage.getItem('tacitiq_token')` and switches views via React state `activeTab` persisted in `localStorage.getItem('tacitiq_active_tab')`. `vercel.json` and `nginx.conf` include SPA rewrites to `/index.html`, though subpaths are ignored by `App.tsx`.

| Logical Route / Tab ID | Header Title | Auth Required | Component |
|------------------------|--------------|---------------|-----------|
| *(Unauthenticated `/`)* | `Sign in` | No | Inline JSX inside `frontend/src/App.tsx` (lines 327–606) |
| `chat` *(default)* | `Operations Assistant` | Yes (JWT) | `frontend/src/components/ChatInterface.tsx` |
| `twin` | `3D Digital Twin Simulation` | Yes (JWT) | `frontend/src/components/DigitalTwin3D.tsx` |
| `dashboard` | `Asset Telemetry & Analytics` | Yes (JWT) | `frontend/src/components/AssetDashboard.tsx` |
| `graph` | `Knowledge Graph RCA Traversal` | Yes (JWT) | `frontend/src/components/GraphVisualizer.tsx` |
| `documents` | `Document Intelligence & Extraction` | Yes (JWT) | `frontend/src/components/DocumentIntelligence.tsx` |
| `heatmap` | `Workforce Planning & Capture` | Yes (JWT) | `frontend/src/components/KnowledgeLossHeatmap.tsx` |
| `events` | `Live Event Feed Console` | Yes (JWT) | `frontend/src/components/LiveEventFeed.tsx` |

---

## 12. Major Frontend Components & File Locations

| File | Lines | Responsibility |
|------|-------|----------------|
| [main.tsx](file:///c:/Users/Sasidaran/Desktop/Sasidaran/Projects/TacitIQ/EconomicTimes/frontend/src/main.tsx) | 15 | React 18 `StrictMode` root + `GoogleOAuthProvider` |
| [App.tsx](file:///c:/Users/Sasidaran/Desktop/Sasidaran/Projects/TacitIQ/EconomicTimes/frontend/src/App.tsx) | 824 | Monolithic shell: JWT expiry check, global `window.fetch` 401/403 interceptor, Login split page, fixed `w-64` sidebar, header, profile dropdown, tab switcher |
| [config.ts](file:///c:/Users/Sasidaran/Desktop/Sasidaran/Projects/TacitIQ/EconomicTimes/frontend/src/api/config.ts) | 15 | `getApiUrl(path)` resolving `VITE_API_BASE_URL` or relative paths |
| [ChatInterface.tsx](file:///c:/Users/Sasidaran/Desktop/Sasidaran/Projects/TacitIQ/EconomicTimes/frontend/src/components/ChatInterface.tsx) | 553 | AI Copilot chat (`react-markdown` + `remark-gfm`), custom markdown blockquotes/badges/action links, mock voice button, hardcoded right context rail |
| [DigitalTwin3D.tsx](file:///c:/Users/Sasidaran/Desktop/Sasidaran/Projects/TacitIQ/EconomicTimes/frontend/src/components/DigitalTwin3D.tsx) | 373 | Raw Three.js scene (pump geometry, rotating shaft, bearing color health indicator, parameter sliders) |
| [AssetDashboard.tsx](file:///c:/Users/Sasidaran/Desktop/Sasidaran/Projects/TacitIQ/EconomicTimes/frontend/src/components/AssetDashboard.tsx) | 336 | Asset cards, Recharts `AreaChart`s (vibration & temperature), RUL/failure probability, SHAP bars, document summary |
| [GraphVisualizer.tsx](file:///c:/Users/Sasidaran/Desktop/Sasidaran/Projects/TacitIQ/EconomicTimes/frontend/src/components/GraphVisualizer.tsx) | 343 | Custom SVG node-link graph, hover attribute card, hardcoded RCA path simulator |
| [DocumentIntelligence.tsx](file:///c:/Users/Sasidaran/Desktop/Sasidaran/Projects/TacitIQ/EconomicTimes/frontend/src/components/DocumentIntelligence.tsx) | 584 | Multipart upload form, 3s polling document library, structured metadata cards, confidence bars, formatted text report console |
| [KnowledgeLossHeatmap.tsx](file:///c:/Users/Sasidaran/Desktop/Sasidaran/Projects/TacitIQ/EconomicTimes/frontend/src/components/KnowledgeLossHeatmap.tsx) | 353 | Retiring engineer risk cards + in-memory Interview Scheduler modal |
| [LiveEventFeed.tsx](file:///c:/Users/Sasidaran/Desktop/Sasidaran/Projects/TacitIQ/EconomicTimes/frontend/src/components/LiveEventFeed.tsx) | 163 | Dark terminal log viewer + `@stomp/stompjs` WebSocket client + client-side mock event fallback interval |
| [index.css](file:///c:/Users/Sasidaran/Desktop/Sasidaran/Projects/TacitIQ/EconomicTimes/frontend/src/index.css) | 69 | Tailwind directives, radial mesh body bg, `.glass-panel`, `.chat-workspace-bg`, custom scrollbars |
| [tailwind.config.js](file:///c:/Users/Sasidaran/Desktop/Sasidaran/Projects/TacitIQ/EconomicTimes/frontend/tailwind.config.js) | 38 | `brandBg`, `brandText`, `brandEmerald`, `brandAzure`, `brandMint`, `brandSky`, legacy `dark*` tokens, `glass`/`premium`/`hover-glow` shadows, `Inter` font |

---

## 13. API Integration Mapping

### Endpoints Currently Consumed by Frontend
| Endpoint | Method | Consumer | Notes / Contract |
|----------|--------|----------|------------------|
| `/api/auth/login` | `POST` | `App.tsx` | Body `{email, password}` -> `{accessToken, user}`; sets `HttpOnly` `refresh_token` cookie |
| `/api/auth/google` | `POST` | `App.tsx` | Body `{idToken}` -> `{accessToken, user}` |
| `/api/auth/refresh` | `POST` | `App.tsx` | Uses `refresh_token` cookie -> `{accessToken, user}` |
| `/api/auth/logout` | `POST` | `App.tsx` | Clears cookie -> `{message}` |
| `/api/dashboard/summary` | `GET` | `App.tsx`, `ChatInterface.tsx`, `AssetDashboard.tsx` | Returns `totalAssets`, `averageHealthScore` (`"0.88"`), `activeIncidentsCount`, `complianceAuditStatus`, `expertSubmissionsCount`, `criticalAssetsCount`, doc metrics |
| `/api/agents/chat` | `POST` | `ChatInterface.tsx` | Body `{query, conversationId}` -> `{response, conversationId}`; supports `[Label](action:tab)` links in markdown |
| `/api/agents/predict/{assetId}` | `GET` | `AssetDashboard.tsx` | Returns `remainingUsefulLifeDays`, `failureProbability7Days/14Days/30Days`, `shapExplainer`, `recommendedActionWindow` |
| `/api/agents/retirement-risk` | `GET` | `KnowledgeLossHeatmap.tsx` | Returns array of `{engineerId, email, monthsToRetirement, yearsExperience, expertiseAreas, compositeRiskScore, priorityRating}` |
| `/api/assets/{id}/telemetry?points=12` | `GET` | `AssetDashboard.tsx` | Returns array of `{timestamp, temperature, vibration, pressure, flow, rpm}` |
| `/api/graph/nodes` | `GET` | `GraphVisualizer.tsx` | Returns `{elements: [{data: {id, label, type}} | {data: {source, target, label}}]}` |
| `/api/documents` | `GET` | `DocumentIntelligence.tsx` | Returns array of `DocumentDto` (polled every 3s) |
| `/api/documents/upload` | `POST` | `DocumentIntelligence.tsx` | `multipart/form-data` (`file`, `docType`) -> `DocumentDto` (`PENDING` then async `DONE`) |
| `/ws/websocket` (STOMP `/topic/events`) | `WS` | `LiveEventFeed.tsx` | Relative `window.location.host` URL; receives `{eventType, payload}` |

### Available Backend Endpoints NOT Yet Consumed by Frontend
- `GET /api/auth/me`
- `GET /api/assets`, `GET /api/assets/{id}`, `GET /api/assets/tag/{tagNumber}`, `POST /api/assets`
- `GET /api/graph/traverse?tagNumber=...`
- `GET /api/agents/recommendations/{assetId}`, `POST /api/agents/rca/{incidentId}`, `POST /api/agents/voice-capture`
- `GET /api/documents/{id}`
- `GET /api/incidents`, `GET /api/incidents/{id}`, `GET /api/incidents/asset/{assetId}`, `POST /api/incidents`
- `GET /api/compliance/rules`, `POST /api/compliance/rules`, `GET /api/compliance/gaps`
- `GET /api/maintenance`, `GET /api/maintenance/{id}`, `GET /api/maintenance/asset/{assetId}`, `POST /api/maintenance`
- `GET /api/knowledge`, `GET /api/knowledge/{id}`, `GET /api/knowledge/engineer/{engineerId}`, `POST /api/knowledge`
- `POST /api/search` (pgvector hybrid chunk search)

---

## 14. Current UI/UX Weaknesses & Redesign Opportunities

1. **Broken Mobile Responsiveness:** Fixed `w-64` sidebar (`App.tsx:629`) stays permanently open on small screens, crushing `<main>` to `134px` at `390x844` and clipping the header avatar.
2. **Knowledge Graph Collisions & Fake RCA Path:** `GraphVisualizer.tsx` computes `y = 150 + (idx * 60) % 300`, causing nodes with >5 items to stack directly atop each other (`FM-01` & `Bearing wear`, `PR-01` & `LOTO-2026-04`), ignores installed `cytoscape`, and hardcodes `"INC-01" -> "FM-01" -> "PR-01"` for all assets.
3. **Chat Contrast, Fake Stats & Duplicate Markdown Formatting:** User message bubbles apply dark slate text (`text-slate-600`) onto the teal/azure gradient; right sidebar displays `0.88%` (missing `×100`), hardcoded fake alerts (`Compressor C-07`), fake `48K` graph nodes, and hardcoded citations (`chunk-9482`) on every message.
4. **Login Page Visual Issues:** Gradient-on-gradient logo icon disappears into a teal square (`App.tsx:416`), background SVG node labels collide behind the hero headline/checklist, and the Sign In button `aria-label` collides with Password input queries.
5. **No URL Routing or Code Splitting:** Monolithic `App.tsx` handles auth, layout, fetch interception, and tab state; no deep links, no lazy routes, single `1.3 MB` JS bundle.
6. **Silent Mock Fallbacks & Disconnected Controls:** `AssetDashboard`, `DigitalTwin3D`, `ChatInterface`, `KnowledgeLossHeatmap`, and `LiveEventFeed` mix real backend data with silent client-side mock generators, non-persisted scheduler state, and native `window.alert()` dialogs.
7. **Invalid Tailwind Utility Classes & Missing Animation Plugin:** Classes like `animate-in`, `h-4.5`, `w-4.5`, `slate-850`, `slate-650`, `slate-250`, `violet-650`, `indigo-650`, `emerald-250`, `animate-spin-slow` are undefined in Tailwind config and silently ignored.
8. **Duplicate Dev Requests & WebSocket Reconnect Bug:** `StrictMode` + missing `AbortController` doubles mount requests; `LiveEventFeed.tsx` puts `[isPaused]` in the STOMP setup dependency array, tearing down/recreating the socket whenever Pause is toggled.
9. **3D Digital Twin Ergonomics:** Tight camera framing, continuous auto-spin with no `OrbitControls`, hardcoded single asset `P-101`, and heavy `2048x2048` shadow map.

---

## 15. Screenshots and Screenshot Locations

**Primary Screenshot Directory:** `docs/frontend-redesign/screenshots/`  
*(Mirrored in artifact scratch dir: `C:\Users\Sasidaran\.gemini\antigravity\brain\c7b53145-8686-4cc6-8ab0-41f5757aed34\scratch\screenshots\`)*

| Screenshot File | View / State Captured |
|-----------------|-----------------------|
| [01_login.png](file:///c:/Users/Sasidaran/Desktop/Sasidaran/Projects/TacitIQ/EconomicTimes/docs/frontend-redesign/screenshots/01_login.png) | Split-screen Login page (`1440x900`) |
| [02_operations_assistant.png](file:///c:/Users/Sasidaran/Desktop/Sasidaran/Projects/TacitIQ/EconomicTimes/docs/frontend-redesign/screenshots/02_operations_assistant.png) | Operations Assistant initial workspace + query chips |
| [03_operations_assistant_response.png](file:///c:/Users/Sasidaran/Desktop/Sasidaran/Projects/TacitIQ/EconomicTimes/docs/frontend-redesign/screenshots/03_operations_assistant_response.png) | Operations Assistant live backend response for `Pump P-101` |
| [04a_digital_twin_3d_initial.png](file:///c:/Users/Sasidaran/Desktop/Sasidaran/Projects/TacitIQ/EconomicTimes/docs/frontend-redesign/screenshots/04a_digital_twin_3d_initial.png) | 3D Digital Twin initial baseline state (`61%` health) |
| [04b_digital_twin_3d_critical.png](file:///c:/Users/Sasidaran/Desktop/Sasidaran/Projects/TacitIQ/EconomicTimes/docs/frontend-redesign/screenshots/04b_digital_twin_3d_critical.png) | 3D Digital Twin critical threshold (`1%` health, red bearing) |
| [05a_asset_dashboard_p101.png](file:///c:/Users/Sasidaran/Desktop/Sasidaran/Projects/TacitIQ/EconomicTimes/docs/frontend-redesign/screenshots/05a_asset_dashboard_p101.png) | Asset Dashboard (`P-101` selected) |
| [05b_asset_dashboard_k201.png](file:///c:/Users/Sasidaran/Desktop/Sasidaran/Projects/TacitIQ/EconomicTimes/docs/frontend-redesign/screenshots/05b_asset_dashboard_k201.png) | Asset Dashboard (`K-201` selected, `URGENT` action window) |
| [06_knowledge_graph.png](file:///c:/Users/Sasidaran/Desktop/Sasidaran/Projects/TacitIQ/EconomicTimes/docs/frontend-redesign/screenshots/06_knowledge_graph.png) | Knowledge Graph initial view |
| [06b_knowledge_graph_traced.png](file:///c:/Users/Sasidaran/Desktop/Sasidaran/Projects/TacitIQ/EconomicTimes/docs/frontend-redesign/screenshots/06b_knowledge_graph_traced.png) | Knowledge Graph after `Trace P-101 Bearing RCA` + node hover card |
| [07_document_intelligence.png](file:///c:/Users/Sasidaran/Desktop/Sasidaran/Projects/TacitIQ/EconomicTimes/docs/frontend-redesign/screenshots/07_document_intelligence.png) | Document Intelligence after uploading `sample_p101_sop.txt` (`DONE`) |
| [08_workforce_planning.png](file:///c:/Users/Sasidaran/Desktop/Sasidaran/Projects/TacitIQ/EconomicTimes/docs/frontend-redesign/screenshots/08_workforce_planning.png) | Workforce Planning with newly registered capture session |
| [09_live_event_console.png](file:///c:/Users/Sasidaran/Desktop/Sasidaran/Projects/TacitIQ/EconomicTimes/docs/frontend-redesign/screenshots/09_live_event_console.png) | Live Event Feed Console (STOMP `/topic/events`) |
| [10_profile_menu.png](file:///c:/Users/Sasidaran/Desktop/Sasidaran/Projects/TacitIQ/EconomicTimes/docs/frontend-redesign/screenshots/10_profile_menu.png) | Header Profile dropdown (`Platform Administrator`, `ADMIN`) |
| [11_mobile_layout.png](file:///c:/Users/Sasidaran/Desktop/Sasidaran/Projects/TacitIQ/EconomicTimes/docs/frontend-redesign/screenshots/11_mobile_layout.png) | Mobile viewport (`390x844`) illustrating fixed-sidebar overflow |

---

## 16. Known Issues and Unresolved Blockers

1. **Google OAuth on Port `3001` (`BLOCKED`):** Configured Google OAuth Client ID in `.env` rejects `http://localhost:3001` (`403` / `[GSI_LOGGER]: The given origin is not allowed`). Either register `http://localhost:3001` in Google Cloud Console or run on an authorized origin (`:3000` / `:5173`) once port conflicts are free.
2. **Live Gemini LLM (`BLOCKED` — Offline Fallback Active):** `GEMINI_API_KEY` is blank in `.env`; AI Copilot runs deterministically via `PromptBuilder.renderOfflineResponse()` and `EmbeddingService` mock vectors.
3. **Native Tesseract OCR (`NOT INSTALLED`):** Host has no `tesseract` binary; image/scanned PDF OCR uses `DocumentParserService.performMockOcr()`, while native PDF/DOCX/XLSX/TXT parsing uses PDFBox/POI/Tika.
4. **Workstation Default Port Conflicts:** Ports `3000`, `5432`, `6379`, and `8080` are occupied by other projects (`Food_Distributed_System`, `syntrace-*`, `foodflow-redis`, local PostgreSQL 18).
5. **No Frontend Automated Test Suite:** `frontend/package.json` lacks Vitest / React Testing Library / Playwright tests.

---

## 17. Files Modified During Phase 0

Only 3 tracked files were minimally modified on branch `frontend/tacitiq-experience-redesign` (`+30/-22` lines):

1. [vite.config.ts](file:///c:/Users/Sasidaran/Desktop/Sasidaran/Projects/TacitIQ/EconomicTimes/frontend/vite.config.ts): Added `loadEnv` + env support (`VITE_PORT`, `VITE_DEV_PROXY_TARGET`) defaulting to `3000` and `http://localhost:8080`, allowing isolated `:3001 -> :8090` REST & WebSocket proxying without changing default behavior.
2. [ChatInterface.tsx](file:///c:/Users/Sasidaran/Desktop/Sasidaran/Projects/TacitIQ/EconomicTimes/frontend/src/components/ChatInterface.tsx): Fixed 3 ESLint errors (`no-useless-escape`, `no-misleading-character-class`) in `h4` heading stripping regexes (lines 214–215).
3. [DocumentIntelligence.tsx](file:///c:/Users/Sasidaran/Desktop/Sasidaran/Projects/TacitIQ/EconomicTimes/frontend/src/components/DocumentIntelligence.tsx): Wrapped `fetchDocs` in `useCallback` with functional `setSelectedDoc` updater to resolve `react-hooks/exhaustive-deps` warning (lines 38–60).

*(Plus gitignored `frontend/.env.local` for local port/proxy/`VITE_GOOGLE_CLIENT_ID`, and Phase 0 documentation/screenshots under `docs/frontend-redesign/`.)*

---

## 18. Recommended Frontend Redesign Priorities for Astra 6

1. **P0 — Navigation, Routing & Layout Shell:** Replace conditional `activeTab` rendering in `App.tsx` with proper routing (`react-router-dom`), responsive collapsible mobile drawer/topbar navigation, and code-split lazy routes (`React.lazy`) to cut the `1.3 MB` bundle.
2. **P0 — Design System & Accessibility Baseline:** Establish cohesive design tokens, typography scale, dark/light industrial surface hierarchy, accessible contrast (fix user chat bubble contrast, remove invalid Tailwind classes, replace `window.alert()` with toast/modal components, add `aria-label`s).
3. **P0 — Central API Client & State Layer:** Replace `window.fetch` monkey-patching and scattered `fetch()` calls with a clean typed API client (handling token refresh queuing + `AbortController` cleanup) and wire `zustand` cleanly (or remove unused dependencies).
4. **P1 — Knowledge Graph Reconstruction:** Replace overlapping `(idx * 60) % 300` SVG layout with `cytoscape` (already installed) or a proper force/DAG layout with zoom/pan, dynamic `/api/graph/traverse` integration, and clean node detail drawers.
5. **P1 — Live Telemetry, Digital Twin & AI Copilot Parity:** Connect `AssetDashboard` to `GET /api/assets` (all 5 assets including `V-301`, `M-101`), fix `0.88%` vs `88%` formatting, remove hardcoded fake alerts/citations in `ChatInterface`, add `OrbitControls` + asset selector to `DigitalTwin3D`, and decouple `LiveEventFeed` STOMP connection from `isPaused`.
6. **P2 — Surface Unused Backend Capabilities:** Expose dedicated UI workflows for Incidents (`/api/incidents`), Compliance Rules & Gaps (`/api/compliance/*`), Maintenance History (`/api/maintenance`), Expert Knowledge persistence (`/api/knowledge`), Semantic Search (`/api/search`), and Asset Recommendations (`/api/agents/recommendations/{id}`).

---

## 19. Instructions for Astra 6 to Resume Development

1. **Confirm active branch & workspace:** Ensure working directory is `C:\Users\Sasidaran\Desktop\Sasidaran\Projects\TacitIQ\EconomicTimes` on branch `frontend/tacitiq-experience-redesign` (do **not** merge to `main` prematurely).
2. **Verify running local services before UI work:**
   - Frontend dev server: `http://localhost:3001/` (already running via `frontend/.env.local` proxying to `:8090`)
   - Backend API: `http://127.0.0.1:8090` (`/actuator/health` -> `UP`)
   - Infrastructure containers: `tacitiq-dev-postgres` (`:5435`), `tacitiq-dev-redis` (`:6380`), `tacitiq-neo4j` (`:7474` / `:7687`)
3. **Dev Sign-In Account:** `admin@tacitiq.com` / password per `README.md` & `V2__seed_data.sql` (or other seeded role accounts: `manager@tacitiq.com`, `engineer@tacitiq.com`, `reliability@tacitiq.com`, `hse@tacitiq.com`).
4. **Preserve Backend Contracts:** Do not alter backend REST contracts (`AuthController`, `AgentController`, `AssetController`, `DashboardController`, `DocumentController`, `GraphController`, STOMP `/ws` `/topic/events`) unless coordinated.
5. **Quality Gate Commands (`frontend/`):** Run `npm.cmd run lint` and `npm.cmd run build` after changes, and verify every redesigned view in a browser at both desktop (`1440x900`) and mobile (`390x844`) viewports.
