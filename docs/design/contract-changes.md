# Contract changes log (Solid Time redesign)

**Rule (redesign spec §3.3):** never delete, skip or loosen a test assertion to get green. When a contract legitimately changes, change the test and the code in one commit and add a row here with the old assertion, the new one and the reason. The owner approves this file at each gate.
**Baseline:** `docs/design/contract-inventory.md` at `d5b3b7c` (on the `redesign/solid-time` integration branch until R8).

| ID | Milestone | Commit | Test file and test | Old assertion | New assertion | Reason | Owner approval |
|---|---|---|---|---|---|---|---|
| CC-01 | R1a | branch `redesign/r1a-truth-fixes` | `e2e/docs.spec.ts` › "docs content: …" (renamed from "…deployment says hosted profiles are not built, security states M6…") | `/docs/deployment` contains "Not built yet"; matches `/not built\. There is no TLS reverse proxy/`; does **not** mention `compose.production.yaml` | `/docs/deployment` mentions `compose.production.yaml`, says "It has not been deployed to any host.", "Sign-in has not been run against a real GitHub OAuth app" and "encrypted backups and production-size restore times are not tested", and must **not** match `Not built yet`, `no TLS reverse proxy` or `no backup or restore procedure`. `/docs/security` additionally must say "No independent security review has been done" and "fails on fixable high or critical vulnerabilities", and must not keep the old "no scan" / "no TLS or backup procedure" sentences. `/docs` must say "Configuration written and validated; not deployed anywhere" and must not say "Not built". Kept unchanged: `TRACEFLOW_AUTH_SECRET` present, no `TRACEFLOW_DATABASE_URL=`, "Real GitHub sign-in has not been tested", "Sign-in is implemented for the operator-prod profile", "Remote OTLP ingestion is off by default" | D-01: the old copy contradicted `compose.production.yaml`, `infra/caddy/Caddyfile`, `docs/runbooks/` and `docs/testing/release-evidence.md`. The assertion is stricter, not looser: it now pins the honest position and forbids the stale sentences | Approved by owner 2026-11-29 ("Approve wording") |

Additions (new assertions, nothing removed): `e2e/truth.spec.ts` (D-02, D-03, D-04, D-12) and `src/lib/operator-status.test.ts` (D-02). New test ID: `settings.operator`.

## Known upcoming changes (from the spec, not yet made)

| Trap / defect | Expected change |
|---|---|
| T-11 | `profiles.spec.ts` compares gated 404 bodies after stripping only CSP nonce values (R1b) |
