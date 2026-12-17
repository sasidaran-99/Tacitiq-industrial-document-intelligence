# TacitIQ · Intelligence in Motion

[Visual review](VISUAL_QA.html) · [Desktop](full.png) · [Mobile](mobile-full.png) · [Open local site](http://localhost:3001)

17 December 2026 · Branch `frontend/tacitiq-experience-redesign`. Baseline `9320a13`, original captures `659a34d`, implementation `4fa3cd3`. This report accompanies the browser tests and final capture commit.

## Design and interaction

One investigation connects the page. A vibration observation on P-101 gives the visitor a reason to follow a maintenance note, look inside the assembly and ask a colleague about the last repair. Dark backgrounds isolate the existing blue pump. Cyan marks the active evidence, a paper-colored report separates the original note from its interpretation, and a serif quotation distinguishes the operator's voice.

1. **Equipment study.** Orbit the original centrifugal pump, choose a projected marker or use the eight-part selector. Inspect the selected component, separate the assembly or reset the view. On a fresh phone visit, activate 3D on demand.
2. **Fragmented records.** Six paths converge on one asset as the visitor scrolls. The chapter links and progress indicator track the investigation.
3. **Document intelligence.** Step through source, identification, extraction and connection. Highlighted text anchors the example to the report.
4. **Relationships.** Select a graph node, advance along the path or replay it. A possible cause remains a hypothesis.
5. **Digital Twin.** Scroll through assembly, drive, support, explosion, interior and reassembly. Camera movement and part separation follow the inspection. Manual controls take over until guided scroll is resumed. Small screens and reduced motion use direct controls.
6. **Condition.** Switch among vibration, temperature, speed, pressure and flow. Move the sample slider to compare readings.
7. **Assistant and workforce.** Play, pause, step through or replay the scripted response, then switch between three interview perspectives.
8. **Product and architecture.** Select among eight module previews, inspect the service diagram and enter the existing sign-in flow from Open workspace or Sign in.

The public examples are illustrative. The assistant does not send prompts and the chart does not read live sensors. The authenticated workspace retains its own data and actions. The public view mounts at most one active 3D scene. If WebGL is unavailable the poster and part descriptions remain available, with spatial controls disabled.

## Visual review

The comparison uses captures from the local pre-change revision because no separate reference images were available. Chromium screenshots cover 1920 × 1080, 1440 × 900, 1366 × 768, 1280 × 720, 1024 × 768, 768 × 1024, 390 × 844 and 360 × 800. No horizontal overflow was detected in the measured public containers. The desktop actions fit at 720px high. On a narrow phone the chapter labels wrap onto two rows and the inspection details sit below the model. The full-page views use reduced motion so the sticky inspection sequence occupies a single frame. Chromium cleared the WebGL layer during full-page capture. The desktop overview freezes the visible scene using a viewport screenshot of that element at its original size. The standalone hero and inspection images use normal viewport screenshots. See the separate assembled and exploded captures for the active tour.

Review changes included a more opaque sticky header, wrapping mobile navigation, clearer component markers in the exploded view, and immediate story loading for incoming chapter links. The gallery includes both a fresh mobile visit and resized active WebGL sessions.

## Production comparison

| Metric | Baseline | New |
| --- | ---: | ---: |
| Entry JS, bytes | 180,412 | 175,138 |
| All JS, bytes | 1,325,027 | 1,349,468 |
| Lazy scene, bytes | 507,304 | 508,942 |
| Entire dist, bytes | 1,667,336 | 1,711,730 |
| Phone first paint / first contentful paint, ms | 624 / 1,036 | 216 / 428 |
| Desktop first paint / first contentful paint, ms | 1,872 / 2,164 | 56 / 116 |

One local Vite preview navigation per build and size, Chromium with software WebGL, HTTPS requests blocked. Timings vary with host load and caching. They do not establish a repeatable speedup. The phone had no scene request at the observation point in either run. The desktop scene check, including a 400 ms wait after the axis appeared, finished at 6,643 ms before and 6,612 ms after. This checks initialization and does not measure GPU presentation. The scene still exceeds Vite’s 500 kB warning threshold. The unchanged total JS budget has **532 bytes** remaining. Further features should account for this constraint.

## Files

- `frontend/src/Public.tsx` loads the public experience separately from sign-in.
- `frontend/src/components/Scene.tsx` adds optional camera, lighting, selection and projection behavior for the public exhibit. Pump geometry in `pumpModel.ts` and backend files are unchanged.
- `frontend/src/motion/` contains navigation and loading in `Landing.tsx`, the model tour in `Exhibit.tsx`, extraction and graph interactions in `Evidence.tsx`, the remaining chapters in `Story.tsx` and responsive rules in `motion.css`.
- `frontend/tests/shell.spec.mjs` selects the exact sign-in link after logout. `frontend/tests/experience.spec.mjs` follows the revised sign-in and mobile 3D path. `frontend/tests/motion.spec.mjs` covers the new chapters, screen sizes and fallbacks.
- `docs/frontend-redesign/motion/` contains the original and current PNGs, offline HTML gallery and these notes.

## Verification

From `frontend`, run `npm run lint`, `npm run build` (TypeScript followed by Vite), and `npm run budget`. All passed. With the development server on port 3001, run `npm test -- motion.spec.mjs` for the three public tests. All passed. Set `MOTION_CAPTURE=1` only to refresh the gallery. Browser coverage used Chromium with SwiftShader and emulated viewport sizes. Physical devices, Safari and Firefox remain unverified.

The workspace suite (`experience.spec.mjs` and `shell.spec.mjs`) passed seven checks across the initial run and targeted rerun. Two original checks needed adjustments for the new navigation and software rendering latency. The live matrix exercised sign-in, eight authenticated modules and Digital Twin interactions with no reported overflow or page errors. The opt-in persistent upload and broker test was skipped. Fixture upload coverage ran. Live checks use the local development account through `TACITIQ_TEST_EMAIL` and `TACITIQ_TEST_PASSWORD`.
