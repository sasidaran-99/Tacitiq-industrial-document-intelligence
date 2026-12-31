# TacitIQ — Comprehensive Technical Audit & Project Report for Mechathon

**Competition Track:** Robotics & Automation
**Audit Date:** December 28, 2026
**Repository Base:** `TacitIQ/EconomicTimes` (`main` @ `1c3fd86`)
**Prepared By:** Senior Software Architect, Industrial Automation Specialist, AI Systems Engineer & Technical Auditor

---

## 1. Executive Summary

**TacitIQ** is an Enterprise Industrial Operations & Knowledge Intelligence Platform built on a **Java 17 / Spring Boot 3.3.0** backend, a **React 18 / TypeScript / Three.js** frontend, and a polyglot persistence layer combining **PostgreSQL 16 (`pgvector`)**, **Neo4j 5.12**, and **Redis 7**. Its core mission is to unify fragmented plant operational intelligence—equipment health records, time-series telemetry, maintenance work orders, safety compliance rules, Standard Operating Procedures (SOPs), causal failure knowledge graphs, workforce retirement risk, and interactive 3D equipment visualization—into a single auditable investigation workspace.

From a **Robotics & Automation** track perspective, a rigorous code and runtime audit confirms that **TacitIQ is a software-layer industrial automation, intelligent diagnostics, and human–machine decision-support platform — not a physical robotics controller or hardware-in-the-loop SCADA/PLC system**. Currently, equipment telemetry, predictive maintenance RUL/failure probabilities, background anomaly triggers, and scanned-image OCR are **simulated or heuristic-driven** in software, while authentication, RBAC, PostgreSQL relational persistence, Flyway schema migrations, Neo4j causal graph traversal, Apache PDFBox/POI/Tika text extraction, STOMP WebSocket event broadcasting, and the procedural Three.js 3D centrifugal pump twin are **genuinely implemented and verified live**.

During live verification on December 28, 2026:
- All backing services (**PostgreSQL 16 + pgvector**, **Neo4j 5.12.0**, **Redis 7.4.9**), the **Spring Boot backend** (port `8090`), and the **React/Vite frontend** (port `3001`) started cleanly and reported `UP` across all health checks.
- **18/18 REST API endpoints** responded `200 OK` within `20–144 ms` (local loopback, deterministic offline AI mode because `GEMINI_API_KEY` is unset).
- **1/1 backend Maven test** (`TacitIqApplicationTests`), **ESLint** (`0` warnings), **TypeScript** (`tsc --noEmit`), **Vite JS bundle budget**, and **11/12 Playwright E2E tests** (1 opt-in upload test skipped by design; 0 page errors; 0 horizontal overflows across 8 viewports from `360×800` to `1920×1080`) passed.
- **13 high-resolution (`1920×1080`) live verification screenshots** were captured under `docs/verification/mechathon/`.

---

## 2. Complete Project Overview

### 2.1 Project Name and Purpose
- **Project Name:** **TacitIQ** (*Unified Asset & Operations Brain*)
- **Purpose:** Preserve critical industrial "tacit" engineering knowledge, link unstructured SOPs and inspection reports to physical plant assets and causal failure graphs, surface real-time operational anomalies, provide heuristic failure risk diagnostics, and offer an interactive 3D mechanical assembly twin for maintenance and reliability teams.

### 2.2 Core Problem Statement & Motivation
Industrial plants—especially continuous-process facilities such as refineries, chemical plants, and heavy manufacturing lines—suffer from severe **operational knowledge fragmentation**:
1. **Siloed Data:** Equipment asset registries, CMMS work orders, incident logs, safety regulations (OSHA/API), and sensor trends live in disconnected tools.
2. **Tribal Knowledge Loss:** Senior maintenance engineers with 25–35+ years of rotating-equipment diagnostic intuition retire, taking undocumented troubleshooting heuristics with them.
3. **Opaque Diagnostics:** Conventional monitoring dashboards display raw numbers (e.g., vibration `mm/s` or temperature `°C`) without linking the symptom to historical incidents, causal failure trees (5-Why analysis), Lockout/Tagout (LOTO) safety requirements, or exact physical subcomponents.

### 2.3 Target Users & Industries
- **Target Personas (reflected in seeded RBAC roles):**
  - `ADMIN` — Platform Administrator
  - `PLANT_MANAGER` — Operations / Plant Manager
  - `MAINTENANCE_ENGINEER` — Field & Rotating Equipment Maintenance Engineer
  - `RELIABILITY_ENGINEER` — RCA / FMEA / Predictive Reliability Analyst
  - `HSE_OFFICER` — Health, Safety & Environment Coordinator
- **Target Industries:** Oil & gas refining (seeded assets map to *Crude Distillation Unit (CDU)* and *Hydrocracker Unit (HCU)*), petrochemicals, power generation, water/wastewater treatment, pulp & paper, and discrete manufacturing with critical rotating machinery.

### 2.4 Proposed Solution (Non-Technical & Technical Explanations)
- **Non-Technical Explanation:**
  Think of TacitIQ as an **engineering command center and digital memory for a factory**. Instead of forcing a technician to hunt through binders, spreadsheets, and SCADA screens when a pump starts vibrating, TacitIQ brings everything into one place: a live health scoreboard, an interactive 3D pump you can take apart on screen to inspect bearings or impellers, a relationship map showing *why* past failures happened and *which* safety procedure prevents them, an AI assistant that answers plant questions with citations, and a workforce tracker that flags when veteran specialists are close to retiring so their know-how can be captured before they leave.
- **Technical Explanation:**
  TacitIQ implements a modular **Spring Boot 3.3.0** REST + STOMP WebSocket backend backed by three specialized datastores: **PostgreSQL 16 (with `pgvector`)** for transactional operational entities and vector schema storage, **Neo4j 5.12** (via Spring Data Neo4j) for multi-hop `Asset -> Incident -> FailureMode -> Procedure` causal graph traversal, and **Redis 7** for caching and ShedLock distributed scheduling readiness. On the client, a lazy-loaded **React 18 + TypeScript** workspace provides custom SVG telemetry scopes, custom hierarchical SVG causal graphs, a procedural **Three.js** WebGL 3D pump assembly (`buildPump()`), and a context-retaining AI chat interface backed by **Spring AI Vertex AI Gemini** with a deterministic intent-routed offline fallback (`QueryRouter` → `ContextBuilder` → `PromptBuilder`).

### 2.5 Real-World Industrial Applications & Existing System Limitations Addressed
| Conventional System Limitation | How TacitIQ Addresses It (Current Implementation) | Real-World Industrial Application |
| :--- | :--- | :--- |
| Static P&IDs and paper/PDF SOP binders disconnected from assets | Parses `.pdf`, `.docx`, `.xlsx`, `.txt` files asynchronously (`EventListenerService` + `DocumentParserService`), extracts asset tags/failure modes/SOPs/LOTO codes, and links them to assets and graph nodes | Rapid SOP & LOTO lookup during turnaround maintenance or emergency pump trips |
| Telemetry charts lack causal context or safety guardrails | Joins telemetry curves with active incidents, work orders, Neo4j 5-Why paths, and OSHA 1910.147 / API 570 rules in `ContextBuilder` & `AssetDashboard` | Triaging bearing vibration surges on Class A centrifugal pumps (`P-101`) |
| Flat 2D monitoring UIs hide mechanical component context | Renders an 8-part interactive 3D centrifugal pump (`Motor`, `Coupling`, `Bearings`, `Shaft`, `Impeller`, `Volute`, `Pipework`, `Base`) with exploded assembly, ghost housing, isolation, and bearing thermal tint | Technician onboarding, remote mechanical walkthroughs, and visual fault localization |
| Undetected loss of senior specialist expertise | `KnowledgeLossAgent` computes departure proximity and composite risk scores for engineers retiring within 36 months; UI provides skills matrix & local interview scheduling | Proactive reliability knowledge transfer before senior rotating-equipment engineers retire |

### 2.6 Unique Selling Points (Verified)
1. **Tri-Modal Investigation Loop:** Seamless deep-linking across **Fleet Overview → Telemetry/Forecast → 3D Digital Twin → Causal Knowledge Graph → Document Intelligence → AI Assistant**, preserving equipment selection (`Session` context) across views.
2. **Honest Provenance & Zero-Cloud Offline Resilience:** Every AI query runs deterministically on local relational + graph data even without an external LLM API key (`tacitiq.ai.mock-fallback=true`), and the UI explicitly marks simulated telemetry, heuristic forecasts, and potential sample graph edges.
3. **Polyglot Domain Modeling:** Combines ACID relational records (PostgreSQL), vector column readiness (`pgvector` HNSW index), graph path traversal (Neo4j), and real-time event streaming (STOMP/WebSocket) in one cohesive codebase.

---

## 3. Robotics & Automation Track Relevance

### 3.1 Strict Capability Boundary Classification
To maintain strict technical integrity for Mechathon judges, TacitIQ's automation capabilities are categorized explicitly below:

| Capability Area | Classification | Verified Reality in Codebase |
| :--- | :--- | :--- |
| **Physical Robotics / Actuator Control** | **Not Implemented** | No ROS/ROS2 nodes, robot kinematics, motion planners, PLC write-backs, or actuator command loops exist. |
| **Physical IoT / PLC / SCADA Hardware Integration** | **Not Implemented** | No OPC-UA client, Modbus/TCP driver, MQTT broker consumer, or physical DAQ hardware polling is wired. (Strings like `"OPC-UA dynamic telemetry simulator"` in `PromptBuilder` refer to the software simulator.) |
| **Industrial Equipment Monitoring** | **Simulated Telemetry + Real Asset Registry** | Asset metadata (`P-101`, `K-201`, `E-205`, `V-301`, `M-101`) is persisted in PostgreSQL; telemetry (`temperature`, `vibration`, `pressure`, `flow`, `rpm`) is synthetically generated per request by `AssetService.getTelemetryData()` based on asset type and health score. |
| **Industrial Operations Automation (Software)** | **Implemented** | `@Scheduled` background monitors (`AnomalyMonitoringScheduler` every 30s, `ComplianceScanScheduler` every 60s), `@Async` `@TransactionalEventListener` document ingestion pipeline (`EventListenerService`), and automatic STOMP WebSocket broadcasting (`/topic/events`). |
| **Intelligent Machinery Diagnostics & Fault Detection** | **Rule-Based / Heuristic (Implemented in Software)** | `AnomalyMonitoringScheduler` detects simulated vibration thresholds; `ContextBuilder` flags `vibration > 2.5 mm/s` or `temperature > 60.0 °C`; `QueryRouter` routes natural-language fault queries to multi-source diagnostic assembly. |
| **Predictive Maintenance** | **Heuristic Analytical Formula (Implemented, Not Trained ML)** | `FailurePredictionAgent` computes 7/14/30-day failure probabilities, Remaining Useful Life (RUL days), and pseudo-SHAP driver contributions using deterministic linear formulas over installation age and latest simulated vibration/temperature. |
| **Digital Twin Technology** | **Client-Side Interactive 3D Simulation (Implemented)** | `DigitalTwin3D.tsx`, `Scene.tsx`, and `pumpModel.ts` render an interactive Three.js procedural centrifugal pump with real-time RPM rotation, vibration oscillation, bearing thermal emissive glow, exploded view, ghosted volute, and part isolation—driven by local UI sliders rather than live PLC tags. |
| **Human–Machine Interaction (HMI)** | **Implemented** | High-contrast and Midnight Industrial dark themes, Ctrl+K global entity command palette, interactive 3D orbit/raycast selection, keyboard-accessible graph traversal, and natural-language AI Operations Assistant. *(Note: `/api/agents/voice-capture` is a mocked Whisper stub returning static/echoed text.)* |
| **AI-Assisted Operational Decisions** | **Implemented (Hybrid LLM + Deterministic Engine)** | `KnowledgeAgent`, `RcaAgent`, `ComplianceAgent`, and `RecommendationAgent` combine Spring AI Vertex AI Gemini integration with deterministic rule-based context builders and structured action/spare-part recommendations. |
| **Automated Workflows & Knowledge Retrieval** | **Implemented (Partial Vector RAG)** | Automated MIME detection, text extraction (`PDFBox`, `POI`, `Tika`), regex/keyword metadata extraction, dynamic Neo4j+Document graph merging (`GraphService`), and `/api/search` pgvector query endpoint (though chunks are not persisted on upload—see Section 8.4). |

### 3.2 Strongest Legitimate Positioning in Robotics & Automation
TacitIQ should **not** be pitched as a physical robot or PLC controller. Its **strongest, 100% defensible positioning** within **Robotics & Automation (Industry 4.0 / Smart Manufacturing)** is:

> **An Autonomous Industrial Knowledge & Supervisory Diagnostic Brain (Level 3/4 ISA-95 Software Automation Layer) that bridges automated machinery telemetry, 3D digital twin inspection, causal fault-graph reasoning, and human-in-the-loop maintenance execution.**

In modern automated factories and robotic/rotating workcells, sensors and PLCs already generate alarms—the automation bottleneck is **cognitive triage and closed-loop maintenance orchestration**: correlating an anomaly to its 5-Why root cause, verifying OSHA LOTO safety constraints, identifying spare parts, and guiding technicians on a 3D twin. TacitIQ automates that exact diagnostic-to-decision workflow in software and exposes clean REST/WebSocket boundaries ready to subscribe to real OPC-UA/MQTT edge streams.

---

## 4. Complete Functional Module Inventory

Every module observed in `backend/src/main/java/com/tacitiq/` and `frontend/src/` is documented below.

### 4.1 Operations Assistant (AI Investigation Chat)
- **Purpose:** Natural-language industrial Q&A, fault diagnosis, asset inventory lookup, compliance auditing, and SOP summarization grounded in plant databases.
- **Inputs & Outputs:** Input: `{ query, conversationId }` JSON (`POST /api/agents/chat`). Output: `{ response (Markdown with action links & citations), conversationId }`.
- **Internal Processing Workflow:** `AgentController.chat()` loads session map from `ConversationContextStore` → `KnowledgeAgent.answerQuery()` invokes `QueryRouter.route()` (tokenization, `INDUSTRIAL_VOCAB` check, asset tag detection + pronoun resolution via `lastAssetTag`, Jaccard-like keyword overlap across 15 `QueryIntent` values) → `ContextBuilder.buildContext()` queries PostgreSQL, `AssetService`, and `GraphService` → `ChatService` calls Gemini `ChatModel` if `!mockFallback && chatModel != null`, otherwise `PromptBuilder.renderOfflineResponse()` formats structured Markdown.
- **Technologies:** Spring AI (`ChatModel`), `ConcurrentHashMap`, Java Regex, React 18, `react-markdown` + `remark-gfm`.
- **Implementation Status:** **Genuinely Implemented** (live deterministic pipeline verified; external Gemini path implemented in `ChatService` but inactive locally with empty `GEMINI_API_KEY` and `mock-fallback: true`).
- **Automation Relevance:** Automates Tier-1 reliability engineering triage and contextualizes alarms with maintenance history and LOTO rules.
- **Interactions:** Reads from `AssetService`, `IncidentService`, `MaintenanceRecordRepository`, `ComplianceRuleRepository`, `DocumentRepository`, `UserRepository`, `GraphService`. Frontend shares selected equipment via `Session` context.
- **Files & Endpoints:**
  - Backend: [AgentController.java](../backend/src/main/java/com/tacitiq/modules/ai/controller/AgentController.java), [KnowledgeAgent.java](../backend/src/main/java/com/tacitiq/modules/ai/agent/KnowledgeAgent.java), [QueryRouter.java](../backend/src/main/java/com/tacitiq/modules/ai/service/QueryRouter.java), [ContextBuilder.java](../backend/src/main/java/com/tacitiq/modules/ai/service/ContextBuilder.java), [PromptBuilder.java](../backend/src/main/java/com/tacitiq/modules/ai/service/PromptBuilder.java), [ChatService.java](../backend/src/main/java/com/tacitiq/modules/ai/service/ChatService.java), [ConversationContextStore.java](../backend/src/main/java/com/tacitiq/modules/ai/service/ConversationContextStore.java)
  - Frontend: [ChatInterface.tsx](../frontend/src/components/ChatInterface.tsx)
  - Endpoint: `POST /api/agents/chat` *(plus `POST /api/agents/voice-capture` — mocked Whisper stub)*

### 4.2 Asset Dashboard & Industrial Telemetry
- **Purpose:** Equipment registry browser, multi-channel time-series telemetry inspection (`temperature`, `vibration`, `pressure`, `flow`, `rpm`), failure horizon forecasting, and linked incident/maintenance/document records.
- **Inputs & Outputs:** Inputs: `assetId`, `points` (default 20, frontend requests 72). Outputs: `AssetDto` list/detail, `TelemetryDataDto[]`, `FailurePredictionAgent` risk JSON, `MaintenanceRecordDto[]`.
- **Internal Processing Workflow:** `AssetService` fetches seeded/saved `Asset` entities from PostgreSQL (`assets` table) and synthesizes `points` samples at 5-minute intervals using equipment-type baselines (`P-`, `K-`, `E-`), a `1.4x` anomaly multiplier when `healthScore < 0.8`, and uniform random jitter. Frontend `Signal.tsx` renders an interactive SVG oscilloscope with pointer scrub and Start/End zoom sliders.
- **Technologies:** Spring Data JPA, PostgreSQL, React, custom SVG sparklines/gauges/signal scope (`Signal.tsx`) *(note: `recharts` is in `package.json` but telemetry view uses custom `Signal.tsx` SVG)*.
- **Implementation Status:** **Asset Registry & UI Implemented; Telemetry Generation & Forecasting Heuristic/Simulated**.
- **Automation Relevance:** Core condition-monitoring interface linking physical asset identity (`tagNumber`, `criticality`, `oemModel`) to operational trends and forecast drivers.
- **Interactions:** Deep-links to `DigitalTwin3D`, `GraphVisualizer`, `DocumentIntelligence`, and `ChatInterface`.
- **Files & Endpoints:** [AssetController.java](../backend/src/main/java/com/tacitiq/modules/asset/controller/AssetController.java), [AssetService.java](../backend/src/main/java/com/tacitiq/modules/asset/service/AssetService.java), [AssetDashboard.tsx](../frontend/src/components/AssetDashboard.tsx), [Signal.tsx](../frontend/src/components/Signal.tsx) (`GET /api/assets`, `GET /api/assets/{id}`, `GET /api/assets/tag/{tagNumber}`, `GET /api/assets/{id}/telemetry`, `POST /api/assets`).

### 4.3 3D Digital Twin Visualization
- **Purpose:** Interactive 3D mechanical inspection of a centrifugal pump assembly with kinematic rotation, vibration oscillation, bearing thermal highlighting, and exploded sub-assembly views.
- **Inputs & Outputs:** Inputs: URL hash tag (e.g., `#twin/P-101`), user OrbitControls gestures, raycast clicks, local simulation sliders (`Speed` 0–3600 rpm, `Vibration` 0–6 mm/s, `Bearing temperature` 20–100 °C), and view toggles (`Explode assembly`, `Transparent housing`, `Isolate part`, `Bearing heat`, `Low power`). Output: WebGL rendered 3D scene + component metadata inspector.
- **Internal Processing Workflow:** `pumpModel.ts` procedurally constructs 8 named `THREE.Group` sub-assemblies (`Motor`, `Coupling`, `Bearings`, `Shaft`, `Impeller`, `Volute`, `Pipework`, `Base`) using shared `BufferGeometry` and `MeshStandardMaterial` instances (including `RoundedBoxGeometry`, `CylinderGeometry`, `TorusGeometry`, and `CatmullRomCurve3` `TubeGeometry` for impeller vanes and spiral volute). `Scene.tsx` sets up `RoomEnvironment` PMREM lighting, `PCFSoftShadowMap`, `OrbitControls`, `Raycaster` picking, smooth damping for exploded offsets (`T.MathUtils.damp`), shaft/coupling/impeller rotation (`angle += dt * rpm * 0.002`), vertical sinusoidal vibration (`Math.sin(angle * 9) * vibration * 0.004`), and bearing emissive thermal coloring (`> 80 °C` red `0xcf3011`, else amber `0x854111`).
- **Technologies:** `three` `0.165.0` (WebGLRenderer, OrbitControls, RoomEnvironment, RoundedBoxGeometry), React.
- **Implementation Status:** **Genuinely Implemented (Client-Side Simulation)** — geometry is procedural and local sliders do not stream from backend PLC/IoT tags; asset metadata is pulled from `GET /api/assets`.
- **Automation Relevance:** High-value HMI for mechanical fault localization, operator training, and digital-twin-guided maintenance.
- **Files:** [DigitalTwin3D.tsx](../frontend/src/components/DigitalTwin3D.tsx), [Scene.tsx](../frontend/src/components/Scene.tsx), [pumpModel.ts](../frontend/src/components/pumpModel.ts), [Exhibit.tsx](../frontend/src/motion/Exhibit.tsx).

### 4.4 Document Intelligence & OCR Pipeline
- **Purpose:** Ingest industrial documents (SOPs, manuals, inspection reports, incident reports), extract structured engineering metadata, link documents to assets, and feed the Knowledge Graph.
- **Inputs & Outputs:** Input: Multipart file upload (`file`, `docType`) for `.pdf`, `.docx`, `.xlsx`, `.xls`, `.txt`, `.png`, `.jpg`, `.jpeg`, `.tif`, `.tiff` up to `25MB`. Output: `DocumentDto` with `embeddingStatus` (`PENDING` → `DONE`/`FAILED`), `chunkCount`, `relatedAssets`, and extracted fields (`extractedTags`, `extractedFailureModes`, `extractedProcedures`, `extractedSafetyReferences`, `extractedWorkOrders`, `extractedFindings` JSON).
- **Internal Processing Workflow:** `DocumentService.uploadDocument()` validates MIME type via Apache Tika, persists file to `${user.home}/.tacitiq/uploads/<uuid>.<ext>`, saves `Document` (`PENDING`) in PostgreSQL, and publishes a Spring event. After transaction commit, `@Async @TransactionalEventListener` `EventListenerService.handleDocumentUpload()` broadcasts `DocumentUploaded` over STOMP, extracts text via `DocumentParserService` (PDFBox for text PDFs, POI for DOCX/XLSX, Tika for plain text, **`performMockOcr()`** for images or empty-text scanned PDFs), runs 18 deterministic regex/keyword extractors, builds JSON findings + heuristic confidence scores, updates PostgreSQL (`DONE`), and broadcasts `DocumentProcessed`.
- **Technologies:** Apache Tika `2.9.2`, Apache PDFBox `3.0.2`, Apache POI `5.2.5`, Spring `@Async` + `@TransactionalEventListener`, React (`DocumentIntelligence.tsx`, `DocumentReader.tsx`).
- **Implementation Status:** **Partially Real / Partially Mocked** — Text extraction for digital PDF/DOCX/XLSX/TXT and async PostgreSQL+WebSocket workflow are **real**; OCR for images/scanned PDFs (`performMockOcr`) is **mocked** using filename heuristics; `document_chunks` vector embeddings are **not generated/persisted** during upload (`DocumentChunkRepository` is not invoked in `EventListenerService`).
- **Files & Endpoints:** [DocumentController.java](../backend/src/main/java/com/tacitiq/modules/document/controller/DocumentController.java), [DocumentService.java](../backend/src/main/java/com/tacitiq/modules/document/service/DocumentService.java), [DocumentParserService.java](../backend/src/main/java/com/tacitiq/modules/document/service/DocumentParserService.java), [EventListenerService.java](../backend/src/main/java/com/tacitiq/core/config/EventListenerService.java), [DocumentIntelligence.tsx](../frontend/src/components/DocumentIntelligence.tsx), [DocumentReader.tsx](../frontend/src/components/DocumentReader.tsx) (`GET /api/documents`, `GET /api/documents/{id}`, `POST /api/documents/upload`).

### 4.5 Knowledge Graph & Root Cause Traversal
- **Purpose:** Visual and queryable multi-hop causal graph linking `Asset` → `Incident` → `FailureMode` → `Procedure`, dynamically enriched with `Document` → `REFERENCES` edges.
- **Inputs & Outputs:** Inputs: Optional `tagNumber` query param on `/api/graph/traverse`. Output: Cytoscape-formatted `{ elements: [ { data: { id, label, type } | { id, source, target, label } } ] }`.
- **Internal Processing Workflow:** `GraphDataSeeder` seeds Neo4j (`P-101`, `K-201`, `E-205`, `INC-01`, `INC-02`, `FM-01`, `FM-02`, `PR-01`, `PR-02`) on startup if empty. `GraphService` queries `AssetNodeRepository` in Neo4j (falling back to hardcoded mock schemas if Neo4j is unreachable/empty) and calls `appendDocumentNodes()` to merge PostgreSQL `Document` records and their extracted failure modes/procedures/assets as `REFERENCES` edges. Frontend `GraphVisualizer.tsx` + `arrange.ts` render a layered custom interactive SVG network (not using the `cytoscape` npm dependency despite its presence in `package.json`) with Network, Focus (1-hop/2-hop), Root cause, and sortable List modes plus animated step-by-step path playback.
- **Technologies:** Neo4j `5.12-community`, Spring Data Neo4j `7.3.0`, custom SVG layout (`arrange.ts`).
- **Implementation Status:** **Genuinely Implemented** (Neo4j read/seed + PostgreSQL document overlay verified live; note `EventListenerService` computes `neo4jNodesCreated` as a summary integer rather than writing new Neo4j nodes directly—new documents appear in the graph via `GraphService.appendDocumentNodes()` reading PostgreSQL).
- **Files & Endpoints:** [GraphController.java](../backend/src/main/java/com/tacitiq/modules/graph/controller/GraphController.java), [GraphService.java](../backend/src/main/java/com/tacitiq/modules/graph/service/GraphService.java), [GraphDataSeeder.java](../backend/src/main/java/com/tacitiq/modules/graph/service/GraphDataSeeder.java), [AssetNodeRepository.java](../backend/src/main/java/com/tacitiq/modules/graph/repository/AssetNodeRepository.java), [GraphVisualizer.tsx](../frontend/src/components/GraphVisualizer.tsx), [arrange.ts](../frontend/src/components/arrange.ts) (`GET /api/graph/nodes`, `GET /api/graph/traverse`).

### 4.6 Predictive Maintenance & Operational Recommendations
- **Purpose:** Estimate multi-horizon failure probabilities, Remaining Useful Life (RUL), feature attribution weights, and actionable maintenance/compliance work recommendations for an asset.
- **Inputs & Outputs:** Input: `assetId` UUID. Outputs: `predict/{assetId}` JSON (`remainingUsefulLifeDays`, `failureProbability7Days`, `14Days`, `30Days`, `shapExplainer`, `recommendedActionWindow`); `recommendations/{assetId}` JSON list of maintenance/compliance actions with SKUs and estimated costs.
- **Internal Processing Workflow:** `FailurePredictionAgent` reads `Asset` installation date and latest generated telemetry point from `AssetService`, computes linear probability/RUL formulas, and returns a 4-feature `shapExplainer` map. `RecommendationAgent` consumes `FailurePredictionAgent`: if `failureProbability30Days > 0.5`, emits a `HIGH`-urgency bearing alignment recommendation with `SKF-6312` spare-part preorder; for Pumps/Compressors, emits a `MEDIUM`-urgency OSHA 1910.147 LOTO review card.
- **Implementation Status:** **Heuristic Analytical Simulation (No Trained ML Model)**. `risk_scores` PostgreSQL table exists in Flyway (`V1`) with `0` rows (unused by runtime code).
- **Files & Endpoints:** [FailurePredictionAgent.java](../backend/src/main/java/com/tacitiq/modules/ai/agent/FailurePredictionAgent.java), [RecommendationAgent.java](../backend/src/main/java/com/tacitiq/modules/ai/agent/RecommendationAgent.java) (`GET /api/agents/predict/{assetId}`, `GET /api/agents/recommendations/{assetId}`).

### 4.7 Fault Investigation (RCA Agent) & Compliance Module
- **Purpose:** Automated 5-Why root cause analysis (`RcaAgent`) and safety compliance rule/gap tracking (`ComplianceController`, `ComplianceAgent`, `ComplianceScanScheduler`).
- **Implementation Status:**
  - `ComplianceRuleRepository` + `GET/POST /api/compliance/rules`: **Implemented** (backed by PostgreSQL `compliance_rules`, 2 seeded rules: `OSHA 1910.147` and `API 570`).
  - `GET /api/compliance/gaps`: **Mocked** (returns 2 hardcoded static maps in `ComplianceController.java`).
  - `RcaAgent` (`POST /api/agents/rca/{incidentId}`): **Requires Live Gemini Key** — invokes `ChatService.generateResponse()` directly with no offline template fallback (returns `null`, which would throw a `NullPointerException` inside `Map.of("report", report)` when `mock-fallback=true`), and hardcodes `"P-101"` tag lookup.
  - `ComplianceAgent`: **Unwired Service Bean** — defined as a `@Service` calling `ChatService.generateResponse()`, not exposed by any REST controller.
- **Files & Endpoints:** [RcaAgent.java](../backend/src/main/java/com/tacitiq/modules/ai/agent/RcaAgent.java), [ComplianceAgent.java](../backend/src/main/java/com/tacitiq/modules/ai/agent/ComplianceAgent.java), [ComplianceController.java](../backend/src/main/java/com/tacitiq/modules/compliance/controller/ComplianceController.java).

### 4.8 Command Center, Live Event Console, Workforce Planning, Auth & Additional Modules
- **Command Center (`Overview.tsx`, `GET /api/dashboard/summary`):** Aggregates fleet health bars against mean health (`88%`), priority open incidents, recently processed documents, operational activity feed, and retirement shortcuts.
- **Live Event Console (`LiveEventFeed.tsx`, `WebSocketConfig.java`, Schedulers):** Real STOMP-over-WebSocket (`ws://.../ws/websocket`) subscription to `/topic/events` buffering up to 300 messages, with pause/follow/search/filter/drawer inspection. Receives real `DocumentUploaded`/`DocumentProcessed`/`DocumentFailed`, `IncidentReported`, `MaintenanceCompleted`, plus simulated `TelemetryAnomaly` (every 30s) and `ComplianceAlert` (every 60s).
- **Workforce Planning (`KnowledgeLossHeatmap.tsx`, `KnowledgeLossAgent.java`, `GET /api/agents/retirement-risk`):** Evaluates engineers retiring within 36 months (`engineer@tacitiq.com`, 35 yrs experience, `2027-04-30` → 4 months remaining, `CRITICAL` 66.7% composite risk). Capture schedules are persisted client-side in `localStorage`.
- **Authentication & RBAC (`AuthController.java`, `WebSecurityConfig.java`, `JwtTokenUtil.java`, `JwtAuthenticationFilter.java`):** Stateless HS-signed JWT access tokens (`15 min`) + HTTP-only `refresh_token` cookie (`7 days`) + BCrypt local password verification + Google OAuth2 ID token verification via Nimbus JOSE JWT against Google's remote JWKS (`https://www.googleapis.com/oauth2/v3/certs`), with `@PreAuthorize` method security.
- **Additional Backend Modules (No Dedicated Standalone Frontend Page, Accessed via API / ContextBuilder / Overview):**
  - **Incidents (`IncidentController`, `IncidentService`):** CRUD over `incidents` table (`GET/POST /api/incidents`, `GET /api/incidents/asset/{assetId}`), publishes `IncidentReported` events.
  - **Maintenance Records (`AccountMaintenanceController`, `MaintenanceRecordService`):** CRUD over `maintenance_records` (`GET/POST /api/maintenance`, `GET /api/maintenance/asset/{assetId}`), publishes `MaintenanceCompleted` events.
  - **Expert Knowledge (`ExpertKnowledgeController`, `ExpertKnowledgeService`):** CRUD over `expert_knowledge` (`GET/POST /api/knowledge`), currently `0` seeded rows.
  - **Hybrid Vector Search (`SearchController`):** `POST /api/search` embeds query via `EmbeddingService` (768-dim) and queries `document_chunks` via pgvector cosine distance `<=>`, currently returns `0` rows because upload pipeline does not insert `DocumentChunk` records.
  - **Public Editorial Landing (`Landing.tsx`, `Story.tsx`, `Exhibit.tsx`):** Interactive scroll-driven 3D centrifugal pump showcase and workflow guide before authentication.

---

## 5. Technical System Architecture

### 5.1 Architectural Summary
- **Frontend Architecture:** Single-page React 18 + Vite 5 + TypeScript 5 app using hash-based routing (`#overview`, `#chat`, `#documents`, `#graph`, `#dashboard`, `#twin`, `#events`, `#heatmap`), code-split lazy views (`React.lazy` + `Suspense`), custom CSS design tokens (`Midnight` and `High Contrast` themes), centralized `fetch` 401/403 interceptor with automatic `/api/auth/refresh` retry, and React Context (`Session`) holding ephemeral chat history and selected asset tag.
- **Backend Architecture:** Layered modular monolith (`com.tacitiq.core` + `com.tacitiq.modules.*`) on Spring Boot 3.3.0. Strict dual transaction manager separation in `DatabaseConfig`: `@Primary JpaTransactionManager` for PostgreSQL repositories and `Neo4jTransactionManager` for `AssetNodeRepository`.
- **Data Persistence & Caching:** PostgreSQL 16 (`pgvector` extension enabled, 5 Flyway migrations `V1`–`V5`), Neo4j 5.12 (`Asset`, `Incident`, `FailureMode`, `Procedure`), Redis 7 (`spring-boot-starter-cache` + ShedLock dependency declared; caching TTL `600000 ms`, though `@Cacheable` is not yet annotated on service methods).
- **Security Boundaries:** Stateless Spring Security filter chain (`SessionCreationPolicy.STATELESS`); permits `/api/auth/{login,refresh,google,logout}`, `/ws/**`, `/actuator/**`; requires valid Bearer JWT for all other `/api/**` routes; enforces `@EnableMethodSecurity` RBAC on mutations (`POST /api/assets`, `/api/documents/upload`, `/api/agents/rca/**`, `/api/compliance/rules`, `/api/incidents`, `/api/maintenance`, `/api/knowledge`).
- **Docker & Cloud Deployment Architecture:** `docker-compose.yml` orchestrates 5 containers (`postgres`, `neo4j`, `redis`, `backend`, `frontend` Nginx reverse-proxying `/api` and `/ws` to `backend:8080`). `render.yaml` + `vercel.json` + `VITE_API_BASE_URL` configure split cloud deployment (Vercel frontend + Render backend + managed DBs).

### 5.2 Diagram 1 — High-Level System Architecture
```mermaid
flowchart TB
    User["Industrial Operator / Engineer Browser"]
    subgraph Frontend["Frontend (React 18 + Vite / Nginx)"]
        UI["Workspace Shell & 8 Lazy Modules"]
        Twin["Three.js 3D Pump Twin (Client WebGL)"]
        StompClient["@stomp/stompjs Client"]
    end

    subgraph Backend["Backend (Spring Boot 3.3.0 / Java 17)"]
        Sec["WebSecurityConfig + JwtAuthenticationFilter"]
        Rest["REST Controllers (/api/*)"]
        WS["STOMP Broker (/ws -> /topic/events)"]
        Sched["Schedulers (Anomaly 30s / Compliance 60s)"]
        AI["AI Agents & Services (Knowledge, Prediction, Recs, RCA)"]
        Parser["DocumentParserService + EventListenerService"]
    end

    subgraph Data["Persistence & External Services"]
        PG[("PostgreSQL 16 + pgvector\n(Flyway V1-V5)")]
        Neo[("Neo4j 5.12\nCausal Graph")]
        Red[("Redis 7\nCache / Lock Infra")]
        Gemini["Vertex AI Gemini\n(Optional / Mock Fallback)"]
        Google["Google JWKS\nOAuth2 Certs"]
    end

    User --> UI
    UI --> Twin
    UI -- "HTTPS/REST + Bearer JWT" --> Sec
    StompClient -- "WS /ws/websocket" --> WS
    Sec --> Rest
    Sec -- "Verify Google ID Token" --> Google
    Rest --> AI
    Rest --> Parser
    Sched --> WS
    Parser -- "@Async Event" --> WS
    AI --> PG
    AI --> Neo
    AI -. "if GEMINI_API_KEY & !mockFallback" .-> Gemini
    Rest --> PG
    Rest --> Neo
    Backend --> Red
```

### 5.3 Diagram 2 — Component Architecture
```mermaid
flowchart LR
    subgraph Client["frontend/src"]
        App["App.tsx (JWT + Refresh Interceptor)"]
        WSpace["Workspace.tsx (Shell, Cmd+K, ApiStatus)"]
        Sess["ui/session.ts (Session Context)"]
        M1["Overview.tsx"]
        M2["ChatInterface.tsx"]
        M3["DocumentIntelligence.tsx + DocumentReader.tsx"]
        M4["GraphVisualizer.tsx + arrange.ts"]
        M5["AssetDashboard.tsx + Signal.tsx"]
        M6["DigitalTwin3D.tsx + Scene.tsx + pumpModel.ts"]
        M7["LiveEventFeed.tsx"]
        M8["KnowledgeLossHeatmap.tsx"]
    end

    subgraph Server["backend/src/main/java/com/tacitiq"]
        AuthC["AuthController"]
        DashC["DashboardController"]
        AssetC["AssetController + AssetService"]
        DocC["DocumentController + DocumentService"]
        GraphC["GraphController + GraphService"]
        AgentC["AgentController"]
        OtherC["Incident / Maintenance / Compliance / Knowledge / Search Controllers"]
    end

    App --> WSpace
    WSpace --> Sess
    WSpace --> M1 & M2 & M3 & M4 & M5 & M6 & M7 & M8
    App --> AuthC
    M1 --> DashC & AssetC & DocC & GraphC
    M2 --> AgentC
    M3 --> DocC
    M4 --> GraphC
    M5 --> AssetC & AgentC
    M7 -->|"STOMP /topic/events"| Server
    M8 --> AgentC
    AgentC --> OtherC
```

### 5.4 Diagram 3 — End-to-End Industrial Automation Workflow (Software Layer)
```mermaid
flowchart LR
    Trigger["30s AnomalyMonitoringScheduler\nor Document Upload / Incident Save"]
    EventBus["Spring ApplicationEventPublisher\n& SimpMessagingTemplate"]
    Console["Live Event Console\n(/topic/events STOMP)"]
    Inspect["Command Center & Asset Dashboard\n(Simulated Telemetry + Forecast)"]
    Twin["Digital Twin 3D\n(Local Thermal/Vibration Inspection)"]
    Graph["Knowledge Graph\n(Asset -> Incident -> FailureMode -> Procedure)"]
    Assist["AI Operations Assistant\n(Structured Diagnostics + LOTO Citations)"]
    Human["Human Engineer Decision\n(Work Order / Alignment / LOTO Clearance)"]

    Trigger --> EventBus
    EventBus --> Console
    Console --> Inspect
    Inspect --> Twin
    Inspect --> Graph
    Graph --> Assist
    Twin --> Assist
    Assist --> Human
```

### 5.5 Diagram 4 — AI Operations Assistant Workflow
```mermaid
sequenceDiagram
    actor Engineer
    participant UI as ChatInterface.tsx
    participant AC as AgentController
    participant Store as ConversationContextStore
    participant KA as KnowledgeAgent
    participant QR as QueryRouter
    participant CB as ContextBuilder
    participant CS as ChatService
    participant PB as PromptBuilder

    Engineer->>UI: Submit query (+ optional selected tag)
    UI->>AC: POST /api/agents/chat {query, conversationId}
    AC->>Store: getContext(conversationId)
    AC->>KA: answerQuery(query, userContext, chatContext)
    KA->>QR: route(query, chatContext)
    Note over QR: Tokenize -> INDUSTRIAL_VOCAB gate -> Tag & pronoun resolution -> Intent scoring
    QR-->>KA: RoutingResult(intent, targetAssetTag, missingAssetContext)
    KA->>CB: buildContext(intent, tag, missingFlag, chatContext, query)
    CB-->>KA: Context Map (Assets, Telemetry, Incidents, Maintenance, Graph, Docs, Rules)
    alt Gemini configured & mockFallback == false
        KA->>PB: buildSystemPrompt(data)
        KA->>CS: generateResponse(systemPrompt, query)
        CS-->>KA: LLM Markdown (or null on failure -> fallback)
    else Default Local Mode (mockFallback == true)
        KA->>PB: renderOfflineResponse(data)
        PB-->>KA: Structured Markdown + Action Links + Citations
    end
    KA-->>AC: answer
    AC->>Store: saveContext(conversationId, chatContext)
    AC-->>UI: 200 OK {response, conversationId}
```

### 5.6 Diagram 5 — Digital Twin and Telemetry Interaction
```mermaid
flowchart LR
    subgraph Backend["Backend (AssetService & FailurePredictionAgent)"]
        AssetDB[("PostgreSQL assets")]
        SimTel["AssetService.getTelemetryData()\n(Type baseline + health < 0.8 -> 1.4x + noise)"]
        Pred["FailurePredictionAgent\n(Age + latest vib/temp -> 7/14/30d prob + RUL + SHAP)"]
    end

    subgraph Frontend["Frontend (AssetDashboard & DigitalTwin3D)"]
        Dash["AssetDashboard.tsx\n(Signal.tsx SVG Scope + Forecast Bars)"]
        TwinUI["DigitalTwin3D.tsx\n(Local Sliders: RPM, Vibration, Temp)"]
        Three["Scene.tsx + pumpModel.ts\n(8 THREE.Groups, Raycaster, OrbitControls)"]
    end

    AssetDB --> SimTel
    AssetDB --> TwinUI
    SimTel -->|"GET /api/assets/{id}/telemetry"| Dash
    SimTel --> Pred
    Pred -->|"GET /api/agents/predict/{id}"| Dash
    Dash -. "Deep-link #twin/{tagNumber}" .-> TwinUI
    TwinUI -->|"Props: rpm, vibration, temp, explode, thermal, transparent, isolate"| Three
```

### 5.7 Diagram 6 — Knowledge Graph and Document Ingestion Pipeline
```mermaid
flowchart TD
    Upload["POST /api/documents/upload (MultipartFile, docType)"]
    TikaCheck["DocumentService: Apache Tika MIME Validation"]
    SaveFile["Persist file to ~/.tacitiq/uploads/ & Insert Document (PENDING)"]
    Pub["Publish DocumentDto Spring Event"]
    Async["EventListenerService (@Async @TransactionalEventListener)"]
    Parse["DocumentParserService.extractText()\nPDFBox / POI / Tika / performMockOcr()"]
    Regex["18 Regex & Keyword Extractors\n(Tags, Failures, LOTO, SOP, Safety, WOs, Findings JSON)"]
    UpdatePG["Update PostgreSQL documents (DONE, metadata, related_assets)"]
    Broadcast["STOMP Broadcast -> /topic/events (DocumentProcessed)"]
    NeoQuery["Neo4j AssetNodeRepository\n(Asset -> Incident -> FailureMode -> Procedure)"]
    Merge["GraphService.appendDocumentNodes()\n(Overlays Document -> REFERENCES edges)"]
    GraphUI["GraphVisualizer.tsx (SVG Network / Focus / Root Cause / List)"]

    Upload --> TikaCheck --> SaveFile --> Pub --> Async
    Async --> Parse --> Regex --> UpdatePG --> Broadcast
    UpdatePG --> Merge
    NeoQuery --> Merge --> GraphUI
```

---

## 6. AI Intelligence and Innovation

### 6.1 Integrated Models & Fallback Architecture
- **LLM Integration:** `spring-ai-vertex-ai-gemini-spring-boot-starter` (`1.0.0-M1`) configured in `application.yml` (`tacitiq.ai.model: gemini-1.5-pro`, `tacitiq.ai.mock-fallback: true`) and `application-dev.yml` (`spring.ai.vertex.ai.gemini.api-key: ${GEMINI_API_KEY:}`). In the local `.env`, `GEMINI_API_KEY` is blank and `mock-fallback` defaults to `true`, so `ChatService.generateResponse()` returns `null` and `KnowledgeAgent` executes `PromptBuilder.renderOfflineResponse(data)`.
- **Embedding Integration:** `EmbeddingService` injects an optional Spring AI `EmbeddingModel`. When `mockFallback` is `true` or `embeddingModel` is absent, it deterministically generates a 768-dimensional float vector seeded by `text.hashCode()`. Note that `PgVectorStoreAutoConfiguration` is explicitly excluded in `application.yml` and `application-test.yml`.

### 6.2 Operational Context Assembly & Knowledge Grounding
1. **Stateful Tag Resolution (`QueryRouter` + `ConversationContextStore`):** Remembers `lastAssetTag` per `conversationId` so follow-up questions like *"Why did it fail?"* resolve pronouns (`it`, `this`, `that`) to the prior asset.
2. **Intent Classification:** Evaluates normalized tokens against `INDUSTRIAL_VOCAB` and 15 `QueryIntent` categories (`PLANT_SUMMARY`, `HEALTH_INDEX`, `HIGHEST_RISK_ASSETS`, `ASSET_DIAGNOSTIC`, `INCIDENT_SUMMARY`, `COMPLIANCE_STATUS`, `WORKFORCE_RISK`, `MAINTENANCE_HISTORY`, `TELEMETRY_ANOMALIES`, `KNOWLEDGE_GRAPH`, `ASSET_INVENTORY`, `DOCUMENT_PROCEDURES`, `DOCUMENT_SUMMARY`, `DOCUMENT_REFERENCES`, `OUT_OF_SCOPE`).
3. **Multi-Source Grounding (`ContextBuilder`):** Fetches live PostgreSQL records (`assets`, `incidents`, `maintenance_records`, `compliance_rules`, `documents`, `users`), simulated telemetry (`AssetService`), and Neo4j causal paths (`GraphService`).

### 6.3 Document Extraction, Telemetry Influence & Decision Algorithms
- **Text Extraction & Metadata:** Real extraction for native `.pdf` (`PDFBox`), `.docx`/`.xlsx` (`POI`), and `.txt` (`Tika`); mocked extraction for image files or empty-text scanned PDFs (`performMockOcr()`). Regex extractors match tag patterns (`P-101`, `K-201`, etc.), `LOTO-*`, `SOP-*`, `WO-*`, dates, risk levels, safety standards (`OSHA`, `API 610`, `ISO 45001`, etc.), and bulleted `RECOMMENDED ACTIONS:` / `FAILURE MODES:` sections.
- **Predictive & Recommendation Math (`FailurePredictionAgent`, `RecommendationAgent`):**
  - $P_{7d} = \min(0.99, \max(0, 0.02 + 0.05 \cdot V + 0.005 \cdot \text{Age}))$
  - $P_{14d} = \min(0.99, \max(0, 0.05 + 0.09 \cdot V + 0.008 \cdot \text{Age}))$
  - $P_{30d} = \min(0.99, \max(0, 0.12 + 0.18 \cdot V + 0.015 \cdot \text{Age}))$
  - $\text{RUL}_{\text{days}} = \max(3, \lfloor 120 - 25.0 \cdot V - 1.5 \cdot \text{Age} \rfloor)$
  - Feature attributions (`shapExplainer`): `Vibration Amplitude` ($0.35 V$), `Operating Temperature` ($0.012 T$), `Installation Age` ($0.08 \cdot \text{Age}$), `Days Since Override` ($0.145$).
- **Workforce Knowledge Loss Scoring (`KnowledgeLossAgent`):** Filters engineers with `monthsToRetirement <= 36`, computes `departureProximityWeight = max(0.1, 1.0 - months / 36.0)` multiplied by `docGapScore` (`0.75` if `yearsExperience > 30`, else `0.40`).

### 6.4 Error Handling, Fallback & Human Safety
- **Resilient Degradations:** `ChatService` falls back to `PromptBuilder` if Gemini throws; `GraphService` falls back to mock Cytoscape topologies if Neo4j throws; `EventListenerService` catches parsing exceptions and marks documents `FAILED` + broadcasts `DocumentFailed`.
- **Human-in-the-Loop Safety:** TacitIQ performs **zero autonomous actuation**. All recommendations are advisory, explicitly labeled in the UI with provenance badges (`Simulated/Sample`, `Predictive estimate`, `Heuristic extraction`, `Source notes`), and enforce OSHA 1910.147 LOTO checks in safety guidance.

### 6.5 Strongest Technical Innovations vs. Conventional Dashboards
1. **Unified Causal-to-Physical Traceability:** Connects an asset's telemetry anomaly directly to a Neo4j 5-Why failure graph, extracted SOP procedures, and an interactive 3D sub-assembly inspector.
2. **Dual-Mode Deterministic AI Pipeline:** Guarantees sub-150 ms structured industrial diagnostics grounded in real database state even in air-gapped or zero-API-key environments.
3. **Explicit Epistemic Transparency in UI:** Unlike typical hackathon dashboards that disguise simulated data as live hardware, TacitIQ surfaces provenance notes (`Simulation`, `Rule-based estimates`, `Offline answers possible`) directly in the interface.

---

## 7. Verified Technology Stack

All versions below were verified directly from [backend/pom.xml](../backend/pom.xml), [frontend/package.json](../frontend/package.json), `frontend/package-lock.json`, [docker-compose.yml](../docker-compose.yml), and runtime container/JVM logs.

| Layer | Component / Library | Verified Version | Notes |
| :--- | :--- | :--- | :--- |
| **Backend Language & Build** | Java (`pom.xml` target) / Host JDK | Java `17` (`pom.xml`) / JDK `21.0.12` (local host), Maven `3.9.14` | `README.md` states Java 21; `pom.xml` & `Dockerfile` compile to Java 17 |
| **Backend Framework** | Spring Boot Starter Parent | `3.3.0` | Web, Security, Data JPA, Data Neo4j, Data Redis, Validation, Cache, WebSocket, Actuator |
| **AI Framework** | Spring AI BOM (`vertex-ai-gemini`, `pgvector-store`) | `1.0.0-M1` | `PgVectorStoreAutoConfiguration` excluded in `application.yml` |
| **Document Parsing** | Apache Tika / Apache PDFBox / Apache POI | `2.9.2` / `3.0.2` / `5.2.5` | Tika MIME detection + PDFBox/POI text extraction |
| **Auth & Tokens** | JJWT (`jjwt-*`) / Nimbus JOSE JWT | `0.12.5` / `9.37.3` | Local HS JWT + Google OAuth JWKS verification |
| **Mapping & Scheduling** | MapStruct / Lombok / ShedLock (`redis-spring`) | `1.5.5.Final` / `1.18.32` / `5.13.0` | ShedLock included in `pom.xml` |
| **Primary & Vector DB** | PostgreSQL + `pgvector` + Flyway | `pgvector/pgvector:pg16` (`PG 16.14`), Flyway (`V1`–`V5`) | HNSW vector index `idx_chunks_embedding` defined |
| **Graph Database** | Neo4j Community + Spring Data Neo4j | `neo4j:5.12-community` (`5.12.0`), SDN `7.3.0`, Driver `5.20.0` | Bolt on `7687`, Browser on `7474` |
| **Cache** | Redis | `redis:7-alpine` (`7.4.9` dev container) | Configured in Spring Cache (`TTL 600000 ms`) |
| **Frontend Core** | React / React DOM / TypeScript / Vite | `18.3.1` / `18.3.1` / `5.9.3` (lock) / `5.4.21` | `tailwindcss` `3.4.19`, `zustand` `4.5.7` (installed), `lucide-react` `0.395.0` |
| **3D Rendering** | Three.js (`three` + `@types/three`) | `0.165.0` | Procedural WebGL assembly + `OrbitControls` + `RoomEnvironment` |
| **Realtime & Auth UI** | `@stomp/stompjs` / `@react-oauth/google` | `7.3.0` / `0.12.2` | STOMP WebSocket client + Google Sign-In SDK |
| **Charts, Markdown & Graph** | `recharts` / `react-markdown` + `remark-gfm` / `cytoscape` | `2.15.4` / `10.1.0` + `4.0.1` / `3.34.0` | Note: UI renders custom SVGs in `Signal.tsx` & `GraphVisualizer.tsx` |
| **Testing** | JUnit 5 + Spring Boot Test + H2 / Playwright / ESLint | Spring Boot Test + H2 / `@playwright/test` `1.56.1` / ESLint `8.57.0` | Chromium `1217` with `--enable-unsafe-swiftshader` |
| **DevOps & Hosting** | Docker Compose, Nginx Alpine, Render, Vercel | Docker Compose v2, `nginx:alpine`, `eclipse-temurin:17-jre-jammy` | `docker-compose.yml`, `render.yaml`, `frontend/vercel.json` |

---

## 8. Live Functional Verification Results

### 8.1 Environment & Startup Verification
Because the isolated local development environment uses `frontend/.env.local` (`VITE_PORT=3001`, `VITE_DEV_PROXY_TARGET=http://127.0.0.1:8090`), the existing Docker data containers were started without modifying or resetting volumes:
- `tacitiq-dev-postgres` (`pgvector/pgvector:pg16`) on `localhost:5435`
- `tacitiq-dev-redis` (`redis:7-alpine` v7.4.9) on `localhost:6380`
- `tacitiq-neo4j` (`neo4j:5.12-community` v5.12.0) on `localhost:7474` / `7687`
- `backend-0.0.1-SNAPSHOT.jar` launched on `http://127.0.0.1:8090`
- `vite` dev server launched on `http://localhost:3001`

`GET http://127.0.0.1:8090/actuator/health` returned:
- Overall: **`UP`**
- `db` (PostgreSQL): **`UP`**
- `neo4j` (`5.12.0@localhost:7687`, community): **`UP`**
- `redis` (`7.4.9`): **`UP`**

### 8.2 Verified Database State (Preserved Intact)
- **PostgreSQL (`tacitiq`):**
  - `assets`: `5` rows (`P-101`, `K-201`, `E-205`, `V-301`, `M-101`)
  - `users`: `5` rows (`admin@`, `manager@`, `engineer@`, `reliability@`, `hse@tacitiq.com`)
  - `incidents`: `2` rows (`Equipment Failure` P2 on `P-101`, `HSE Violation` P1 on `K-201`, both with `closed_at` populated)
  - `maintenance_records`: `2` rows (`WO-849204` on `P-101`, `WO-991823` on `E-205`)
  - `compliance_rules`: `2` rows (`OSHA 1910.147`, `API 570`)
  - `documents`: `5` rows (`p101_inspection_test.txt` `DONE`, `sample_p101_sop.txt` `DONE`, `TacitIQ_UI_verification_1796720077144.txt` `PENDING`, `TacitIQ_UI_verification_1796736520158.txt` `DONE`, `TacitIQ_UI_verification_1796778925258.txt` `DONE`)
  - `document_chunks`: `0` rows; `risk_scores`: `0` rows; `expert_knowledge`: `0` rows.
- **Neo4j (`neo4j`):**
  - `9` nodes (`Asset`: `3`, `Incident`: `2`, `FailureMode`: `2`, `Procedure`: `2`)
  - `6` relationships (`HAS_INCIDENT`: `2`, `CAUSED_BY`: `2`, `MITIGATED_BY`: `2`).

### 8.3 End-to-End Live Workflow Verification
All core workflows were verified against the running stack via both authenticated REST calls and headless Chromium (`1920×1080`):
1. **Authentication:** Logged in via `POST /api/auth/login` (private test account), receiving JWT + HTTP-only refresh cookie; `API online` status verified in UI header.
2. **Operations Assistant:** Submitted `"Why did Pump P-101 fail?"` in `#chat`. Backend returned a `2,919`-character grounded diagnostic citing `Asset Registry Database`, `Knowledge Graph Database`, `p101_inspection_test.txt`, and `sample_p101_sop.txt`, including telemetry table, `WO-849204` work order history, alignment/LOTO recommendations, and vertical 5-step RCA flow.
3. **Telemetry & Predictive Forecast:** Inspected `P-101` (`85%` health) on `#dashboard`; `72` telemetry samples plotted in `Signal.tsx`, and Forecast tab rendered `48 d` RUL, `18.5%` (7d) / `33.6%` (14d) / `68.2%` (30d) probabilities, and 4 SHAP driver bars.
4. **3D Digital Twin:** Loaded `#twin/P-101`, selected `Bearings`, set `Bearing temperature` to `85 °C` and `Vibration` to `3.5 mm/s`, toggled `Bearing heat` and `Explode assembly`, and visually confirmed red thermal emissive glow on the exploded bearing housing.
5. **Knowledge Graph:** Loaded `#graph/P-101` (`41` Cytoscape elements returned by API; `21` entities rendered in Network view with PostgreSQL document overlays) and executed `Trace relationships`, visually verifying the 3-step highlighted causal chain (`P-101` → `Why 1: Bearing Spike` → `Why 2: Oil Starvation` → `SOP: Lubrication`).
6. **Document Intelligence & Live Event Console:** Verified `p101_inspection_test.txt` (`26` extracted fields, `1` linked asset, `6` graph references) in `#documents`, and verified `● Connected` STOMP WebSocket subscription to `/topic/events` in `#events`.
7. **Workforce Planning:** Verified `engineer@tacitiq.com` (`35` years experience, `4` months to retirement, `CRITICAL` `66.7%` risk) and skills matrix in `#heatmap`.

### 8.4 Transparently Reported Gaps & Defects Discovered During Audit
1. **Unpopulated Vector Chunks (`document_chunks = 0`):** `EventListenerService.handleDocumentUpload()` chunks text (`chunkText(text, 150, 20)`) and saves `chunkCount`, but **never calls `EmbeddingService` or `DocumentChunkRepository.save()`**. Consequently, `POST /api/search` executes a valid pgvector cosine query against an empty table and returns `0` results.
2. **`RcaAgent` Null-Safety Bug in Offline Mode:** `POST /api/agents/rca/{incidentId}` calls `ChatService.generateResponse()` directly and wraps the result in `Map.of("report", report)`. When `GEMINI_API_KEY` is blank (`mock-fallback=true`), `generateResponse()` returns `null`, causing `Map.of` to throw a `NullPointerException`. It also hardcodes `"P-101"` instead of looking up the incident's actual asset tag.
3. **`QueryRouter` Out-of-Scope False Positive:** `QueryRouter.INDUSTRIAL_VOCAB` includes generic interrogatives (`"what"`, `"why"`, `"how"`, `"when"`). Testing `"What is the weather in Tokyo?"` matched `"what"` and routed to `PLANT_SUMMARY` instead of `OUT_OF_SCOPE`. (Queries without those words, e.g., `"Tell me a joke about cats"`, correctly return `OUT_OF_SCOPE`.)
4. **Incident Count Semantic Mismatch:** `DashboardController` counts all `incidents` (`2`) as `activeIncidentsCount`, whereas `Overview.tsx` filters `!x.closedAt` (`0` open incidents because both seeded incidents have `closed_at` timestamps).
5. **Client-Side Only Workforce Schedules & Unwired Agents:** Knowledge-capture interview schedules in `KnowledgeLossHeatmap.tsx` persist only in browser `localStorage`; `ComplianceAgent` has no controller; `PromptBuilder` references `"admin@tacitiq.com"` as retiring soonest in `renderWorkforceRisk()` even though `"engineer@tacitiq.com"` is the retiring account.

---

## 9. Industrial Case Study — Centrifugal Pump `P-101` Bearing Wear & Lubrication Investigation

*(Note: Asset metadata, incidents, work orders, SOP documents, and Neo4j causal nodes are persisted project records; telemetry curves, 7/14/30-day failure probabilities, RUL days, and 3D twin sensor inputs are **software-simulated**.)*

1. **Equipment & Operational Context:** Asset `P-101` (`Flowserve 10-HDX-18A`, Class `A` Criticality Centrifugal Pump, installed `2015-04-12` in the *Crude Distillation Unit (CDU)*, registry health `85%`), driven by sub-asset `M-101` (`Baldor Reliance 500HP` Electric Drive Motor).
2. **Observed Symptoms & Historical Failure Context:**
   - **Simulated Telemetry:** Vibration fluctuates around `~2.1–2.4 mm/s` (approaching the `2.5 mm/s` threshold used in `ContextBuilder` / `PromptBuilder`), temperature `~45 °C`, speed `~1480 rpm`.
   - **Recorded History:** Incident `e0000000-...-0001` (`Equipment Failure`, Severity `P2`) records *"Bearing failure due to lubrication starvation resulting in shaft seizure"* (`Lubrication line blockage`, `Vibration sensor threshold alarm ignored`). Corrective work order `WO-849204` (`$950.00`, `6.5` labor hours) replaced Mechanical Seal `MS-994` and `SKF-6312` bearing.
   - **Uploaded Inspection Record (`p101_inspection_test.txt`):** Extracted tags `P-101`, failure modes `Elevated vibration, Grease contamination, Bearing wear`, procedures `LOTO-2026-04, SOP-LUBE-17`.
3. **System Analysis & AI/Graph Contribution:**
   - Querying *"Why did Pump P-101 fail?"* in the Operations Assistant aggregates the PostgreSQL asset/incident/work-order rows, simulated telemetry, extracted SOP findings (`p101_inspection_test.txt`, `sample_p101_sop.txt`), and Neo4j causal chain.
   - Clicking `Trace relationships` on `#graph/P-101` animates the Neo4j causal path: **`Pump P-101` → `[HAS_INCIDENT]` → `Why 1: Bearing Spike` → `[CAUSED_BY]` → `Why 2: Oil Starvation` → `[MITIGATED_BY]` → `SOP: Lubrication`**, alongside `REFERENCES` edges from uploaded documents.
4. **Digital Twin Visualization & Recommendations:**
   - Opening `#twin/P-101`, exploding the assembly, selecting `Bearings`, enabling `Bearing heat`, and simulating `85 °C` / `3.5 mm/s` highlights the exact bearing housing in red thermal emissive glow while demonstrating shaft/impeller kinematics.
   - `FailurePredictionAgent` reports `48 days` estimated RUL and `68.2%` 30-day failure probability (simulated inputs), while `RecommendationAgent` recommends bearing alignment verification (`SKF-6312`, `$180`) and mandatory `OSHA 1910.147` LOTO isolation prior to servicing.
5. **Demonstrated Outcome:** Verified end-to-end across all modules in live browser and API tests, reducing multi-tool engineering triage into a single linked investigation flow while clearly labeling simulated vs. authoritative records.

---

## 10. Testing and Performance Evaluation

### 10.1 Measurement Methodology & Environment
- **Host:** Windows 11 (`amd64`), JDK `21.0.12`, Maven `3.9.14`, Node `v22.18.0`, Chromium `1217` (software WebGL via `--enable-unsafe-swiftshader`).
- **Scope & Conditions:** All tests executed on December 28, 2026 against the running local loopback stack (`localhost:3001` → `127.0.0.1:8090`, offline AI fallback mode, existing preserved DB volumes).

### 10.2 Automated Test Results
| Suite | Command | Total | Passed | Failed | Skipped | Duration / Notes |
| :--- | :--- | ---: | ---: | ---: | ---: | :--- |
| **Backend JUnit** | `mvn test` (`backend/`) | 1 | 1 | 0 | 0 | `55.521 s` (`TacitIqApplicationTests#contextLoads` with H2 PostgreSQL mode + live Neo4j `7687`) |
| **Frontend Lint** | `npm.cmd run lint` | — | Pass | 0 | 0 | `eslint . --max-warnings 0` |
| **TypeScript Check** | `npx.cmd tsc --noEmit` | — | Pass | 0 | 0 | Zero type errors |
| **JS Bundle Budget** | `npm.cmd run budget` | 3 ceilings | 3 | 0 | 0 | Entry `176,257 B` (`<=200k`), Total `976,437 B` (`<=1.35M`), Max chunk `Scene` `508,944 B` (`<=530k`) |
| **Playwright E2E Suite** | `npx.cmd playwright test` (`TACITIQ_TEST_EMAIL` + `TACITIQ_TEST_PASSWORD` set; `TEST_UPLOAD` unset) | 12 | 11 | 0 | 1 | `1.7m` (`1m52s`). Skipped `opt-in live upload` to preserve DB state. `0` page errors; `0` horizontal overflow across `1920, 1440, 1366, 1280, 1024, 768, 390, 360` widths. |

### 10.3 Measured API Endpoint Response Times (Local Loopback, Single-Sample Measurements)
| Endpoint | Method | Status | Observed Latency | Returned Payload Scope |
| :--- | :--- | :---: | ---: | :--- |
| `/api/auth/login` | `POST` | `200` | `1,097 ms` (cold BCrypt) | JWT access token + `ADMIN` user DTO |
| `/api/dashboard/summary` | `GET` | `200` | `69 ms` | Fleet KPIs + doc stats (`5` assets, `5` docs) |
| `/api/assets` | `GET` | `200` | `21 ms` | `5` registered assets |
| `/api/assets/{id}/telemetry?points=72` | `GET` | `200` | `24 ms` | `72` simulated multi-sensor samples |
| `/api/agents/predict/{assetId}` | `GET` | `200` | `28 ms` | RUL (`51 d`), 7/14/30d probs, 4 SHAP weights |
| `/api/agents/recommendations/{assetId}` | `GET` | `200` | `36 ms` | `2` maintenance/compliance recommendations |
| `/api/agents/retirement-risk` | `GET` | `200` | `36 ms` | `1` retiring specialist (`engineer@tacitiq.com`) |
| `/api/graph/nodes` | `GET` | `200` | `84 ms` | `41` Cytoscape elements (Neo4j + PostgreSQL docs) |
| `/api/graph/traverse?tagNumber=P-101` | `GET` | `200` | `76 ms` | `33` elements for `P-101` path + doc overlay |
| `/api/documents` | `GET` | `200` | `40 ms` | `5` document records |
| `/api/incidents` | `GET` | `200` | `24 ms` | `2` incident records |
| `/api/maintenance` | `GET` | `200` | `26 ms` | `2` work-order records |
| `/api/compliance/rules` | `GET` | `200` | `22 ms` | `2` compliance rules (`OSHA 1910.147`, `API 570`) |
| `/api/compliance/gaps` | `GET` | `200` | `20 ms` | `2` static compliance gap records |
| `/api/knowledge` | `GET` | `200` | `25 ms` | `0` records (`expert_knowledge` empty) |
| `/api/search` | `POST` | `200` | `29 ms` | `0` chunks (`document_chunks` empty) |
| `/api/agents/chat` (`Why did Pump P-101 fail?`) | `POST` | `200` | `144 ms` | `2,919` chars structured diagnostic (offline rules) |
| `/api/agents/chat` (`Give me a plant operations summary`) | `POST` | `200` | `49 ms` | `1,190` chars summary (offline rules) |
| `/api/agents/chat` (`Tell me a joke about cats`) | `POST` | `200` | `39 ms` | `199` chars out-of-scope guard |

*Note on Unclaimed Metrics:* Because telemetry, failure forecasts, and offline LLM responses are simulated/deterministic and no real plant trial or live Gemini benchmark was run, **no predictive-maintenance accuracy percentages, downtime-reduction percentages, or live LLM latencies are claimed**.

---

## 11. Verification Screenshot Inventory (`1920×1080`)

All 13 screenshots below were captured live from `http://localhost:3001` on December 28, 2026 (`Page errors: []`) and visually verified:

| # | Screenshot File | Module / State Verified |
| :---: | :--- | :--- |
| 1 | [01-landing-1920.png](../docs/verification/mechathon/01-landing-1920.png) | Public landing exhibit with interactive 3D centrifugal pump and `Volute` selected |
| 2 | [02-login-1920.png](../docs/verification/mechathon/02-login-1920.png) | Operator sign-in portal with local email/password form and pump preview |
| 3 | [03-command-center-1920.png](../docs/verification/mechathon/03-command-center-1920.png) | Command Center (`#overview`) fleet health bars (`E-205` 78%, `P-101` 85%, mean 88%), document activity, and 3D preview |
| 4 | [04-operations-assistant-1920.png](../docs/verification/mechathon/04-operations-assistant-1920.png) | Operations Assistant (`#chat`) live response for `P-101` showing Recommendations, 5-step RCA Flow, Citations, and Evidence drawer |
| 5 | [05-asset-dashboard-telemetry-1920.png](../docs/verification/mechathon/05-asset-dashboard-telemetry-1920.png) | Asset Dashboard (`#dashboard`) for `P-101` showing simulated vibration (`2.1 mm/s`), temp (`45.4 °C`), speed (`1480.5 rpm`), pressure (`11.9 bar`), flow (`245.4 m³/h`), and interactive `Signal.tsx` scope |
| 6 | [06-asset-dashboard-forecast-1920.png](../docs/verification/mechathon/06-asset-dashboard-forecast-1920.png) | Asset Dashboard Forecast tab for `P-101` (`48 d` RUL, `18.5%` / `33.6%` / `68.2%` horizons, 4 SHAP driver bars) |
| 7 | [07-digital-twin-assembled-1920.png](../docs/verification/mechathon/07-digital-twin-assembled-1920.png) | Digital Twin 3D (`#twin/P-101`) assembled centrifugal pump with `Motor` selected and simulation controls (`1480 rpm`, `1.8 mm/s`, `45 °C`) |
| 8 | [08-digital-twin-exploded-thermal-1920.png](../docs/verification/mechathon/08-digital-twin-exploded-thermal-1920.png) | Digital Twin 3D (`#twin/P-101`) exploded assembly with `Bearings` selected and thermal emissive highlight at `85 °C` / `3.5 mm/s` |
| 9 | [09-knowledge-graph-1920.png](../docs/verification/mechathon/09-knowledge-graph-1920.png) | Knowledge Graph (`#graph/P-101`) Network view (21 entities) with `Pump P-101` inspector and connected Neo4j + Document edges |
| 10 | [10-knowledge-graph-traversal-1920.png](../docs/verification/mechathon/10-knowledge-graph-traversal-1920.png) | Knowledge Graph (`#graph/P-101`) active `Trace relationships` playback highlighting `P-101 → Why 1: Bearing Spike → Why 2: Oil Starvation → SOP: Lubrication` |
| 11 | [11-document-intelligence-1920.png](../docs/verification/mechathon/11-document-intelligence-1920.png) | Document Intelligence (`#documents`) inspecting `p101_inspection_test.txt` (`DONE`, `26` fields, `1` linked asset, `6` graph references) |
| 12 | [12-live-event-console-1920.png](../docs/verification/mechathon/12-live-event-console-1920.png) | Live Event Console (`#events`) showing `● Connected` STOMP stream on `/topic/events` |
| 13 | [13-workforce-planning-1920.png](../docs/verification/mechathon/13-workforce-planning-1920.png) | Workforce Planning (`#heatmap`) showing `engineer@tacitiq.com` (`CRITICAL`, `35 yrs`, `4 mo` remaining, `66.7%` risk) and skills matrix |

---

## 12. Feasibility, Viability, and Industrial Impact

- **Practical Deployment Feasibility:** High for software-only deployment (single `docker compose up` stack or split Vercel + Render + managed PostgreSQL/Neo4j/Redis). Requires zero proprietary client plugins—runs in any WebGL-capable browser.
- **Integration Path with Existing Plant Systems:** Clean service abstractions (`AssetService.getTelemetryData()`, `EventListenerService`, STOMP `/topic/events`) allow swapping the simulated telemetry generator with an **Eclipse Milo OPC-UA client**, **MQTT/Sparkplug B edge consumer**, or **TimescaleDB/InfluxDB historian adapter**, and connecting `MaintenanceRecordService` to **SAP PM / IBM Maximo** REST/OData APIs.
- **Scalability & Operational Safety:** Stateless JWT backend scales horizontally behind a load balancer; ShedLock (`shedlock-provider-redis-spring`) is already included in `pom.xml` to coordinate scheduled jobs across replicas once `@SchedulerLock` is added. Strictly read-only/advisory towards machinery, preventing unsafe remote actuation.
- **Commercial & Maintenance Value:** Accelerates fault triage and technician onboarding by unifying fragmented maintenance manuals, historical work orders, LOTO safety checks, and 3D component inspection into one auditable interface.

---

## 13. Limitations and Future Scope

### Current Verified Limitations
1. Telemetry, anomaly triggers, and compliance alerts are simulated in `AssetService`, `AnomalyMonitoringScheduler`, `ComplianceScanScheduler`, and `ComplianceController.getComplianceGaps()`.
2. `FailurePredictionAgent` uses linear heuristics rather than trained ML/survival models; `risk_scores` table is unused.
3. `DocumentParserService.performMockOcr()` mocks image/scanned-PDF OCR; `DocumentChunk` embeddings are not populated during upload, leaving `/api/search` empty.
4. `DigitalTwin3D` renders a single procedural centrifugal pump model (`pumpModel.ts`) driven by local sliders rather than live backend telemetry or CAD/STEP/GLTF assets for compressors/exchangers (`K-201`, `E-205`).
5. `RcaAgent` lacks an offline template fallback when `GEMINI_API_KEY` is absent; `/api/agents/voice-capture` is a mock stub; `KnowledgeLossHeatmap` schedules stay in `localStorage`.

### Future Scope (Clearly Marked as Roadmap)
- **OT/IoT Ingestion:** Live OPC-UA / MQTT Sparkplug B / Modbus TCP edge gateway feeding real vibration/temperature time series into TimescaleDB/PostgreSQL.
- **Robotics & Automated Workcells:** Asset twins for 6-axis articulated robot arms, AGVs/AMRs, and servo drives (joint torque, motor current, cycle-time drift).
- **Real ML & Native OCR:** Train vibration/bearing RUL models (e.g., ONNX/Python microservice), wire `EmbeddingService` + `DocumentChunkRepository` on document upload, and integrate Tesseract or multimodal Vision OCR.
- **CMMS & Enterprise Sync:** Bidirectional SAP PM / IBM Maximo work-order creation and server-persisted knowledge-capture scheduling.

---

## 14. Competition Positioning (Mechathon — Robotics & Automation)

- **Project Subtitle:** *An Autonomous Industrial Knowledge & 3D Digital Twin Brain for Intelligent Fault Triage and Maintenance Automation*
- **Concise Abstract:**
  TacitIQ solves industrial automation's "last-mile cognitive bottleneck": turning fragmented equipment telemetry, maintenance logs, OSHA/API safety rules, and retiring engineers' tribal knowledge into unified, auditable diagnostic decisions. Built on Spring Boot, PostgreSQL (`pgvector`), Neo4j, Redis, Spring AI, and Three.js, TacitIQ connects an interactive 8-part 3D digital twin, multi-hop causal knowledge graph traversal, automated document intelligence, and a context-grounded Operations Assistant into one real-time operations workspace.
- **Problem Statement:** Modern automated plants capture abundant sensor data and PDF procedures, yet maintenance engineers still lose hours cross-referencing isolated SCADA trends, paper SOPs, work orders, and undocumented tribal heuristics while experienced specialists retire.
- **Proposed Solution Summary:** A unified Level 3/4 software automation brain combining real-time STOMP event monitoring, causal Neo4j root-cause graph traversal, automated SOP/LOTO metadata extraction, heuristic predictive risk scoring, and an interactive Three.js 3D equipment twin—deployable with zero external cloud lock-in via deterministic offline AI fallback.
- **Five Strongest Technical Differentiators:**
  1. **True Polyglot Industrial Architecture:** PostgreSQL (`pgvector`) + Neo4j 5.12 + Redis 7 + STOMP WebSockets working cohesively in one verified stack.
  2. **Exploded & Thermal-Mapped 3D Procedural Digital Twin:** Pure Three.js `BufferGeometry` centrifugal pump assembly with raycast part selection, ghost casing, isolation, kinematic RPM/vibration animation, and bearing thermal highlighting.
  3. **Dynamic Document-to-Graph Fusion:** Uploaded SOPs/inspections are parsed asynchronously and dynamically merged onto Neo4j causal paths (`Asset -> Incident -> FailureMode -> Procedure`).
  4. **Zero-Hallucination Grounded Assistant with Deterministic Fallback:** Intent router + live database context builder guarantees structured, cited diagnostics in `<150 ms` even offline without `GEMINI_API_KEY`.
  5. **Workforce Knowledge-Loss Quantification:** Quantifies tacit expertise departure risk alongside mechanical asset risk in the same operational platform.
- **Key Industrial Applications:** Predictive & reliability-centered maintenance (RCM) for rotating machinery (pumps, compressors, motors), OSHA 1910.147 LOTO pre-maintenance compliance verification, technician onboarding via 3D twins, and senior engineer knowledge capture.
- **Strongest Visual Demo Opportunities (Live Pitch Flow):**
  1. **Hero 3D Pump (`01-landing-1920.png`) → Command Center (`03-command-center-1920.png`):** Show fleet health ranking (`P-101` at 85%).
  2. **3D Digital Twin Thermal & Exploded View (`08-digital-twin-exploded-thermal-1920.png`):** Explode `P-101`, crank bearing temperature to `85 °C` and vibration to `3.5 mm/s` to trigger red thermal bearing glow.
  3. **Neo4j Causal Trace (`10-knowledge-graph-traversal-1920.png`):** Click `Trace relationships` on `P-101` to step through `Bearing Spike → Oil Starvation → SOP: Lubrication` linked to `p101_inspection_test.txt`.
  4. **AI Operations Assistant (`04-operations-assistant-1920.png`):** Ask *"Why did Pump P-101 fail?"* and show instant cited root cause + `WO-849204` history + LOTO precautions.

### Anticipated Judge Q&A (Mechanical Engineering & Robotics Judges)
1. **Q: Does TacitIQ connect to real PLCs, OPC-UA servers, or robotic hardware right now?**
   **A:** Not yet—the current system runs on simulated telemetry (`AssetService.getTelemetryData()`), heuristic RUL formulas (`FailurePredictionAgent`), and a client-side Three.js simulation (`DigitalTwin3D`). All sensor ingestion and twin props are isolated behind clean service interfaces specifically so an OPC-UA/MQTT edge adapter can replace the simulator without rewriting the graph, AI, or UI layers.
2. **Q: How accurate is your Remaining Useful Life (RUL) and 30-day failure prediction?**
   **A:** We do not claim empirical ML accuracy because `FailurePredictionAgent` currently implements an analytical heuristic formula based on equipment age, vibration amplitude, and operating temperature rather than a trained model on historical run-to-failure datasets. The UI explicitly labels these as *"Rule-based estimates using generated inputs."*
3. **Q: Why build the 3D pump procedurally in Three.js instead of loading a STEP/GLTF CAD file, and how does it scale to other machines?**
   **A:** Procedural `BufferGeometry` (`pumpModel.ts`) keeps the entire 3D scene chunk at `~509 kB` with zero external CAD server latency and instant per-part raycasting/emissive thermal control across 8 sub-assemblies. For multi-asset factories, `Scene.tsx` can be extended with a `GLTFLoader` registry keyed by `asset.oemModel` or `digitalTwinId`.
4. **Q: What happens in a factory floor environment if cloud internet or the Gemini API goes down?**
   **A:** TacitIQ continues operating seamlessly. `KnowledgeAgent` automatically routes queries through `QueryRouter` → `ContextBuilder` → `PromptBuilder.renderOfflineResponse()`, answering directly from local PostgreSQL and Neo4j data in under `150 ms`.
5. **Q: How does TacitIQ ensure safety—could an AI hallucination trigger an unsafe maintenance action?**
   **A:** TacitIQ has zero write-back or control loops to physical actuators. Every diagnostic response includes explicit source citations, `OSHA 1910.147` LOTO reminders for Class A equipment, and UI provenance disclaimers requiring human verification against authoritative plant records.

---

## 15. Source-Code & Documentation Reference Index

| Area | Key Verified Files |
| :--- | :--- |
| **Root & Deployment** | [README.md](../README.md), [docker-compose.yml](../docker-compose.yml), [render.yaml](../render.yaml), [.env.example](../.env.example) |
| **Backend Core & Config** | [pom.xml](../backend/pom.xml), [TacitIqApplication.java](../backend/src/main/java/com/tacitiq/TacitIqApplication.java), [application.yml](../backend/src/main/resources/application.yml), [DatabaseConfig.java](../backend/src/main/java/com/tacitiq/core/config/DatabaseConfig.java), [WebSocketConfig.java](../backend/src/main/java/com/tacitiq/core/config/WebSocketConfig.java), [EventListenerService.java](../backend/src/main/java/com/tacitiq/core/config/EventListenerService.java) |
| **Security & Schedulers** | [WebSecurityConfig.java](../backend/src/main/java/com/tacitiq/core/security/WebSecurityConfig.java), [JwtTokenUtil.java](../backend/src/main/java/com/tacitiq/core/security/JwtTokenUtil.java), [AuthController.java](../backend/src/main/java/com/tacitiq/modules/auth/controller/AuthController.java), [AnomalyMonitoringScheduler.java](../backend/src/main/java/com/tacitiq/core/scheduler/AnomalyMonitoringScheduler.java), [ComplianceScanScheduler.java](../backend/src/main/java/com/tacitiq/core/scheduler/ComplianceScanScheduler.java) |
| **DB Schema & Migrations** | [V1__init_schema.sql](../backend/src/main/resources/db/migration/V1__init_schema.sql), [V2__seed_data.sql](../backend/src/main/resources/db/migration/V2__seed_data.sql), [V3__add_document_metadata.sql](../backend/src/main/resources/db/migration/V3__add_document_metadata.sql), [V4__add_oauth_fields.sql](../backend/src/main/resources/db/migration/V4__add_oauth_fields.sql), [V5__update_seeded_user_names.sql](../backend/src/main/resources/db/migration/V5__update_seeded_user_names.sql) |
| **AI & Agents** | [AgentController.java](../backend/src/main/java/com/tacitiq/modules/ai/controller/AgentController.java), [KnowledgeAgent.java](../backend/src/main/java/com/tacitiq/modules/ai/agent/KnowledgeAgent.java), [FailurePredictionAgent.java](../backend/src/main/java/com/tacitiq/modules/ai/agent/FailurePredictionAgent.java), [RecommendationAgent.java](../backend/src/main/java/com/tacitiq/modules/ai/agent/RecommendationAgent.java), [KnowledgeLossAgent.java](../backend/src/main/java/com/tacitiq/modules/ai/agent/KnowledgeLossAgent.java), [RcaAgent.java](../backend/src/main/java/com/tacitiq/modules/ai/agent/RcaAgent.java), [ComplianceAgent.java](../backend/src/main/java/com/tacitiq/modules/ai/agent/ComplianceAgent.java), [QueryRouter.java](../backend/src/main/java/com/tacitiq/modules/ai/service/QueryRouter.java), [ContextBuilder.java](../backend/src/main/java/com/tacitiq/modules/ai/service/ContextBuilder.java), [PromptBuilder.java](../backend/src/main/java/com/tacitiq/modules/ai/service/PromptBuilder.java), [EmbeddingService.java](../backend/src/main/java/com/tacitiq/modules/ai/service/EmbeddingService.java) |
| **Domain Modules** | [AssetService.java](../backend/src/main/java/com/tacitiq/modules/asset/service/AssetService.java), [DocumentService.java](../backend/src/main/java/com/tacitiq/modules/document/service/DocumentService.java), [DocumentParserService.java](../backend/src/main/java/com/tacitiq/modules/document/service/DocumentParserService.java), [GraphService.java](../backend/src/main/java/com/tacitiq/modules/graph/service/GraphService.java), [GraphDataSeeder.java](../backend/src/main/java/com/tacitiq/modules/graph/service/GraphDataSeeder.java), [DashboardController.java](../backend/src/main/java/com/tacitiq/modules/dashboard/controller/DashboardController.java), [SearchController.java](../backend/src/main/java/com/tacitiq/modules/search/controller/SearchController.java), [ComplianceController.java](../backend/src/main/java/com/tacitiq/modules/compliance/controller/ComplianceController.java) |
| **Frontend Shell & Modules** | [package.json](../frontend/package.json), [App.tsx](../frontend/src/App.tsx), [Workspace.tsx](../frontend/src/Workspace.tsx), [Overview.tsx](../frontend/src/components/Overview.tsx), [ChatInterface.tsx](../frontend/src/components/ChatInterface.tsx), [AssetDashboard.tsx](../frontend/src/components/AssetDashboard.tsx), [Signal.tsx](../frontend/src/components/Signal.tsx), [DigitalTwin3D.tsx](../frontend/src/components/DigitalTwin3D.tsx), [Scene.tsx](../frontend/src/components/Scene.tsx), [pumpModel.ts](../frontend/src/components/pumpModel.ts), [GraphVisualizer.tsx](../frontend/src/components/GraphVisualizer.tsx), [DocumentIntelligence.tsx](../frontend/src/components/DocumentIntelligence.tsx), [LiveEventFeed.tsx](../frontend/src/components/LiveEventFeed.tsx), [KnowledgeLossHeatmap.tsx](../frontend/src/components/KnowledgeLossHeatmap.tsx) |
| **Tests** | [TacitIqApplicationTests.java](../backend/src/test/java/com/tacitiq/TacitIqApplicationTests.java), [experience.spec.mjs](../frontend/tests/experience.spec.mjs), [journey.spec.mjs](../frontend/tests/journey.spec.mjs), [motion.spec.mjs](../frontend/tests/motion.spec.mjs), [shell.spec.mjs](../frontend/tests/shell.spec.mjs), [budget.mjs](../frontend/tests/budget.mjs) |
