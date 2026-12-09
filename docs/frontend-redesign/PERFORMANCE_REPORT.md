# Precision Industrial · Production measurements

ESLint, TypeScript, the Vite production build and the existing JavaScript budget passed. No package or budget changes were needed. Raw file sizes are in bytes.

| Output | Midnight | Precision |
| --- | ---: | ---: |
| Entry JavaScript | 178,217 | 180,404 |
| All JavaScript | 1,293,645 | 1,321,453 |
| CSS | 23,454 | 45,839 |
| Complete dist | 1,610,955 | 1,661,148 |
| Deferred scene | 507,304 | 507,304 |

The entry grew by 2,187 bytes. Most new styling is in the shared Precision stylesheet. Vite continues to flag the scene above its 500 kB warning threshold. The repository limits remain 200,000 entry bytes, 1,350,000 total JavaScript bytes and 530,000 per chunk. Analytics (390,199 bytes) and Markdown chat (165,442 bytes) remain separate.

## Local landing measurements

One fresh Chromium context per viewport, Vite production preview on loopback, software WebGL, no network throttling and external HTTPS requests blocked. Browser paint entries gave the following results.

| Viewport | First paint | First contentful paint | Scene requested on entry |
| --- | ---: | ---: | --- |
| 390×844 | 104 ms | 328 ms | No |
| 1366×768 | 80 ms | 272 ms | Yes |

The phone poster and desktop scene checks completed at 945 ms and 4,812 ms respectively, including a deliberate 400 ms observation delay. These single local samples do not predict field performance or establish a timing improvement over the previous release. Desktop 3D initialization remains the main startup cost. Mobile loads the scene on demand.

The model renderer and its resource cleanup are unchanged. The graph measures its viewport, counts degrees once per render and limits traversal. The document reader bounds polling. The event client deactivates on unmount. No extended memory soak or physical GPU benchmark was performed.

---

## Earlier Midnight release (historical)

# Production measurements

Raw bytes from the local Vite outputs, before compression.

| Measure | Phase 0 | Phase 1 | Midnight |
|---|---:|---:|---:|
| Entry JavaScript | 1,298,628 | 182,545 | 178,217 |
| All JavaScript | 1,298,628 | 1,300,709 | 1,293,645 |
| CSS | 42,484 | about 48,710 | 23,454 |
| Complete dist | unrecorded | 1,569,435 | 1,610,955 |

The entry decreased 2.4% from Phase 1 and 86.3% from Phase 0. Desktop landing immediately requests the 507,304-byte scene, bringing its first two JS requests to 685,521 bytes. Mobile landing and sign-in use a 74,707-byte JPEG preview. Mobile loads the scene on request. The larger dist includes the preview and local fonts. Vite warns about the scene exceeding 500 kB. The warning remains visible.

The other substantial deferred chunks are fleet analytics at about 389 kB and Markdown chat at 163 kB. Graph exploration is about 10 kB. The scene reuses geometries and materials, caps pixel density, supports lower rendering quality, skips unchanged static frames, stops drawing offscreen and disposes GPU resources on unmount.

## Browser observations

One fresh Chromium context per route against the loopback production preview, software WebGL, external Google scripts blocked. No throttling or Lighthouse. These are individual observations under concurrent local work. First contentful paint does not measure completed 3D rendering.

| Route | Viewport | DOM content loaded | First contentful paint | Observed JS |
|---|---|---:|---:|---|
| Landing | 390 × 900 | 1,318 ms | 1,536 ms | Entry |
| Login | 1440 × 900 | 99 ms | 248 ms | Entry |
| Landing | 1440 × 900 | 99 ms | 292 ms | Entry and scene |

No comparable earlier runtime timings or hardware frame rates were recorded. Run npm.cmd run budget after the production build. The raw ceilings are 200,000 bytes for entry, 530,000 per chunk and 1,350,000 overall.
