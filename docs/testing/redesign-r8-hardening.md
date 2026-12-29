# Solid Time redesign: R8 hardening (gate record and final report)

**Date:** 2026-12-30 · **Branch:** `redesign/r8-hardening` (not pushed, merged or deployed when this record was signed) · **Spec:** §14 to 22, 24 to 26

## 1. Summary
The frontend redesign is built through R8. All local suites pass on the final code in three browser engines, against the real local stack. R8 found and fixed 12 faults, 9 of them major.

**The owner signed off R8 on 2026-12-30, with an exception for one missed budget** (Lighthouse largest paint). Still open: visual baselines do not exist, there is no private channel for vulnerability reports, and several checks need devices or accounts that were not available. Section 9 lists them all.

**Conditions:** Apple M4, 10 cores, macOS 27.3, Node 24.11.1 (the image uses Node 26). Playwright 1.65.1 with its own Chromium 159, Firefox 159 and WebKit 27.2. Real stack: `compose.yaml` in a separate Colima virtual machine with generated demo traffic. State tests use the fixture API. No CI run covered this code when the record was signed.

## 2. Milestones
| Milestone | Result | Record |
|---|---|---|
| R0 baseline | Approved | [`redesign-r0-baseline.md`](redesign-r0-baseline.md) |
| R1a truth fixes, R1b foundations | Approved | [`r1a`](redesign-r1a-truth-fixes.md), [`r1b`](redesign-r1b-foundations.md) |
| R2 turn, R3 trace view | Approved | [`r2`](redesign-r2-turn.md), [`r3`](redesign-r3-trace-view.md) |
| R4 app core, R5 app complete | Approved | [`r4`](redesign-r4-app-core.md), [`r5`](redesign-r5-app-complete.md) |
| R6 docs and demo, R7 home | Approved | [`r6`](redesign-r6-docs-demo.md), [`r7`](redesign-r7-home.md) |
| R8 hardening | Approved, with the largest-paint exception | this file |

## 3. Checks on the final code
| Check | Result |
|---|---|
| Playwright, real stack, Chromium | PASS: 135 of 135 |
| Playwright, real stack, Firefox and WebKit (five specs each) | PASS: 112 passed, 2 skipped (layout shift can only be measured in Chromium) |
| Playwright, fixture states | PASS: 51 of 51 |
| Unit, with a test sign-in database | PASS: 200 of 200 |
| Typecheck, lint, generated API types unchanged | PASS |
| Contrast and colour script | PASS: closest service colour to `fault` is 11.998 (limit 11.5) |
| axe, 74 scans of routes and states at 375 and 1440 px | PASS: 0 violations |
| Page width, text size, target size: 220 views | PASS: no sideways page scroll, 200% zoom and wide text spacing included |
| Reduced motion and interruption, 14 routes | PASS |
| Late fonts, 11 widths from 360 to 1920 px | PASS: no view over 0.02 |
| Break-it list (spec §26.4) | PASS. Not covered: WebGL context loss, because there is no WebGL |
| Secrets (gitleaks) | PASS for this branch and the changed files. One reviewed false positive remains on old backup branches |

One Firefox test (`demo.spec.ts`, open a trace from the list) failed once under load: a click did nothing. It then passed 76 repeats and the full rerun. **The cause is not known.**

## 4. Budgets
Limits come from spec §16.

| Budget | Limit | Measured | Result |
|---|---|---|---|
| Largest paint, Lighthouse 12.8.2 mobile, median of 5 | `/` 2.22 s, `/docs` 2.23 s, getting started 2.22 s, `/demo` 2.5 s | 2.86 s, 2.86 s, 2.85 s, 3.01 s | **FAIL**, owner exception granted 2026-12-30 |
| Layout shift, same runs | 0.02 | 0 in all 20 runs | PASS |
| Blocking time, same runs | 200 ms | 19 to 29 ms | PASS |
| JavaScript per route | R0 + 25 KB, at most 200 KB | highest 163.9 KB (trace view, +13.5) | PASS |
| CSS | 25 KB | 11.7 KB | PASS |
| Fonts | 150 KB | 107.9 KB | PASS |
| Illustration SVG on `/` | 60 KB | 10.8 KB (R7) | PASS |
| List of 200 traces, 4x CPU: longest load task | 150 ms | 140, 142, 146 and 156 ms, each a median of 9 | **At the limit**, 1 of 4 over |
| List of 200 traces, 4x CPU: sort | 200 ms, and at most 20% slower than R0 | 144 to 152 ms (R0 on the same machine 152 to 192) | PASS |
| 1,000 spans: first rows, then keyboard | 2.5 s | 0.83 s, 0.89 s | PASS |
| 5,000 spans: first rows, then keyboard | 5 s | 1.43 s, 1.64 s | PASS |
| 5,000 spans: select, collapse | 200 ms | 80 ms, 40 ms | PASS |
| 5,000 spans: expand everything | 200 ms | medians 192 ms and about 190 ms; single runs 160 to 232 ms | **At the limit** |
| 50-service map | 1 s | 71 ms | PASS |
| Turn drag on `/` | no task over 50 ms | not repeated at R8 | Exception granted at R7 |

### The missed largest-paint budget
- **Cause:** the 88 KB Archivo font. R0 used system fonts. Lighthouse's default mode simulates a slow phone from a fast load and counts the font before the text, even though the text is already drawn in the fallback face.
- **With the slow network really applied** (Lighthouse devtools throttling, 3 runs each), old and new are equal: `/` 1.49 to 1.67 s then, 1.56 to 1.67 s now; `/docs` 1.48 to 1.65 s then, 1.53 to 1.58 s now; `/demo` 1.90 to 1.99 s then, 1.69 to 1.78 s now.
- **Not enough on its own:** loading the font later (saves about 0.15 s in the simulation). Without any web font `/docs` reaches 2.17 s, but `/` still takes 2.52 s.
- **Owner decision, 2026-12-30:** exception accepted for these four routes at the values above. The other choice was a font tool to cut the file down, which would probably not reach the limit.

## 5. Acceptance criteria
| ID | Status | Evidence |
|---|---|---|
| AC-01 | PASS | [`screenshots/r8-hardening/`](screenshots/r8-hardening/); no old token, unused component or TODO found in `src` |
| AC-02 | PASS | [`contract-inventory.md`](../design/contract-inventory.md); three replaced test IDs are CC-04 |
| AC-03 | **BLOCKED** | Local runs pass and no assertion was removed. Needs a CI run, and the owner's approval of CC-04 |
| AC-04 | PASS, D-15 **BLOCKED** | D-01 to D-04, D-12: [`r1a`](redesign-r1a-truth-fixes.md). D-06: [`r1b`](redesign-r1b-foundations.md). D-07, D-08, D-11, D-13: [`r4`](redesign-r4-app-core.md). D-10: [`r5`](redesign-r5-app-complete.md). D-05, D-09: [`r7`](redesign-r7-home.md). D-14: section 6. D-15 needs a private contact from the owner |
| AC-05 | PASS | `sweep.mjs axe` |
| AC-06 | PASS | J-01 to J-06 specs; keyboard journeys show no hidden focus and no trap; [keyboard video](screenshots/r3-trace/keyboard-1440.webm) of the trace view (R3) |
| AC-07 | PASS | `sweep.mjs sizes`, `sweep.spec.ts` |
| AC-08 | PASS | `sweep.spec.ts` |
| AC-09 | PASS locally | `docs/design/tools/contrast.py --check`; the CI output is still to come |
| AC-10 | PASS | `motion.mjs`, `home.spec.ts` |
| AC-11, AC-12 | PASS | `geometry.test.ts`, `service-color.test.ts` |
| AC-13 | PASS | `landing.spec.ts` |
| AC-14 | PASS, with owner exceptions | Largest paint (R8) and turn drag (R7), section 4. Two more budgets sit at their limit and have no exception |
| AC-15 | PASS | `fontswap.mjs`, `smoke.spec.ts`, Lighthouse |
| AC-16 | PASS | `security.spec.ts` in three engines |
| AC-17 | PASS | `sweep.spec.ts`, `home.spec.ts` |
| AC-18 | PASS | `sweep.spec.ts` |
| AC-19 | PASS | `home.spec.ts` on one build; Lighthouse SEO 100 on all 8 public pages |
| AC-20, AC-21 | PASS | `profiles.spec.ts`; `security.spec.ts`, `smoke.spec.ts` |
| AC-22 | PASS | `states.spec.ts` |
| AC-23 | PASS, at the limit | Section 4 |
| AC-24 | PASS | `shell.spec.ts`, `home.spec.ts`. On phones the app menu button does nothing without JavaScript |
| AC-25 | PASS | Three engines. Safari, iOS and Android were not tested |
| AC-26 | PASS | Section 6 |
| AC-27 | PASS | Claim table in [`r1a`](redesign-r1a-truth-fixes.md); stale status lines corrected at R8 |
| AC-28 | PASS | [`redesign-review.md`](redesign-review.md): no open blocker or major. The author did every review |
| AC-29 | PASS | No new dependency. The Go findings are fixed, section 6 |
| AC-30 | PASS | R0 to R8 approved by the owner; each approval is in its gate record |
| AC-31 | PASS | [`motion-spec.md`](../design/motion-spec.md) §7 and §8. MO-10, 11, 13, 14 and 19 were not built, so nothing ships without a row |
| AC-32 | **BLOCKED** | No baselines. They must be drawn on Linux: in CI (a push) or in the Playwright Docker image (a download) |
| AC-33 | PASS, screen reader **NOT TESTED** | [`accessibility-matrix.md`](../design/accessibility-matrix.md), with a VoiceOver script |

## 6. Container and supply chain
| Check | Result |
|---|---|
| One web image serves local, public demo, operator and unset profiles, read-only | PASS: each route is open or closed as its profile requires |
| `og.png`, `icon.svg`, `robots.txt`, `sitemap.xml` from the image (D-14) | PASS. The sitemap exists only in the public demo |
| Behind Caddy | PASS: every security header once; 67.6 KB of HTML becomes 23.1 KB (gzip) or 12.2 KB (zstd); the ingest path answers 404 |
| Container logs | PASS: no errors with a read-only file system |
| Trivy, web image | PASS after the `Dockerfile` updates busybox (CVE-2026-124747) |
| Trivy, Go service and demo images, `go.mod` files | PASS after [pull request 19](https://github.com/Sendiw14/Traceflow/pull/19) updates Go to 1.27.5 and `golang.org/x/net` to 0.64.0. Before it: FAIL (CVE-2026-97044, 97048, 97049, 97050, 97053) |
| `pnpm audit`, shipped packages | PASS: none known |
| `pnpm audit`, development packages | 4 findings (1 critical, 2 high, 1 low) in the lint tool. The three serious ones affect Windows only. None is in the image |

**Rollback:** run the previous image references. Restore the database backup only if a migration ran; this redesign has none. See `docs/runbooks/deployment.md`.

**Dependencies:** no runtime or development package was added, removed or updated since R0. New files that need a licence note are the two fonts (SIL OFL 1.1), in [`asset-inventory.md`](../design/asset-inventory.md).

## 7. What changed at R8
- **Faults fixed:** R8-01 to R8-12 in [`redesign-review.md`](redesign-review.md). Three of them (no-script pages, long service names, offline refresh) were already in the old version.
- **Removed:** the old colour and spacing tokens and the utility names built on them. Two functions that only tests use (`selectWindow`, `barGeometry`) stay, because removing them would delete assertions.
- **Tests:** ten added. None removed, skipped or loosened. Every assertion changed since R0 is in [`contract-changes.md`](../design/contract-changes.md): CC-01 to CC-04.
- **CI file:** browser jobs now install and run three engines. **NOT TESTED** when this record was signed; see section 9.

## 8. Before and after
- **Before (R0):** one folder per route in [`screenshots/`](screenshots/).
- **After (R8):** [`screenshots/r8-hardening/`](screenshots/r8-hardening/), every route and system view at 375 and 1440 px.
- **Steps between:** `r2-turn` to `r7-home` in the same folder. The only recording is the R3 keyboard video.

## 9. Open: NOT TESTED or BLOCKED, and what each needs
| Item | Status | Needs |
|---|---|---|
| Approval of the three replaced test IDs (CC-04) | BLOCKED | Owner |
| CI on this code, three-engine job included | NOT TESTED when this record was signed | Runs on [pull request 4](https://github.com/Sendiw14/Traceflow/pull/4). The first full run passed the image scan and 247 browser tests in three engines, and found R8-15. Every job must pass before the merge |
| Visual baselines (AC-32) | BLOCKED | CI, or approval to download the Playwright image |
| Private vulnerability channel; `SECURITY.md` and `CONTRIBUTING.md` (D-15) | BLOCKED | A contact from the owner |
| Screen reader | NOT TESTED | A person with VoiceOver; the script is ready |
| Real Safari, iPhone, Android | NOT TESTED | Devices |
| Real GitHub sign-in | NOT TESTED | An OAuth app and account |
| User sessions, field speed data, public deployment | NOT TESTED | People and a public server |
| A second reviewer, for the design and for the security policy | NOT TESTED | Someone other than the author |
| Neighbourhood drawing on the service page (spec §12.11) | Not built | Owner: build it or drop it |

## 10. Remaining risks
- The two budgets at their limit can fail on a slower or busier machine.
- WebKit from Playwright is not Safari. iOS can differ, above all in sheets, sticky headers and address-bar height.
- The unexplained Firefox click in section 3.
- The no-script rule relies on how React names its streamed blocks (`S:`). A React update could change that; `shell.spec.ts` would catch it.

## 11. How to run and review
```bash
scripts/readme-quickstart.sh
```
Then open `http://127.0.0.1:3000`. All test commands are in [`apps/web/e2e/README.md`](../../apps/web/e2e/README.md).

Suggested order: `/` on a phone width and a wide window, `/demo`, one trace with an error, `/app/map`, `/docs`.

## Gate R8
Nothing here is certified as free of faults. **Owner signed off R8 on 2026-12-30 ("Accept and commit").** The sign-off covers this record and the largest-paint exception. It does not cover a push, a merge to `main`, a release, or CC-04.
