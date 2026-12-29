# End-to-end tests (real stack)

These tests drive the built app against a **real trace-api + PostgreSQL with live demo traces**. No fixtures stand in for ingestion.

1. Start the stack (repo root): `make env && make up` (Compose runs the demo services; the `traffic` service keeps traces flowing). Any other reachable trace-api with data works too.
2. Export what the web service itself uses (the BFF reads these on the server; the browser never sees them):
   `TRACE_API_URL=<trace-api query URL>` and `TRACEFLOW_SERVICE_TOKEN=<token from .env>`.
3. `pnpm test:e2e` builds the standalone server and starts it on `127.0.0.1:3100`. To test an already-running web instead: `E2E_BASE_URL=http://127.0.0.1:3000 pnpm test:e2e`.

Specs: `smoke` (no-store headers, nav, 404, late fonts), `journeys` (BFF isolation, J-02, J-03 keyboard-only, J-04, filters and paging, missing parent, analytics compare), `a11y` (axe WCAG 2.2 A/AA on every route and trace views), `mobile` (375 px reflow), `shell`, `map`, `demo`, `docs`, `landing`, `home`, `login`, `profiles`, `security`, `truth` and `sweep` (console, overflow and text size on every route).
The harness reads trace-api from Node only to discover real fixtures (for example a trace with an error span); a missing fixture fails with instructions rather than skipping silently, except the missing-parent case which skips with a NOT TESTED reason.

## Browsers
`pnpm exec playwright install chromium firefox webkit` once. Every spec runs in Chromium; `smoke`, `a11y`, `home`, `security` and `demo`, plus the fixture `trace-view` spec, also run in Firefox and WebKit. Playwright WebKit is not Safari.

## States the real stack cannot easily produce
`pnpm exec playwright test -c playwright.fixture.config.ts` runs `e2e/states` against a test-only API (`e2e/fixture-api`) with named scenarios. The scenario is global to that server, so **do not shard this suite or run it twice at once**. It adds to the real-stack journeys and never replaces them.

## Checks that are not part of the suites
In `apps/web/prototypes/r8/`; they need the servers that the suites start, on ports 3100, 3200 and 18181. `TRACE=<trace id>` names a stored trace.

| Script | Measures |
| --- | --- |
| `sweep.mjs sizes`, `axe`, `vision` | every size in redesign spec §14, axe on 74 views, forced colours and colour vision |
| `fontswap.mjs` | layout shift when every font arrives 600 ms late |
| `motion.mjs` | reduced motion, interrupted motion |
| `scale.mjs` | 1,000 and 5,000 spans, 50 services, 200 rows, interaction times. Use a quiet machine |
| `breakit.mjs` | pages without JavaScript, repeated toggles, lost network, hidden tab |
| `shots.mjs` | Final screenshots of every route and system view at 375 and 1440 px. `TRACE`; `OPERATOR_URL` adds the sign-in views |
