# Solid Time redesign — R0 baseline record

**Date:** 2026-11-29 · **Branch:** `redesign/r0-baseline` (from `redesign/solid-time`, from `main`)
**Baseline commit:** `git rev-parse HEAD` → `d5b3b7cd5cb09cf9a574b3b808c6ca929367f793` (matches the redesign spec; statements about current behaviour were not re-derived).
**Spec:** [`TRACEFLOW_REDESIGN_MASTER_PROMPT.md`](../specs/TRACEFLOW_REDESIGN_MASTER_PROMPT.md) §1.3, §16, §23 (R0), Appendix A
**Machine:** macOS arm64 developer laptop (10 CPU), Node v24.11.1 (CI uses Node 26 from `.nvmrc`), pnpm 9.15.9, Docker via Colima. Local stack: trace-api, PostgreSQL 18.7, Collector and demo services from `compose.yaml` with an uncommitted local override that mounts host-built Linux binaries (Docker builds on this machine cannot fetch Go modules; recorded since M2). The web app was served from the production standalone build (`e2e/serve.sh`), not from the web container.

No visual or behavioural change was made in R0.

## 1. Appendix A commands

| Command | Result | Status |
|---|---|---|
| `git rev-parse HEAD` | `d5b3b7c…` | PASS |
| `pnpm install --frozen-lockfile` | exit 0 | PASS |
| `pnpm -C apps/web gen:api && git diff --exit-code apps/web/src/lib/api/generated` | exit 0, no diff | PASS |
| `pnpm -C apps/web lint` | exit 0, no warnings | PASS |
| `pnpm -C apps/web typecheck` | exit 0 | PASS |
| `pnpm -C apps/web test` | 19 files passed, 1 skipped; 98 tests passed, 8 skipped. The skipped file is the auth integration suite: it needs `TRACEFLOW_TEST_AUTH_DATABASE_URL`, which CI provides (`TRACEFLOW_REQUIRE_AUTH_DB=1` makes it mandatory there). Last CI run on `d5b3b7c` (45580607096) ran it green | PASS (auth suite locally NOT TESTED) |
| `pnpm -C apps/web build` | exit 0; 20 routes dynamic (`ƒ`), `/_not-found` static (`○`) | PASS |
| `scripts/readme-quickstart.sh` | not run locally (Docker image builds fail on this machine); CI `compose-smoke` ran it green on `d5b3b7c` | NOT TESTED locally |
| `docker compose run --rm load` / live traffic | stack up with the `traffic` service generating the five scenarios every 15 s | PASS |
| `pnpm -C apps/web exec playwright install chromium` | Chromium headless shell 1255 (the local browser cache had been cleared; the first e2e attempt failed only with "Executable doesn't exist") | PASS |
| `TRACE_API_URL=http://127.0.0.1:18080 pnpm -C apps/web test:e2e` | **93 passed (47.8 s)**, 0 failed, 0 skipped, Chromium only | PASS |
| Test ID inventory (Appendix A grep, widened) | 246 rows in [`contract-inventory.md`](../design/contract-inventory.md) §6 | PASS |

No pre-existing failure was found.

## 2. Dependency advisories (spec §9.1)

`pnpm audit` (all and `--prod`) on the committed lockfile: **No known vulnerabilities found.** GitHub Advisory Database checked per pin on 2026-11-29:

| Package (pin) | Most recent advisories | Patched in | Pin status |
|---|---|---|---|
| `next` 16.4.6 | GHSA-7qx7-33qx-rqx2, GHSA-f3mh-rxg3-f5g2, GHSA-pc58-hwjq-p385 (2026-11-19, moderate, `>=16.0.0 <=16.4.4`) | 16.4.5 | not affected |
| `react-server-dom-webpack` / `-turbopack` (bundled by Next) | GHSA-xqc2-xf4c-x3h3 (2026-11-10, critical, `>=19.3.0 <19.3.1`) | 19.3.1 | not affected (React 19.3.1, Next 16.4.6) |
| `better-auth` 1.7.27 | GHSA-965c-763c-88jm (critical), GHSA-r4xp-prcw-77qf (high), GHSA-44jh-23m7-hpcf (low), all 2026-10-27, `<1.7.7` | 1.7.7 | not affected |
| `react`, `react-dom` 19.3.1; `pg` 8.23.1; `openapi-fetch` 0.17.0 | none applicable (latest entries 2018–2020, old majors) | | not affected |

Newer releases exist (`pnpm outdated`): better-auth 1.7.29, vitest 5.1.2, eslint 10.16.0, `@axe-core/playwright` 4.14.1, `@types/node` 26.6.11, `@types/react` 19.3.3, TypeScript 7.0.2 (blocked by ADR-0006). None fixes an advisory against the current pins, so **no fix pull request is needed before R1**, and none is bundled into the redesign.

## 3. Performance baseline (spec §16)

### 3.1 Lighthouse 12.8.2, median of 5 runs per cell

`apps/web/scripts/lighthouse.sh` now runs `RUNS` times per cell (default 5) and prints a median line (change made in R0 as §16 asks). Mobile = Lighthouse default (Moto G Power 2022 emulation, simulated slow 4G, 4x CPU); desktop = desktop preset; `throttlingMethod: simulate`; Chromium 1255 (Playwright build); standalone server on `127.0.0.1:3100`, `local-dev` profile, loopback.

| Route | Preset | Score | LCP | CLS | TBT | FCP |
|---|---|---|---|---|---|---|
| `/` | mobile | 99 | **2.02 s** | 0 | 17 ms | 0.75 s |
| `/docs` | mobile | 99 | 2.03 s | 0 | 12 ms | 0.75 s |
| `/docs/getting-started` | mobile | 99 | 2.02 s | 0 | 10 ms | 0.75 s |
| `/demo` | mobile | 98 | 2.32 s | 0 | 40 ms | 0.91 s |
| `/` | desktop | 100 | 0.46 s | 0 | 0 ms | 0.20 s |
| `/docs` | desktop | 100 | 0.46 s | 0 | 0 ms | 0.21 s |
| `/docs/getting-started` | desktop | 100 | 0.46 s | 0 | 0 ms | 0.20 s |
| `/demo` | desktop | 100 | 0.51 s | 0 | 0 ms | 0.25 s |

Budget consequence (§16): public-route mobile LCP must stay at or under 2.5 s **and** within 200 ms of these medians: `/` ≤ 2.22 s, `/docs` ≤ 2.23 s, `/docs/getting-started` ≤ 2.22 s, `/demo` ≤ 2.5 s (2.52 s by the delta rule, capped by the 2.5 s limit).

### 3.2 Initial JavaScript and CSS per route (gzip transfer, `ui-acceptance.mjs bundle`)

| Route | JS KB | JS files | CSS KB |
|---|---|---|---|
| `/` | 152.0 | 11 | 6.5 |
| `/docs`, `/docs/getting-started`, `/docs/instrumentation`, `/docs/architecture`, `/docs/deployment` | 150.3 | 12 | 6.5 |
| `/docs/security` | 149.3 | 11 | 6.5 |
| `/demo` | 149.0 | 11 | 6.5 |
| `/demo/traces/[id]` | 149.8 | 11 | 6.5 |
| `/app` | 149.0 | 11 | 6.5 |
| `/app/traces` | 146.4 | 11 | 6.5 |
| `/app/traces/[id]` | 150.4 | 11 | 6.5 |
| `/app/services` | 145.3 | 11 | 6.5 |
| `/app/services/[name]` | 149.0 | 11 | 6.5 |
| `/app/map` | 148.5 | 11 | 6.5 |
| `/app/analytics` | 146.4 | 11 | 6.5 |
| `/app/onboarding` | 143.3 | 11 | 6.5 |
| `/app/settings` | 144.5 | 11 | 6.5 |
| `/login` | 140.4 | 8 | 6.5 |

Budget consequence: each route may grow at most 25 KB above its figure here and never above 200 KB; CSS at most 25 KB per route.

### 3.3 Dense list and map (`ui-acceptance.mjs dense`, Chromium, unthrottled and 4x CPU)

| Case | CPU | Longest tasks | Sort click to paint | Scroll frame max |
|---|---|---|---|---|
| `/app/traces?limit=200` (24 h) | 1x | none | 42.9 ms | 16.8 ms |
| `/app/traces?limit=200` (24 h) | **4x** | 59 ms, **106 ms** (budget: no load task over 150 ms) | 94.9 ms | 16.8 ms |
| `/app/traces?limit=50` | 4x | 79 ms, 56 ms | 34.1 ms | 16.8 ms |
| `/app/map` (3 demo services) | 4x | 64 ms, 55 ms | | 16.8 ms |

The M7 record reported 129 ms for the 200-row load task; today's single run gives 106 ms. Interaction figures above are the "nothing measured today gets over 20% slower" reference for §16. Not measured at R0 (no baseline exists, new targets): 1,000- and 5,000-span traces, 50-service map (need the R1b fixture API).

### 3.4 Not tested at R0

Field vitals (no real traffic); Firefox and WebKit (not installed in CI yet, §19.3); real Safari, iOS Safari, Android Chrome; screen readers; the built web container (images do not build on this machine; CI builds and scans it).

## 4. Baseline screenshots

The committed set in [`docs/testing/screenshots/`](screenshots/) (20 routes and states at 360, 375, 768, 1024 and 1440 px, plus `overflow.json`) was captured in commit `24c9409`. `git log 24c9409..d5b3b7c -- apps/web/src` is empty, so those images show exactly the baseline UI and serve as the R0 "before" set. They were not re-captured, to avoid churning binary files.

## 5. Findings recorded for later milestones (not fixed in R0)

| Finding | Where it is handled |
|---|---|
| `/_not-found` is prerendered static; a nonce CSP needs every document dynamic | R1b (§10.1, §18) |
| `proxy.ts` matcher covers only `/app`, `/demo`, `/login` | R1b (§18) |
| Root title template is `"%s · TRACEFLOW"`; home title doubling (D-04) still to confirm in a browser | R1a |
| The Appendix A test-ID grep misses IDs set through ternaries and table props (`trace.waterfall`, `trace.tree`, `*.row`, `*.filter`, `map.edge-table`) | inventory uses a widened extraction; use it at every gate |
