# TRACEFLOW — Requirements Traceability

**Status:** the redesign rows (`UX-*`, `A11Y-*`, `PERF-*`, `SEC-*`) at the end were filled in at R8 (2026-12-30). The `SCOPE-*` and `NFR-*` rows are the M0 list and were not updated here: their current results are in [`release-evidence.md`](../testing/release-evidence.md). A V1 must-have cannot be marked PASS without ≥1 deterministic passing test plus integration/manual proof.

| REQ_ID | PRIORITY | DESCRIPTION | ROUTE/COMPONENT | CODE_PATH | TEST_ID | TEST_COMMAND | EVIDENCE_PATH/URL | RESULT | OWNER |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| SCOPE-01 | MUST | Three instrumented demo services + scenarios | examples/demo-system | — | DATA-01 | — | — | NOT TESTED | Opus |
| SCOPE-02 | MUST | OTLP/HTTP Protobuf ingest via Collector → Go → PG | services/trace-api ingest | — | OTLP-01…06 | — | — | NOT TESTED | Opus |
| SCOPE-03 | MUST | Faithful span persistence | db/migrations | — | DATA-02 | — | — | NOT TESTED | Opus |
| SCOPE-04 | MUST | Idempotency, limits, late spans, replay, retention | ingest/store | — | OTLP-07, DATA-04 | — | — | NOT TESTED | Opus |
| SCOPE-05 | MUST | Diagnostics UI routes `/app/*` | apps/web | — | UX-01, A11Y-01 | — | — | NOT TESTED | Sonnet |
| SCOPE-06 | MUST | Public site + docs routes | apps/web | — | UX-01, DEPLOY-01 | — | — | NOT TESTED | Sonnet |
| SCOPE-07 | MUST | Operator auth (GitHub OAuth, numeric ID) | apps/web BFF | — | AUTH-01, AUTH-02 | — | — | NOT TESTED | Opus |
| SCOPE-08 | MUST | Isolated public synthetic demo | public-demo profile | — | DEMO-01 | — | — | NOT TESTED | Opus |
| SCOPE-09 | MUST | White-first accessible design system | apps/web, docs/design | — | A11Y-01, A11Y-02 | — | — | NOT TESTED | Sonnet |
| SCOPE-10 | MUST | Docs, OpenAPI, CI, backups, release artifacts | repo-wide | — | API-01, REL-01, DEPLOY-01 | — | — | NOT TESTED | Opus |
| NFR-05 | MUST | Measured performance | services/trace-api/tests/perf | — | PERF-01, PERF-02 | — | — | NOT TESTED | Opus |
| NFR-06 | MUST | Reliability drills | infra, runbooks | — | REL-02 | — | — | NOT TESTED | Opus |

## Redesign rows (R8, 2026-12-30)
Commands run from `apps/web` unless they say otherwise. Results and conditions: [`redesign-r8-hardening.md`](../testing/redesign-r8-hardening.md).

| REQ_ID | PRIORITY | DESCRIPTION | ROUTE/COMPONENT | CODE_PATH | TEST_ID | TEST_COMMAND | EVIDENCE_PATH/URL | RESULT | OWNER |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| UX-REDESIGN-01 | MUST | Every route and system view uses Solid Time | all routes | src/ | AC-01, AC-02 | `pnpm test:e2e` | screenshots/r8-hardening | PASS | web |
| UX-REDESIGN-02 | MUST | Works from 320 to 1920 px, at 200% zoom and with wide text spacing | all routes | src/ | AC-07 | `prototypes/r8/sweep.mjs sizes` | 220 views | PASS | web |
| UX-REDESIGN-03 | MUST | Content and forms work without JavaScript | app, demo, docs, home | src/app/globals.css | AC-24 | `shell.spec.ts` | Chromium only | PASS | web |
| A11Y-REDESIGN-01 | MUST | No axe violations; keyboard journeys | all routes | src/ | AC-05, AC-06 | `sweep.mjs axe`, `test:e2e` | 74 scans | PASS | web |
| A11Y-REDESIGN-02 | MUST | Forced colours, grayscale, colour vision, reduced motion | all routes | globals.css, tokens.css | AC-10, AC-33 | `sweep.mjs vision`, `motion.mjs` | accessibility-matrix.md §0 | PASS | web |
| A11Y-REDESIGN-03 | MUST | Screen-reader pass | trace view, map, settings | — | AC-33 | manual script | accessibility-matrix.md §0 | NOT TESTED | web |
| PERF-REDESIGN-01 | MUST | Lighthouse mobile largest paint | public routes | src/app/layout.tsx | AC-14 | `scripts/lighthouse.sh` | redesign-r8-hardening.md | FAIL (owner exception, 2026-12-30) | web |
| PERF-REDESIGN-02 | MUST | JavaScript, CSS, font, layout-shift and interaction budgets | all routes | src/ | AC-14, AC-15, AC-23 | `ui-acceptance.mjs bundle`, `scale.mjs`, `fontswap.mjs` | redesign-r8-hardening.md | PASS | web |
| SEC-REDESIGN-01 | MUST | Nonce policy, profile gating, no-store, no other origin, inert telemetry | all routes | src/proxy.ts, src/lib/csp.ts | AC-16, 17, 20, 21, 22 | `security`, `profiles`, `smoke`, `states` specs | redesign-r8-hardening.md | PASS | web |
| SEC-REDESIGN-02 | MUST | Web image has no fixable high or critical finding | apps/web/Dockerfile | apps/web/Dockerfile | AC-26 | Trivy 0.76.2, as in CI | redesign-r8-hardening.md | PASS | web |
| SEC-REDESIGN-03 | MUST | Service images have no fixable high or critical finding | services, examples | go.mod | AC-29 | Trivy 0.76.2, as in CI | outside the redesign; Go 1.27.5, x/net 0.64.0 | FAIL | web |
