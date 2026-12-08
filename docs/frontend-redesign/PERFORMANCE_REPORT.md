# Phase 1 production measurements

Compared the existing Phase 0 dist assets before edits with the final Vite production output. Sizes below are raw bytes on disk.

| Asset | Phase 0 | Phase 1 |
|---|---:|---:|
| Initial JavaScript entry | 1,298,628 | 182,545 |
| All JavaScript | 1,298,628 | 1,300,709 |
| CSS | 42,484 | about 48,710 |

The entry is **85.9% smaller**. The authenticated assistant additionally loads its 177,229-byte chunk and small shared helpers. Total emitted JS grew by 2,081 bytes. The complete new dist occupies 1,569,435 bytes including local font subsets. Vite reports 57.14 kB gzip for the entry.

| Deferred module | Bytes |
|---|---:|
| Digital twin | 467,013 |
| Asset dashboard | 393,771 |
| Assistant | 177,229 |
| Event console | 28,130 |
| Documents | 26,360 |
| Workforce | 12,810 |
| Graph | 10,585 |

Three.js and chart code previously shipped at startup even though only one view mounted. Lazy imports defer parsing and evaluation. The twin now tracks its container and disconnects the observer on unmount. Graph layout, continuous WebGL rendering, chat ticker renders and polling remain profiling targets. No comparable runtime traces, frame rates, network timings or Lighthouse scores were collected.
