# Frontend dependency review

The baseline at 3e9297b had 18 affected development packages (two critical, five high and eleven moderate). npm counts dependent packages as well as packages with their own advisories. Both the complete and production-only audits returned zero findings after the update. Production package versions stayed unchanged.

## Exposure by dependency

|Package|Before|After|Applicability|
|---|---|---|---|
|vite|5.4.21|6.4.6|The development server is relevant on developer machines, especially when exposed to a network. Path handling, source maps, middleware and the Windows editor launcher are outside the static Nginx deployment.|
|cross-spawn|7.0.6|7.1.2|ESLint pulls this in on Windows. Command and argument handling matter for development and CI. No production path from an HTTP request to this tool was found.|
|esbuild|0.21.5|0.25.12|Vite uses the transformer. The project does not directly start the esbuild development server affected by the cross-origin issue.|
|minimatch|3.1.5, 9.0.9|11.0.31, 3.1.5|The TypeScript parser processes project globs. The upgrade replaces vulnerable 9.x. ESLint also uses an unaffected 3.x line.|
|brace-expansion|1.1.16, 2.1.2|1.1.22, 5.1.6|Nested or large patterns could exhaust resources during linting. Treat contributed glob patterns as untrusted.|
|baseline-browser-mapping|2.10.43|2.11.46|Invalid browser target input could terminate the build. Inputs come from tooling configuration.|
|browserslist|4.28.6|4.30.0|Build tooling reads compatibility queries and statistics. Repeated or malformed inputs can affect memory and parsing.|
|js-yaml|4.3.0|4.3.3|ESLint can parse YAML configuration. Untrusted merge and collection structures present a resource risk in tooling.|
|nanoid|3.3.16|3.3.20|PostCSS uses ID generation. No direct zero-length custom generator call was found in the application.|
|postcss|8.5.19|8.5.23|CSS source-map handling affects build inputs. Uploaded industrial records are outside the CSS pipeline.|
|postcss-selector-parser|6.1.4|6.1.6|Tailwind and nested CSS processing parse selectors. Pathological selectors can stall builds.|
|semver|6.3.1, 7.8.5|6.3.2, 7.8.6|Babel and TypeScript tooling parse version ranges. Both affected major lines required updates.|
|source-map-js|1.2.1|1.3.0|Malformed indexed maps can stall source-map processing during builds.|

The five remaining entries were indirect findings in the @typescript-eslint family (eslint-plugin, parser, type-utils, typescript-estree, utils). Upgrading the plugin and parser together from 7.18.0 to 8.79.0 resolves their shared dependency chain while retaining ESLint 8.57.1 and TypeScript 5.9.3. ESLint 8 remains deprecated. Plan its migration separately.

## Regression results

A clean install passed npm ls, ESLint with zero warnings, TypeScript, production build and the bundle budget (175,450 entry bytes and 992,729 total JavaScript bytes). Vite issued its chunk size warning. No budget limits were changed.

All 14 Playwright cases passed in 4.3 minutes. The isolated harness used port 13031 in place of 13001 in the test copy and wrapper to keep the existing rehearsal untouched. The offline P-897 investigation returned the expected document and measurement references, withheld the unsupported serial number and persisted the review. Live Gemini verification remains pending.

## Recheck from frontend

~~~sh
npm ci
npm ls --all
npm audit --include=dev
npm audit --omit=dev
npm run lint
npx tsc --noEmit
npm run build
npm run budget
~~~

Use the isolated [browser rehearsal](DEMO.md) for authenticated workflows. Keep Vite on loopback. Run the audits again when the lockfile changes or new advisories appear.

## Individual advisories from the baseline

- vite | [Vite Vulnerable to Path Traversal in Optimized Deps `.map` Handling](https://github.com/advisories/GHSA-4w7w-66w2-5vf9)
- vite | [launch-editor: NTLMv2 hash disclosure via UNC path handling on Windows](https://github.com/advisories/GHSA-v6wh-96g9-6wx3)
- vite | [launch-editor: escapeCmdArgs() omits % escaping on Windows](https://github.com/advisories/GHSA-698v-4r3x-3vcv)
- vite | [launch-editor: Editor CLI flag misinterpretation causing arbitrary command execution for some editors](https://github.com/advisories/GHSA-r825-w8mm-5pxw)
- vite | [launch-editor: `fs.existsSync()` existence check can be bypassed on Windows](https://github.com/advisories/GHSA-587h-7wmj-h5pm)
- vite | [Vite: Cross origin script execution through Vite custom middleware](https://github.com/advisories/GHSA-9jrq-w75r-8gcw)
- vite | [Vite: Files outside `server.fs.allow` could be served when project paths match system paths on non-Windows machine](https://github.com/advisories/GHSA-rq7h-c2jc-7f22)
- vite | [vite: `server.fs.deny` bypass on Windows alternate paths](https://github.com/advisories/GHSA-fx2h-pf6j-xcff)
- vite | [Vite: Network-exposed development server permits remote code execution](https://github.com/advisories/GHSA-p4f5-76q4-ffq7)
- cross-spawn | [cross-spawn: Command injection on Windows when spawning batch files](https://github.com/advisories/GHSA-ghv9-86vm-4v8m)
- cross-spawn | [cross-spawn: Argument injection on Windows via backslashes before a double quote](https://github.com/advisories/GHSA-m6qr-m48x-3xhh)
- cross-spawn | [cross-spawn: Command injection on Windows when the command is not a plain program name or path](https://github.com/advisories/GHSA-w3gc-668g-rf8f)
- esbuild | [esbuild enables any website to send any requests to the development server and read the response](https://github.com/advisories/GHSA-67mh-4wv8-2f99)
- minimatch | [minimatch has potential denial of service via globparts amplification](https://github.com/advisories/GHSA-g3hv-75wg-m249)
- minimatch | [minimatch: minimatch.escape() output matches more or less than the literal input](https://github.com/advisories/GHSA-c859-jr93-m5j4)
- brace-expansion | [brace-expansion: DoS via unbounded expansion length causing an out-of-memory process crash](https://github.com/advisories/GHSA-mh99-v99m-4gvg)
- brace-expansion | [brace-expansion: DoS via unbounded intermediate arrays, bypassing the CVE-2026-14257 mitigation](https://github.com/advisories/GHSA-rgw5-rvv9-x895)
- brace-expansion | [brace-expansion: Quadratic-time expansion of the `{a},b}` rewrite causes CPU denial of service](https://github.com/advisories/GHSA-q2hr-2g5m-vwhr)
- brace-expansion | [brace-expansion: DoS via uncontrolled recursion on nested brace groups causing stack exhaustion](https://github.com/advisories/GHSA-qhr7-859c-m2p7)
- brace-expansion | [brace-expansion: DoS via uncontrolled recursion in parseCommaParts causing stack exhaustion](https://github.com/advisories/GHSA-6j4f-fj2g-mc7p)
- baseline-browser-mapping | [baseline-browser-mapping process termination on invalid input causes denial of service](https://github.com/advisories/GHSA-w5vr-8v7q-w6rv)
- browserslist | [Browserslist: Unbounded memory growth (no cache eviction) via distinct query results, leading to eventual OOM](https://github.com/advisories/GHSA-c83g-rgw3-j3cx)
- browserslist | [Browserslist: Uncaught crash / prototype write via untrusted browserslist-stats.json custom stats (normalizeStats)](https://github.com/advisories/GHSA-73wf-gq98-2v4g)
- js-yaml | [JS-YAML: Quadratic CPU consumption in !!omap resolution (3.x and 4.x) â€” CVE-2026-59870 fix not backported](https://github.com/advisories/GHSA-5p4m-2wfm-xmqj)
- js-yaml | [js-yaml: maxTotalMergeKeys does not limit CPU use for empty merge sources](https://github.com/advisories/GHSA-2883-xcg3-v3hh)
- js-yaml | [js-yaml: Uncontrolled Resource Consumption](https://github.com/advisories/GHSA-2xrw-5p2q-h55j)
- nanoid | [nanoid: custom generators can loop indefinitely when size is zero](https://github.com/advisories/GHSA-2v37-7h3g-55p8)
- postcss | [PostCSS: incomplete fix of GHSA-6g55-p6wh-862q â€” attacker-controlled sourceMappingURL reads arbitrary .map files when `from` is unset](https://github.com/advisories/GHSA-fxqj-rqcc-2cmp)
- postcss-selector-parser | [PostCSS: Quadratic complexity in flat selector parsing allows CPU exhaustion](https://github.com/advisories/GHSA-rj75-hqrm-r3gf)
- postcss-selector-parser | [postcss-selector-parser: Quadratic complexity in selector parsing allows CPU exhaustion](https://github.com/advisories/GHSA-67xj-gfww-g738)
- semver | [node-semver has Regular Expression Denial of Service (ReDoS) in range parsing](https://github.com/advisories/GHSA-rfgr-cjwv-66j6)
- source-map-js | [source-map-js allows event-loop denial of service through indexed source-map section offsets](https://github.com/advisories/GHSA-68fv-2mgg-jv7q)
