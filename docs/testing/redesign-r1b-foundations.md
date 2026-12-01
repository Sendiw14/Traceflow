# Solid Time redesign — R1b foundations (gate report)

**Date:** 2026-11-29 · **PRs (stacked):** #3 CSP (`redesign/r1b-csp` → `redesign/solid-time`), #5 foundations (→ #3), #6 sweep harness (→ #5)
**Environment:** as the R0 record (macOS arm64, Node 24.11.1, Chromium 1255, local real stack on 127.0.0.1:18080).

## Deliverables

| Deliverable (spec §23 R1b) | Status | Evidence |
|---|---|---|
| Nonce CSP so all later work is built under it | PASS (local Chromium); through Caddy NOT TESTED; independent review pending | `lib/csp.test.ts`, `e2e/security.spec.ts`, `e2e/profiles.spec.ts` (CC-02) |
| Tokens | PASS | `src/styles/tokens.css`, `src/styles/tokens.test.ts` |
| Colour script in CI | PASS | `contrast.py --check`; closest service-to-fault distance 11.998 |
| Fonts | PASS (107,856 B of 150 KB) | `src/assets/fonts/` + `SHA256SUMS`; licence texts need a reviewer |
| Mark, favicons | PASS | `components/brand/Mark.tsx`, `app/icon.svg`, `favicon.ico`, `apple-icon.png` (16 px render inspected) |
| Icons | PASS (33 original icons) | `components/icons/Icon.tsx`; used by Badge, Notice, ProblemState |
| Pressed style (D-06) | PASS | `globals.css` `button[aria-pressed="true"]`; non-colour cues: weight and ink bar |
| Motion tokens | PASS | `tokens.css` §7.1 values |
| Visual and sweep harness | Sweep PASS; visual regression NOT DONE | `e2e/sweep.spec.ts` (19 routes × 6 widths) |
| Base shared components (dialog, sheet, drawer, popover, tooltip, skeleton…) | NOT DONE: built with their first two real users (spec §10.2), from R3 | |
| Fixture API (§19.2) | PASS (2026-11-29, follow-up PR) | `e2e/fixture-api/` (29 scenarios incl. every Problem code), `playwright.fixture.config.ts`, `e2e/states/states.spec.ts` **26/26**; CI step in compose-smoke |
| D-14 (`public/` in Dockerfile) | N/A until `public/` exists (social image, R7) | |
| Firefox / WebKit projects (§19.3) | NOT DONE | |

## Exit gate

| Criterion | Status |
|---|---|
| Existing tests green with logged changes | PASS: unit 115 passed (8 auth-DB skipped locally, CI runs them); e2e **101/101**; contract change CC-02 logged |
| axe clean on components | PASS for components in use (axe suite over all routes); no standalone component harness yet |
| No policy violations | PASS: zero `securitypolicyviolation` on 12 pages; injected script and inline handler blocked |
| Text and overflow sweeps run | PASS: run; one real overflow found and fixed (`/docs/instrumentation` at 320 px); small SVG text recorded against D-07 (as low as 3.5 px), D-10, D-09 |

## Owner decisions
- 2026-11-29: CSP policy (incl. the `upgrade-insecure-requests` condition) and contract change CC-02 approved; stack approved for merge ("Approve, merge stack"). Independent security review of the CSP remains open (owner action list).
- Fixture API, visual baselines and Firefox/WebKit carried into the start of R2/R3.

## Fixed while building the fixture API
- Hostile telemetry (300-character unbroken service name) widened the trace page by 1,885 px: the waterfall service label could not shrink and the summary's services list could not wrap. Both now wrap (`TraceView.tsx`, `TraceDetail.tsx`); the hostile-telemetry state test guards it (AC-22).

## Findings logged for later milestones
- `ProblemState` renders a `/login` "Sign in" link for `unauthorized`, including on demo pages, where `/login` is 404 (T-22 risk). Fix with the demo rebuild (R6) or the shared problem state.
- Chart SVG text measured 3.5–9.2 px across widths (D-07, R4).
