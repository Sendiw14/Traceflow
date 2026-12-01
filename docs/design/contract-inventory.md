# Frontend contract inventory (redesign R0)

**Baseline:** `main` at `d5b3b7cd5cb09cf9a574b3b808c6ca929367f793` · **Date:** 2026-11-29 · **Spec:** [`TRACEFLOW_REDESIGN_MASTER_PROMPT.md`](../specs/TRACEFLOW_REDESIGN_MASTER_PROMPT.md) §3.1, §3.3
**Purpose:** what the Solid Time redesign must keep. Compare the build against this file at every gate (R1 to R8). A line may change only through `contract-changes.md` with owner approval.

How this was built: test IDs extracted from `apps/web/src` with the Appendix A command, widened to catch IDs set through props, ternaries and template literals (the Appendix A pattern alone misses `trace.waterfall`, `trace.tree`, `trace.waterfall.row`, `trace.tree.node`, `map.edge-table` and the `*.row` / `*.filter` IDs built from a table's `testId`). Behaviour lines cite the source file that implements them today. "e2e asserts" marks IDs that an existing Playwright spec reads; the others are still contract (V2 and this spec keep every ID).

## 1. Routes (19 + 3 system views + 1 handler)

| Route | Area | Profile gate | Source |
|---|---|---|---|
| `/` | public | always | `app/(site)/page.tsx` |
| `/docs`, `/docs/getting-started`, `/docs/instrumentation`, `/docs/architecture`, `/docs/deployment`, `/docs/security` | public | always | `app/(site)/docs/**` |
| `/login` | public | `operator-prod` only (else 404) | `app/login/page.tsx` |
| `/demo`, `/demo/traces/[traceId]` | demo | `local-dev`, `public-demo` | `app/demo/**` |
| `/app`, `/app/onboarding`, `/app/traces`, `/app/traces/[traceId]`, `/app/services`, `/app/services/[serviceName]`, `/app/map`, `/app/analytics`, `/app/settings` | private | `local-dev`, `operator-prod` (signed in) | `app/app/**` |
| not found (`system.404`), server error (`system.500`), session expired (login `reason=expired`) | system | per area | `app/not-found.tsx`, `app/**/error.tsx`, `app/login/page.tsx` |
| `/api/auth/[...all]` | handler | behaviour unchanged | `app/api/auth/[...all]/route.ts` |

Gating layers (all must survive): `proxy.ts` (matcher today: `/app`, `/demo`, `/login` and subpaths; sets `x-tf-path`), layout `assertArea`, server actions `requireAccess`, data layer `call()`. Unknown or missing `TRACEFLOW_PROFILE` fails closed (404 for `/app`, `/login`, `/demo`).

## 2. URL contract

| Parameter | Values | Where | Notes |
|---|---|---|---|
| `range` | `15m`, `1h`, `6h`, `24h`, `7d`; default `1h`, omitted when default | all data pages | `lib/time/ranges.ts` |
| `service` | service name | traces, overview, analytics, demo | scope / filter |
| `status` | `any`, `error`, `ok_or_unset` | traces, demo | `lib/query/params.ts` `STATUSES` |
| `min_duration` | `[0-9]{1,9}(us|ms|s)` | traces, demo | inline validation message |
| `cursor` | opaque | traces | not shareable |
| `span` | span ID | trace pages | written with `history.replaceState` (`components/trace/TraceView.tsx`) |
| `operation` | operation name | service detail (`#op-chart`), analytics | |
| `bucket` | `60`, `300`, `900`, `3600` | analytics | |
| `compare` | `1` | analytics | previous period |
| `limit` | `1..200` | `/app/traces` | hidden measurement control, keep |
| `next`, `error`, `signedout=1`, `reason=expired` | | `/login` | `next` validated by `safeNext` (`lib/safe-next.ts`) |

T-24: clearing trace filters with the default range lands on exactly `/app/traces`.

## 3. Data region states

`data-state` ∈ `loading`, `empty-nodata`, `empty-nomatch`, `empty-window`, `error`, `partial` (all six are set in source today). Problem codes with copy in `lib/problem-copy.ts`: `invalid_parameter`, `window_too_large`, `cursor_invalid`, `cursor_filter_mismatch`, `unauthorized`, `forbidden`, `not_found`, `query_timeout`, default.

## 4. Behaviour checklist

Each line needs a test or manual proof at every gate. Source = where it lives today.

| # | Behaviour | Source today |
|---|---|---|
| B-01 | Range presets are plain links; filters and service scope are GET forms; all work without JavaScript | `components/RangeBar.tsx`, `components/Scope.tsx`, traces filter form |
| B-02 | Trace list: client sort of loaded rows only | `components/TraceTable.tsx`, `components/SortableTable.tsx` |
| B-03 | "Load more" moves focus to the first new row and announces the count; "No more traces in this window." at the end | `components/TraceTable.tsx` |
| B-04 | Expired session during "Load more" redirects to sign-in | `components/TraceTable.tsx`, `lib/server/data.ts` |
| B-05 | Freshness: "Updated" and "last span received", manual Refresh, opt-in auto-refresh, pause while hidden (`visibilitychange`), never two refreshes at once | `components/Freshness.tsx`, `components/AutoRefresh.tsx` |
| B-06 | Onboarding checks every 3 s while waiting; "Checking every 3 s." / "Paused (tab hidden)." | `components/AutoRefresh.tsx`, `app/app/onboarding/page.tsx` |
| B-07 | Trace with spans received in the last 60 s refreshes every 10 s while visible; "Trace updated · +N spans" | `components/trace/TraceView.tsx` |
| B-08 | Trace views: waterfall, tree, table; `aria-pressed` view buttons | `components/trace/TraceView.tsx` |
| B-09 | Tree semantics with roving focus; keys Up, Down, Left, Right, Home, End, Enter, Space, Escape | `components/trace/TraceView.tsx` |
| B-10 | "Next error span" selects and focuses the row; Escape clears to "Select a span" | `TraceView.tsx`, `SpanInspector.tsx` |
| B-11 | Expand all / Collapse all; axis frozen while inspecting | `TraceView.tsx` |
| B-12 | Above 5,000 spans the tree opens collapsed (`LARGE = 5000`) | `TraceView.tsx:14` |
| B-13 | Above 1,000 spans a lite payload is used and span details load on selection, with loading and failure states (`LITE_THRESHOLD = 1000`) | `components/trace/TraceDetail.tsx:14` |
| B-14 | Inspector: status and message, kind, IDs, parent present or not, times, scope, trace state, resource attributes, nested values, events, links, dropped counts, data-quality flags | `components/trace/SpanInspector.tsx` |
| B-15 | Charts: arrow-key readout with polite announcement, Home/End, legend toggles, table view, partial bucket marked, gaps visible | `components/charts/TimeSeriesChart.tsx`, `Histogram.tsx` |
| B-16 | Map: table first above 50 services with "Show graph anyway" (`LARGE = 50`); zoom 0.25 to 4; zoom, fit, four pan buttons; arrows move between services, Enter selects, Escape clears, `+`/`=` and `-` zoom, `0` resets; graph behind "Show graph" on phones; edge table always present and filterable; node and edge details with supporting-trace links | `components/map/MapView.tsx`, `components/EdgeTable.tsx` |
| B-17 | Settings retention: 1 to 90 days, inline validation, native `<dialog>` confirmation before lowering ("Reduce retention…"), saving / saved / error, read-only variant, server-side re-check | `components/RetentionForm.tsx`, `app/app/settings/**` |
| B-18 | Login states: default, safe `next`, `signedout=1`, `reason=expired`, `error=denied`, other error, starting, start failed, not configured, already signed in, 404 in other profiles | `app/login/page.tsx`, `components/SignInButton.tsx` |
| B-19 | Copy buttons report "Copied" | `components/CopyButton.tsx` |
| B-20 | `/app` responses send `Cache-Control: private, no-store` exactly | `next.config.ts` `headers()` |
| B-21 | Each page has one H1 that names it | all pages |
| B-22 | Demo banner text exactly "Synthetic data — read-only demo" (full line ends ". No real traffic.") | `app/demo/layout.tsx` |
| B-23 | "Skip to content" link | `app/layout.tsx` |
| B-24 | Root title template `"%s · TRACEFLOW"`, default `"TRACEFLOW"` (D-04 concerns the home title) | `app/layout.tsx:5` |
| B-25 | Sampling caveat "Observed spans only; sampling is not reconstructed." | `components/Scope.tsx` |
| B-26 | Orphans grouped under "Parent span not received"; no invented parent | `lib/trace-tree.ts`, `TraceView.tsx` |
| B-27 | Withheld percentile below floor: p50 n≥1, p95 n≥20, p99 n≥100 (nearest rank) | `lib/format.ts`, server |
| B-28 | Onboarding reject warnings per reason with advice from `lib/onboarding.ts` (`onboarding.reject.<reason>`) | `app/app/onboarding/page.tsx` |
| B-29 | Map legend: service border thickness by request volume (1 px <10, 2 px <100, 3 px <1000, 4 px otherwise) | `components/map/MapView.tsx:120`, `lib/graph-layout.ts:66` |
| B-30 | Malformed trace ID shows `system.404` without calling the API | `app/app/traces/[traceId]`, `smoke.spec.ts` |
| B-31 | Polling never starts unasked except onboarding (waiting) and recently-updated traces; tests rely on network idle (T-23) | as above |

Observed while building this inventory (record, do not fix in R0):
- `/_not-found` is prerendered static (`○` in the build output). Under the nonce CSP of spec §18 every document must be dynamic (§10.1); R1b must make it dynamic.
- `proxy.ts` matcher covers only `/app`, `/demo`, `/login`; §18 widens it to all document routes.

## 5. Traps (spec §3.3) mapped to specs

| Trap | Spec file(s) |
|---|---|
| T-01 Primary nav `/app` links | `e2e/smoke.spec.ts` |
| T-02 to T-10 home (tabs, Skip, `.bar`, banned words, "production-ready", no "demo" link under operator-prod, links, CTAs, journey keys) | `e2e/landing.spec.ts`, `e2e/a11y.spec.ts` |
| T-11 identical gated 404 bodies | `e2e/profiles.spec.ts` |
| T-12 demo isolation file list | `src/app/demo/isolation.test.ts` |
| T-13 demo banner | `e2e/demo.spec.ts` |
| T-14 map edge "→", "View example", "p95 (previous period)" | `e2e/journeys.spec.ts`, `e2e/demo.spec.ts` |
| T-15 mobile | `e2e/mobile.spec.ts` |
| T-16 docs | `e2e/docs.spec.ts` |
| T-17 README quickstart | `scripts/readme-quickstart.sh` (CI `compose-smoke`) |
| T-18 Chromium-only install | `.github/workflows/ci.yml` |
| T-19 J-03 keyboard, "Next error span" | `e2e/journeys.spec.ts`, `e2e/demo.spec.ts` |
| T-20 J-04 map | `e2e/journeys.spec.ts` |
| T-21 headings and exact text | `e2e/login.spec.ts`, `e2e/smoke.spec.ts`, `e2e/landing.spec.ts` |
| T-22 demo links | `e2e/demo.spec.ts` |
| T-23 network idle | `e2e/helpers.ts` and most specs |
| T-24 clear filters URL | `e2e/journeys.spec.ts` |


## 6. Test IDs

Chart names in use: `latency`, `errors`, `throughput`, `svc-latency`, `svc-errors`, `op-latency`, `analytics-latency`, `analytics-errors`; each yields `chart.<name>`, `.toggle`, `.table`, `.plot`, `.partial`, `.readout`. Tables built on `SortableTable` add `<testId>.row`; `EdgeTable` adds `<testId>.filter`.

| Test ID | Source | e2e asserts | Notes |
|---|---|---|---|
| `analytics` | `app/app/analytics/page.tsx` |  |  |
| `analytics.compare` | `app/app/analytics/page.tsx` |  |  |
| `analytics.distribution` | `app/app/analytics/page.tsx` |  |  |
| `analytics.errors` | `app/app/analytics/page.tsx` |  |  |
| `analytics.errors.table` | `app/app/analytics/page.tsx` |  |  |
| `analytics.percentiles` | `app/app/analytics/page.tsx` |  |  |
| `analytics.percentiles.table` | `app/app/analytics/page.tsx` |  |  |
| `analytics.sample-counts` | `app/app/analytics/page.tsx` |  |  |
| `analytics.scope` | `app/app/analytics/page.tsx` |  |  |
| `analytics.series` | `app/app/analytics/page.tsx` |  |  |
| `analytics.source` | `app/app/analytics/page.tsx` |  |  |
| `chart.${name}` | `components/charts/TimeSeriesChart.tsx` |  | template: chart.analytics-errors, chart.analytics-latency, chart.errors, chart.latency, chart.op-latency, chart.svc-errors, chart.svc-latency, chart.throughput |
| `chart.${name}.partial` | `components/charts/TimeSeriesChart.tsx` |  | template: chart.analytics-errors.partial, chart.analytics-latency.partial, chart.errors.partial, chart.latency.partial, chart.op-latency.partial, chart.svc-errors.partial, chart.svc-latency.partial, chart.throughput.partial |
| `chart.${name}.plot` | `components/charts/TimeSeriesChart.tsx` |  | template: chart.analytics-errors.plot, chart.analytics-latency.plot, chart.errors.plot, chart.latency.plot, chart.op-latency.plot, chart.svc-errors.plot, chart.svc-latency.plot, chart.throughput.plot |
| `chart.${name}.readout` | `components/charts/TimeSeriesChart.tsx` |  | template: chart.analytics-errors.readout, chart.analytics-latency.readout, chart.errors.readout, chart.latency.readout, chart.op-latency.readout, chart.svc-errors.readout, chart.svc-latency.readout, chart.throughput.readout |
| `chart.${name}.table` | `components/charts/TimeSeriesChart.tsx` |  | template: chart.analytics-errors.table, chart.analytics-latency.table, chart.errors.table, chart.latency.table, chart.op-latency.table, chart.svc-errors.table, chart.svc-latency.table, chart.throughput.table |
| `chart.${name}.toggle` | `components/charts/TimeSeriesChart.tsx` |  | template: chart.analytics-errors.toggle, chart.analytics-latency.toggle, chart.errors.toggle, chart.latency.toggle, chart.op-latency.toggle, chart.svc-errors.toggle, chart.svc-latency.toggle, chart.throughput.toggle |
| `chart.histogram` | `components/charts/Histogram.tsx` |  |  |
| `chart.histogram.plot` | `components/charts/Histogram.tsx` |  |  |
| `chart.histogram.readout` | `components/charts/Histogram.tsx` |  |  |
| `chart.histogram.table` | `components/charts/Histogram.tsx` |  |  |
| `chart.histogram.toggle` | `components/charts/Histogram.tsx` |  |  |
| `demo` | `app/demo/layout.tsx` |  |  |
| `demo.banner` | `app/demo/layout.tsx` | yes |  |
| `demo.edges` | `app/demo/page.tsx` |  |  |
| `demo.edges.filter` | `(built from table testId)` |  |  |
| `demo.edges.row` | `(built from table testId)` |  |  |
| `demo.filters` | `app/demo/page.tsx` |  |  |
| `demo.filters.clear` | `app/demo/page.tsx` |  |  |
| `demo.header` | `app/demo/page.tsx` |  |  |
| `demo.operations` | `app/demo/page.tsx` | yes |  |
| `demo.overview` | `app/demo/page.tsx` |  |  |
| `demo.service` | `app/demo/page.tsx` | yes |  |
| `demo.service.${k}` | `app/demo/page.tsx` |  | template: demo.service.p50, demo.service.p95, demo.service.p99 |
| `demo.service.error-rate` | `app/demo/page.tsx` |  |  |
| `demo.service.requests` | `app/demo/page.tsx` |  |  |
| `demo.services` | `app/demo/page.tsx` |  |  |
| `demo.services.table` | `app/demo/page.tsx` | yes |  |
| `demo.services.table.row` | `(built from table testId)` |  |  |
| `demo.traces` | `app/demo/page.tsx` |  |  |
| `demo.traces.meta` | `app/demo/page.tsx` |  |  |
| `docs.arch.copy-flow` | `app/(site)/docs/architecture/page.tsx` |  |  |
| `docs.article` | `components/site/Doc.tsx` | yes |  |
| `docs.code` | `components/site/CodeBlock.tsx` |  |  |
| `docs.code.copy` | `components/site/CodeBlock.tsx` |  |  |
| `docs.dep.copy-make` | `app/(site)/docs/deployment/page.tsx` |  |  |
| `docs.gs.copy-down` | `app/(site)/docs/getting-started/page.tsx` |  |  |
| `docs.gs.copy-env` | `app/(site)/docs/getting-started/page.tsx` |  |  |
| `docs.gs.copy-load` | `app/(site)/docs/getting-started/page.tsx` |  |  |
| `docs.gs.copy-output` | `app/(site)/docs/getting-started/page.tsx` |  |  |
| `docs.gs.copy-up` | `app/(site)/docs/getting-started/page.tsx` | yes |  |
| `docs.instr.copy-collector` | `app/(site)/docs/instrumentation/page.tsx` |  |  |
| `docs.instr.copy-sdk` | `app/(site)/docs/instrumentation/page.tsx` |  |  |
| `docs.instr.copy-tree` | `app/(site)/docs/instrumentation/page.tsx` |  |  |
| `docs.nav` | `components/site/DocsNav.tsx` | yes |  |
| `docs.nav-details` | `components/site/DocsNav.tsx` | yes |  |
| `docs.nav-mobile` | `components/site/DocsNav.tsx` | yes |  |
| `docs.prevnext` | `components/site/Doc.tsx` | yes |  |
| `docs.quickstart.copy` | `app/(site)/docs/page.tsx` |  |  |
| `docs.toc` | `components/site/Doc.tsx` |  |  |
| `docs.version-banner` | `app/(site)/docs/layout.tsx` | yes |  |
| `footer` | `components/site/SiteChrome.tsx` | yes |  |
| `freshness` | `components/Freshness.tsx` |  |  |
| `home` | `app/(site)/page.tsx` | yes |  |
| `home.architecture` | `app/(site)/page.tsx` |  |  |
| `home.cta-demo` | `components/site/Hero.tsx` | yes |  |
| `home.cta-docs` | `components/site/Hero.tsx` | yes |  |
| `home.cta-github` | `components/site/Hero.tsx` | yes |  |
| `home.faq` | `app/(site)/page.tsx` |  |  |
| `home.faq.item` | `app/(site)/page.tsx` | yes |  |
| `home.features` | `app/(site)/page.tsx` |  |  |
| `home.final-cta` | `app/(site)/page.tsx` |  |  |
| `home.getting-started` | `app/(site)/page.tsx` |  |  |
| `home.hero` | `components/site/Hero.tsx` | yes |  |
| `home.hero.line` | `components/site/Hero.tsx` | yes |  |
| `home.hero.skip` | `components/site/Hero.tsx` | yes |  |
| `home.journey` | `components/site/Journey.tsx` |  |  |
| `home.journey-section` | `app/(site)/page.tsx` |  |  |
| `home.journey.step` | `components/site/Journey.tsx` |  |  |
| `home.map` | `components/site/MiniWaterfall.tsx` |  |  |
| `home.oss` | `app/(site)/page.tsx` |  |  |
| `home.start.copy` | `app/(site)/page.tsx` | yes |  |
| `home.walkthrough` | `app/(site)/page.tsx` |  |  |
| `home.waterfall` | `components/site/MiniWaterfall.tsx` |  |  |
| `login` | `app/login/page.tsx` |  |  |
| `login.denied` | `app/login/page.tsx` | yes |  |
| `login.error` | `app/login/page.tsx` | yes |  |
| `login.expired` | `app/login/page.tsx` | yes |  |
| `login.github-button` | `components/SignInButton.tsx` | yes |  |
| `login.not-configured` | `app/login/page.tsx` | yes |  |
| `login.send-error` | `components/SignInButton.tsx` | yes |  |
| `login.signed-out` | `app/login/page.tsx` | yes |  |
| `map` | `app/app/map/page.tsx` |  |  |
| `map.body` | `components/map/MapView.tsx` |  |  |
| `map.caveat` | `app/app/map/page.tsx` |  |  |
| `map.details` | `components/map/MapView.tsx` |  |  |
| `map.details.edge` | `components/map/MapView.tsx` | yes |  |
| `map.details.node` | `components/map/MapView.tsx` | yes |  |
| `map.edge` | `components/map/MapView.tsx` |  |  |
| `map.edge-table` | `components/EdgeTable.tsx` | yes |  |
| `map.edge-table.filter` | `(built from table testId)` |  |  |
| `map.edge-table.row` | `(built from table testId)` | yes |  |
| `map.edges-panel` | `components/map/MapView.tsx` |  |  |
| `map.graph` | `components/map/MapView.tsx` | yes |  |
| `map.graph-wrap` | `components/map/MapView.tsx` | yes |  |
| `map.large` | `components/map/MapView.tsx` |  |  |
| `map.legend` | `components/map/MapView.tsx` |  |  |
| `map.node` | `components/map/MapView.tsx` |  |  |
| `onboarding` | `app/app/onboarding/page.tsx` |  |  |
| `onboarding.collector-config` | `app/app/onboarding/page.tsx` |  |  |
| `onboarding.config.copy` | `app/app/onboarding/page.tsx` |  |  |
| `onboarding.quickstart` | `app/app/onboarding/page.tsx` |  |  |
| `onboarding.reject.${k}` | `app/app/onboarding/page.tsx` |  | template: onboarding.reject.<reason> (invalid_id, invalid_timestamp, invalid_span, conflicting_replay, trace_span_limit) |
| `onboarding.status` | `app/app/onboarding/page.tsx` |  |  |
| `onboarding.status.connected` | `app/app/onboarding/page.tsx` |  |  |
| `onboarding.status.quiet` | `app/app/onboarding/page.tsx` |  |  |
| `onboarding.status.waiting` | `app/app/onboarding/page.tsx` |  |  |
| `onboarding.troubleshooting` | `app/app/onboarding/page.tsx` |  |  |
| `overview` | `app/demo/page.tsx` |  |  |
| `overview.error-chart` | `components/overview/LatencyPanels.tsx` |  |  |
| `overview.header` | `app/app/page.tsx` |  |  |
| `overview.health` | `app/app/page.tsx` |  |  |
| `overview.kpi.error-rate` | `components/overview/OverviewBody.tsx` |  |  |
| `overview.kpi.p50` | `components/overview/OverviewBody.tsx` |  |  |
| `overview.kpi.p95` | `components/overview/OverviewBody.tsx` | yes |  |
| `overview.kpi.p99` | `components/overview/OverviewBody.tsx` |  |  |
| `overview.kpi.requests` | `components/overview/OverviewBody.tsx` |  |  |
| `overview.kpi.traces` | `components/overview/OverviewBody.tsx` |  |  |
| `overview.kpis` | `components/overview/OverviewBody.tsx` |  |  |
| `overview.latency-chart` | `components/overview/LatencyPanels.tsx` |  |  |
| `overview.population` | `components/overview/OverviewBody.tsx` |  |  |
| `overview.recent-traces` | `app/app/page.tsx` |  |  |
| `overview.throughput-chart` | `components/overview/LatencyPanels.tsx` |  |  |
| `overview.top-services` | `app/app/page.tsx` |  |  |
| `overview.top-services.table` | `app/app/page.tsx` |  |  |
| `overview.top-services.table.row` | `(built from table testId)` |  |  |
| `sampling-caveat` | `components/Scope.tsx` |  |  |
| `service` | `app/demo/page.tsx` |  |  |
| `service-scope` | `components/Scope.tsx` |  |  |
| `service.downstream` | `app/app/services/[serviceName]/page.tsx` |  |  |
| `service.edges.downstream` | `app/app/services/[serviceName]/page.tsx` |  |  |
| `service.edges.downstream.filter` | `(built from table testId)` |  |  |
| `service.edges.downstream.row` | `(built from table testId)` |  |  |
| `service.edges.upstream` | `app/app/services/[serviceName]/page.tsx` |  |  |
| `service.edges.upstream.filter` | `(built from table testId)` |  |  |
| `service.edges.upstream.row` | `(built from table testId)` |  |  |
| `service.identity` | `app/app/services/[serviceName]/page.tsx` |  |  |
| `service.idle` | `app/app/services/[serviceName]/page.tsx` |  |  |
| `service.kpi.error-rate` | `app/app/services/[serviceName]/page.tsx` |  |  |
| `service.kpi.p50` | `app/app/services/[serviceName]/page.tsx` |  |  |
| `service.kpi.p95` | `app/app/services/[serviceName]/page.tsx` |  |  |
| `service.kpi.p99` | `app/app/services/[serviceName]/page.tsx` |  |  |
| `service.kpi.requests` | `app/app/services/[serviceName]/page.tsx` |  |  |
| `service.latency-chart` | `app/app/services/[serviceName]/page.tsx` |  |  |
| `service.no-server` | `app/app/services/[serviceName]/page.tsx` |  |  |
| `service.not-found` | `app/app/services/[serviceName]/page.tsx` | yes |  |
| `service.operation-chart` | `app/app/services/[serviceName]/page.tsx` |  |  |
| `service.operations` | `app/app/services/[serviceName]/page.tsx` | yes |  |
| `service.operations.row` | `app/app/services/[serviceName]/page.tsx` |  |  |
| `service.operations.table` | `app/app/services/[serviceName]/page.tsx` |  |  |
| `service.summary` | `app/app/services/[serviceName]/page.tsx` |  |  |
| `service.traces` | `app/app/services/[serviceName]/page.tsx` |  |  |
| `service.upstream` | `app/app/services/[serviceName]/page.tsx` |  |  |
| `services` | `app/demo/page.tsx` |  |  |
| `services.panel` | `app/app/services/page.tsx` |  |  |
| `services.population-note` | `app/app/services/page.tsx` |  |  |
| `services.search` | `components/ServicesTable.tsx` |  |  |
| `services.table` | `components/ServicesTable.tsx` |  |  |
| `services.table.row` | `(built from table testId)` |  |  |
| `settings` | `app/app/settings/page.tsx` |  |  |
| `settings.auth-status` | `app/app/settings/page.tsx` |  |  |
| `settings.confirm` | `components/RetentionForm.tsx` |  |  |
| `settings.confirm.cancel` | `components/RetentionForm.tsx` |  |  |
| `settings.confirm.ok` | `components/RetentionForm.tsx` |  |  |
| `settings.ingestion` | `app/app/settings/page.tsx` |  |  |
| `settings.last-run` | `app/app/settings/page.tsx` |  |  |
| `settings.last-run-warning` | `app/app/settings/page.tsx` |  |  |
| `settings.limits` | `app/app/settings/page.tsx` |  |  |
| `settings.profile` | `app/app/settings/page.tsx` |  |  |
| `settings.read-only` | `app/app/settings/page.tsx` |  |  |
| `settings.retention` | `components/RetentionForm.tsx` |  |  |
| `settings.retention-panel` | `app/app/settings/page.tsx` |  |  |
| `settings.retention.current` | `app/app/settings/page.tsx` |  |  |
| `settings.retention.error` | `components/RetentionForm.tsx` |  |  |
| `settings.retention.input` | `components/RetentionForm.tsx` |  |  |
| `settings.retention.save` | `components/RetentionForm.tsx` |  |  |
| `settings.retention.saved` | `components/RetentionForm.tsx` |  |  |
| `settings.unavailable` | `app/app/settings/page.tsx` |  |  |
| `shell.operator` | `app/app/layout.tsx` |  |  |
| `shell.sign-out` | `components/SignOutButton.tsx` | yes |  |
| `state.${state}` | `components/ui.tsx` |  | template: state.loading, state.empty-nodata, state.empty-nomatch, state.empty-window, state.error, state.partial |
| `state.empty-nomatch` | `components/ServicesTable.tsx` |  |  |
| `state.error` | `components/ui.tsx` |  |  |
| `state.loading` | `components/ui.tsx` |  |  |
| `state.retry` | `components/RetryButton.tsx` |  |  |
| `system.404` | `app/demo/not-found.tsx` | yes |  |
| `system.500` | `app/demo/error.tsx` |  |  |
| `time-range` | `components/Scope.tsx` |  |  |
| `trace` | `components/trace/TraceDetail.tsx` |  |  |
| `trace.body` | `components/trace/TraceView.tsx` |  |  |
| `trace.copy-id` | `components/trace/TraceDetail.tsx` |  |  |
| `trace.duration` | `components/trace/TraceDetail.tsx` | yes |  |
| `trace.header` | `components/trace/TraceDetail.tsx` |  |  |
| `trace.id` | `components/trace/TraceDetail.tsx` |  |  |
| `trace.inspector` | `components/trace/SpanInspector.tsx` | yes |  |
| `trace.inspector.close` | `components/trace/SpanInspector.tsx` |  |  |
| `trace.inspector.copy-span` | `components/trace/SpanInspector.tsx` |  |  |
| `trace.inspector.status-message` | `components/trace/SpanInspector.tsx` |  |  |
| `trace.inspector.title` | `components/trace/SpanInspector.tsx` | yes |  |
| `trace.large` | `components/trace/TraceView.tsx` |  |  |
| `trace.lite-note` | `components/trace/TraceView.tsx` |  |  |
| `trace.next-error` | `components/trace/TraceView.tsx` | yes |  |
| `trace.not-found` | `components/trace/TraceDetail.tsx` | yes |  |
| `trace.notice.clock-skew` | `components/trace/TraceDetail.tsx` |  |  |
| `trace.notice.estimate` | `components/trace/TraceDetail.tsx` |  |  |
| `trace.notice.late` | `components/trace/TraceDetail.tsx` |  |  |
| `trace.notice.missing-parent` | `components/trace/TraceDetail.tsx` | yes |  |
| `trace.notice.multi-root` | `components/trace/TraceDetail.tsx` |  |  |
| `trace.notice.truncated` | `components/trace/TraceDetail.tsx` |  |  |
| `trace.notices` | `components/trace/TraceDetail.tsx` |  |  |
| `trace.summary` | `components/trace/TraceDetail.tsx` | yes |  |
| `trace.table` | `components/trace/TraceView.tsx` |  |  |
| `trace.table.row` | `components/trace/TraceView.tsx` |  |  |
| `trace.tree` | `components/trace/TraceView.tsx` |  |  |
| `trace.tree.node` | `components/trace/TraceView.tsx` | yes |  |
| `trace.updated` | `components/trace/TraceView.tsx` |  |  |
| `trace.view.${v}` | `components/trace/TraceView.tsx` |  | template: trace.view.waterfall, trace.view.tree, trace.view.table |
| `trace.waterfall` | `components/trace/TraceView.tsx` |  |  |
| `trace.waterfall.bar` | `components/trace/TraceView.tsx` |  |  |
| `trace.waterfall.row` | `components/trace/TraceView.tsx` | yes |  |
| `traces` | `app/demo/page.tsx` |  |  |
| `traces.filters` | `app/app/traces/page.tsx` |  |  |
| `traces.filters.apply` | `app/app/traces/page.tsx` |  |  |
| `traces.filters.chips` | `app/app/traces/page.tsx` | yes |  |
| `traces.filters.clear` | `app/app/traces/page.tsx` | yes |  |
| `traces.filters.min-duration` | `app/app/traces/page.tsx` |  |  |
| `traces.filters.service` | `app/app/traces/page.tsx` |  |  |
| `traces.filters.status` | `app/app/traces/page.tsx` | yes |  |
| `traces.header` | `app/app/traces/page.tsx` |  |  |
| `traces.list` | `components/TraceTable.tsx` |  |  |
| `traces.list-panel` | `app/app/traces/page.tsx` |  |  |
| `traces.list.row` | `components/TraceTable.tsx` | yes |  |
| `traces.pager` | `components/TraceTable.tsx` |  |  |
| `traces.pager.end` | `components/TraceTable.tsx` | yes |  |
| `traces.pager.more` | `components/TraceTable.tsx` | yes |  |
| `traces.result-meta` | `app/app/traces/page.tsx` |  |  |
