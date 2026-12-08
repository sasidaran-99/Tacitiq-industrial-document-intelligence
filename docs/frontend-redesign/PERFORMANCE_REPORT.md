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
