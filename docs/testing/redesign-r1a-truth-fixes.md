# Solid Time redesign — R1a truth fixes

**Date:** 2026-11-29 · **Branch:** `redesign/r1a-truth-fixes` (from `main` at `d5b3b7c`; goes to `main` on its own, redesign spec §23)
**Defects:** D-01, D-02, D-03, D-04, D-12 (redesign spec §3.2). No visual redesign; copy, data wiring and tests only.

## Results

| Defect | Fix | Proof | Status |
|---|---|---|---|
| D-01 stale public status | `/docs`, `/docs/deployment`, `/docs/security`, `/docs/architecture` and two home FAQ answers rewritten from release evidence and runbooks (table below) | `e2e/docs.spec.ts` "docs content…" (contract change CC-01) | PASS |
| D-02 settings "Sign-in is not implemented yet" | Operator line derived from the auth mode and the server-side operator (`lib/operator-status.ts`), matching the actor `settings/actions.ts` sends: operator-prod → "Signed in as GitHub ID {id}…", local-dev → no sign-in, placeholder actor "0" | `src/lib/operator-status.test.ts` (3 cases incl. operator-prod); `e2e/truth.spec.ts` D-02 (local-dev, real stack) | PASS (operator-prod branch unit-tested only; a signed-in e2e run needs real or test GitHub sign-in: NOT TESTED) |
| D-03 onboarding YAML drift | Onboarding renders and copies `COLLECTOR_YAML` from `content/collector-config.ts`, which `collector-config.test.ts` keeps equal to `infra/otel/collector.yaml`; endpoint text rewritten for the real `traces_endpoint` | `e2e/truth.spec.ts` D-03: rendered text **and** clipboard equal the infra file byte for byte | PASS |
| D-04 doubled home title | Home uses `title.absolute` | `e2e/truth.spec.ts` D-04: `/` title is exactly "TRACEFLOW — every request has a story"; `/docs` keeps the template ("Documentation · TRACEFLOW") | PASS. The defect itself was confirmed from code (root template `"%s · TRACEFLOW"` applied to a title already containing TRACEFLOW), not re-observed in a browser before the fix |
| D-12 "OK" / "complete" | Trace list status "No error spans", completeness "No gaps detected", trace summary "No error spans"; all neutral tone (green stays for recorded ok status only). Recorded span status and the retention run's "ok" are unchanged | `e2e/truth.spec.ts` D-12 on the real stack (list and detail) | PASS |

## Commands

| Command | Result |
|---|---|
| `pnpm -C apps/web lint` / `typecheck` | PASS |
| `pnpm -C apps/web test` | 20 files passed, 1 skipped (auth DB suite, CI only); 101 passed, 8 skipped |
| `TRACE_API_URL=http://127.0.0.1:18080 pnpm -C apps/web test:e2e` | **97 passed**, 0 failed (93 existing + 4 new) |

## D-01 claim table: every changed public status sentence and its evidence

| Page | Sentence (shortened) | Evidence |
|---|---|---|
| `/docs` status table | Single-server operator deployment: "Configuration written and validated; not deployed anywhere" | `release-evidence.md` "operator-prod config … PASS (validated) / NOT TESTED (deployed)"; `runbooks/deployment.md` "Not yet deployed anywhere" |
| `/docs` status table | "A restore drill passed on small synthetic data; encrypted backups not tested" | `runbooks/backup-restore.md` drill record (2026-11-25, 24,121 spans, PASS; encryption NOT TESTED); `release-evidence.md` "Encrypted backup round trip (age) NOT TESTED" |
| `/docs` status table | Public demo deployment: "Profile built; not deployed anywhere" | `release-evidence.md` T-15 "PASS (config) / NOT TESTED (deployed)"; no public-demo host exists |
| `/docs` status table, `/docs/security` limitations | "CI fails on fixable high or critical findings in TRACEFLOW's own images and lockfiles; findings in third-party images are open" | `.github/workflows/ci.yml` Trivy step (`--severity CRITICAL,HIGH --ignore-unfixed --exit-code 1` for own images and `fs`, `--exit-code 0` for postgres and Collector); `release-evidence.md` "Third-party image CVEs … OPEN" |
| `/docs/security` limitations | postgres `gosu` "25 high, 1 critical"; Collector "1 high" | `security-testing.md` third-party table; `release-evidence.md` (CI 45495842392) |
| `/docs` table, callout; `/docs/security` status and limitations; home FAQ | "No independent security review has been done" | `release-evidence.md` "Independent human security review NOT TESTED"; `security-testing.md` "Not yet done" |
| `/docs` callout; `/docs/deployment` callout; home FAQ | Operator sign-in "has not been tested with real GitHub" / "has not been run against a real GitHub OAuth app" | `release-evidence.md` "Real GitHub OAuth end to end BLOCKED" |
| `/docs/deployment` | Caddy terminates TLS, only service publishing 80/443; `/demo` not served; ingest off | `runbooks/deployment.md` Topology |
| `/docs/deployment` | Backups of both databases encrypted with `age` to a public key; restore onto a clean server | `runbooks/backup-restore.md` |
| `/docs/deployment` | Updates: change image references, rerun `migrate`, forward-only, rollback = previous images plus restore | `runbooks/deployment.md` Update |
| `/docs/deployment` callout | "passes Compose and Caddy validation" | `release-evidence.md` "`compose.production.yaml`, `caddy validate`" |
| `/docs/deployment` callout | "production-size restore times are not tested" | `release-evidence.md` "Production-size restore time vs RTO 4 h NOT TESTED" |
| `/docs/security` web app | "No Content Security Policy header is sent yet." | `security-testing.md` "Not yet done … CSP header"; redesign spec D-05 |
| `/docs/architecture` profiles table | operator-prod "deployment configuration validated, not deployed"; public-demo "not deployed" | as above |
| Home FAQ "production-ready" | "…the single-server deployment configuration has been validated but not deployed anywhere" (answer still opens "No. V1 is in development", T-06) | as above |
| Home FAQ "internet" | "Not yet. Sign-in has not been tested against real GitHub, the operator deployment has not been deployed or independently reviewed, and remote ingestion is off by default." | as above; ingest default: `runbooks/deployment.md` |

Unchanged on purpose: "Real GitHub sign-in has not been tested", "Sign-in is implemented for the operator-prod profile", "Remote OTLP ingestion is off by default", and the security contact paragraph (D-15 waits for the owner's disclosure channel).

## Gate R1a needs

1. CI green on the pull request.
2. **Owner approves the public status wording** above. — **Approved by owner, 2026-11-29** ("Approve wording").
