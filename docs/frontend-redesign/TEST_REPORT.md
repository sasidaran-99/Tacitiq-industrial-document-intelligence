# Phase 2 verification · 09 December 2026

Lint, TypeScript, the production build and the unchanged bundle budget passed. The app returned HTTP 200 on port 3001. Backend health reported UP for the database, Neo4j and Redis. Chromium decoded all 60 main before-and-after image placements and eight additional comparison images in the report. All interaction links resolved.

## Browser coverage

All eight Playwright cases passed across bounded runs in Chromium with software WebGL. The default fixture run passed six cases and skipped the two opt-in live checks. The real upload and visual matrix each passed separately. There is no separate frontend unit or component runner in package.json. Browser tests exercise the rendered components. Backend code was unchanged and backend tests were outside this frontend run.

The live matrix covered landing, authentication, Command Center and all seven modules at 1920×1080, 1440×900, 1366×768, 1280×720, 1024×768, 768×1024, 390×844 and 360×800. No measured page or panel overflow and no uncaught page errors were reported in the final pass. [Compare captures](precision/VISUAL_QA.html). The 52 revised PNGs include representative screens, rail states and interaction details. The 11 local baseline PNGs include the exploded model.

## Additional review

Seven browser cases passed in the follow-up run. The persistent upload case was deliberately skipped because the earlier live run already verified delivery. The matrix exercised keyboard selection from graph search, register collapse with time range retention, and forecast display. An additional check selected equipment at 360 px and measured the three reading baselines at all eight sizes. The values aligned at every size after correcting the wrapped mobile label. The comparison includes four screenshots from the first Precision pass for the two revised modules.

## Interaction checks

- Sign-in, logout, module mounting, compact navigation persistence, mobile drawer, keyboard palette, focus return, high contrast, loading, retry and failure states passed.
- A fixture deliberately selected the second asset and document. It checked overview → asset → twin → asset → graph → asset → assistant, document → graph → document, and an injected STOMP event → matching equipment. It checked independent reader scrolling, phone ellipsis and the requested equipment in the composer. The assistant conversation survived module navigation.
- Live checks exercised assistant evidence, asset selection, temperature and time range, graph filtering, search, zoom, fit, traversal, scheduling and event display pause. Fixture coverage included unsupported uploads, processing transitions, disconnected stream feedback and locally persisted scheduling.
- One live text upload, `TacitIQ_UI_verification_1796778925258.txt`, reached DONE and delivered the matching DocumentProcessed message. [Inspect the event](precision/after/event-inspection.png). The test record remains in the local library. The old pending record was preserved.
- The twin checks exercised preset cameras, component selection, transparency, separation and reassembly, isolation, bearing heat, all three inputs, play, pause, reset, low power, expanded view and the mobile tabs. A separate pointer check picked the volute directly, changed the camera direction by dragging, moved the projected annotation with wheel zoom and right-drag pan, and restored the initial direction with reset. Scene and pump model files match the previous release.

## Reproduction and limits

Run `npm test` from frontend with a compatible Playwright Chromium installation or CHROMIUM_PATH. For live checks set TACITIQ_TEST_EMAIL and TACITIQ_TEST_PASSWORD locally. CAPTURE=1 writes screenshots. TEST_UPLOAD=1 creates a persistent test document. Use a separate output directory for each run.

Initial checks encountered offline development containers, a stale KPI selector, a palette timing race and a software-rendering click timeout. The services were restored, selectors synchronized with visible results and twin actions given a bounded timeout. The final matrix passed in 2.3 minutes. Tests use explicit waits and do not require an idle WebSocket.

This is Chromium viewport coverage with keyboard checks. Physical touch devices, other engines, a formal accessibility audit, external Google authentication, native OCR and external model quality remain unverified.

---

## Earlier Midnight release (historical)

# Verification · 8 December 2026

| Gate | Observed result |
|---|---|
| Frontend lint | Passed with zero warnings |
| TypeScript and Vite production build | Passed. Vite warned about the deferred 507 kB scene |
| npm.cmd run budget | Passed all three raw JS ceilings |
| Default Chromium suite | 5 passed, 2 opt-in integration cases skipped |
| Chromium with local credentials and upload enabled | 7 passed in 2.8 minutes. This includes fixture cases |
| Repeated visual matrix after improving capture readiness and query specificity | Passed in 1.6 minutes |
| Spring test and package | Offline Maven build succeeded, one existing context test passed |
| Running services | Frontend served the app on 3001. Spring health returned UP on 8090 |
| Visual comparison | All 40 referenced images decoded in Chromium |

## Browser scope

The matrix exercised landing, login, overview and all seven modules at 1920×1080, 1440×900, 1280×720, 1024×768, 768×1024, 390×844 and 360×800. No uncaught page errors or horizontal overflow were detected in the measured page, shell, panel and workspace containers. Screenshots in midnight/ include desktop, mobile and selected interactions. Review found and corrected initial pump clipping, mobile graph scale, premature captures and heavy rendering during sign-in.

Coverage includes signed-out gating, login and logout, hash history, compact persistence, drawer focus restoration, palette filtering, record navigation, contrast persistence, waiting and failure states, retry, Markdown evidence, invalid upload rejection, processing changes, asset and chart selection, graph inspection and traversal, component selection, explosion, camera actions, scheduling persistence, broker disconnect, pause and actual delivery. Tests use bounded waits. The matrix used local JWT, existing seed records and software WebGL. Some cases deliberately intercept requests.

This is not a WCAG certification. No screen reader, physical phone, alternative browser engine, external identity provider, real AI provider or instrumented hardware GPU benchmark was tested. The comparison covers representative states. It cannot guarantee every user dataset fits.

## Upload regression

The first verification file, TacitIQ_UI_verification_1796720077144.txt, remained PENDING despite a processed event. After the [transaction correction](API_CONTRACT_MATRIX.md), TacitIQ_UI_verification_1796736520158.txt reached DONE with one chunk. A second browser page observed the matching broker payload. A separate authenticated API read confirmed both stored states and the original two DONE records. Both verification files remain in the local library. Neither existing records nor the failed record were manually rewritten.

## Reproduce

From frontend, install locked dependencies and a Playwright Chromium browser or point CHROMIUM_PATH at a compatible executable. Reuse the running local services. Run npm.cmd run lint, npm.cmd run build, npm.cmd run budget and npm.cmd test. TEST_URL defaults to http://localhost:3001. Set TACITIQ_TEST_EMAIL and TACITIQ_TEST_PASSWORD through the process environment to exercise local authentication. TEST_UPLOAD=1 explicitly writes one verification document. CAPTURE=1 refreshes review images. Use only local test data. The default suite uses REST fixtures and can still open the configured event console.

The backend was built from the current pom and sources in an ignored staging directory to avoid locking the running jar. Maven ran test and package with the repository test profile. The tested jar replaced the isolated runtime artifact. The prior jar is retained locally under backend/target/midnight-verification/previous.jar.
