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
