# Phase 1 verification · 8 December 2026

| Check | Result |
|---|---|
| npm.cmd run lint | Passed with zero warnings |
| npm.cmd run build | TypeScript and Vite production build passed |
| Playwright with REST fixtures | 3 passed in 14.2 seconds |
| Playwright with local JWT and running Spring backend | 3 passed in 21.4 seconds, including an intentionally intercepted dashboard 503 |
| Backend health | UP on port 8090 at inspection |
| Responsive shell | Passed width and navigation assertions at 1920×1080, 1440×900, 1280×720, 1024×768, 768×1024, 390×844 and 360×800 |

Chromium exercised the signed-out boundary, login, summary availability, all seven module mounts, compact persistence, search filtering and empty state, keyboard navigation, browser Back, Escape focus restoration, account access, logout and unavailable API state. Initial runs exposed a font import error, drawer focus loss, a logout navigation race and an overly broad REST fixture matcher. Corrected these and reran. Ten [screenshots](phase-1/) were inspected. At 390 px the main area now measures 390 px, up from 134 px.

## Reproduce

From frontend install locked dependencies with npm.cmd ci and Chromium with npx.cmd playwright install chromium, or set CHROMIUM_PATH to an installed executable. Run the app on port 3001 and use npm.cmd test. Set TEST_URL for another local origin. The default suite intercepts REST. For live verification provide TACITIQ_TEST_EMAIL and TACITIQ_TEST_PASSWORD through the process environment. CAPTURE=1 refreshes review images. Use a local test account. Google scripts are blocked in these tests.

These are shell checks against the Vite dev server. Module mounts do not establish correctness of every internal workflow. Upload completion, STOMP delivery, external OAuth, AI quality, full accessibility and cross-browser coverage were outside this gate. Phase 0 evidence remains separate.
