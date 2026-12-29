# Solid Time redesign — R7 public home and brand (gate record)

**Date:** 2026-12-30 · **Branch:** `redesign/r7-home` · **Spec:** §5 to 8, §11.1, §12.1, §16, §17

## Delivered
| Area | Change | Proof |
|---|---|---|
| Home (D-09) | Ten chapters built from the captured demo traces and the product's own trace rows; chapter ruler in the header | `landing.spec.ts` (T-02 to T-10), `home.spec.ts` |
| Shared drawings | One turn figure (home, sign-in, final call, social image); one architecture drawing (home, docs) | screenshots |
| Brand | Wordmark as outlines in header, footer, app shell and demo; mark, wordmark, lockup and one-colour SVGs | `apps/web/src/assets/brand/` |
| Metadata (rest of D-05) | Unique titles and descriptions; indexing, canonical, social tags, `robots.txt` and `sitemap.xml` read profile and public URL per request; `SoftwareSourceCode` data on `/` | `metadata.test.ts`, `home.spec.ts` on five profiles of one build |
| Social image | `public/og.png`, 1200 by 630, 70 KB, from `scripts/render-og.mjs`; `Dockerfile` copies `public/` (D-14) | `home.spec.ts` |
| Removed | Turn prototype with treatments B and C (ADR-0008); old hero, journey and mini waterfall | — |

## Evidence
Apple M4, macOS 27.3, installed Chrome 160 (Playwright's own Chromium is not installed on this machine).

| Check | Result |
|---|---|
| Typecheck, lint, build | PASS |
| Unit | PASS: 192 passed, 8 skipped (auth DB, CI only) |
| `home.spec.ts` | PASS: 19/19 |
| Landing, profiles, security, sign-in, docs | PASS: 36/36 |
| Fixture states | PASS: 32/32 |
| axe, 375 px reflow and title on `/` and docs | PASS: 16/16 |
| Route sweep, 19 routes at 6 widths | PASS, on **fixture data**, not the real stack |
| Real-stack journeys (demo, app, map, smoke, the rest of a11y and mobile) | **NOT TESTED**: Docker was not running |
| Assets from the built container (D-14) | **NOT TESTED**: Docker was not running |

### Budgets for `/`
| Budget | Limit | Measured |
|---|---|---|
| JavaScript (gzip transfer) | 177 KB | 163.6 KB, PASS |
| CSS | 25 KB | 11.4 KB, PASS |
| Illustration SVG (gzip) | 60 KB | 10.8 KB, PASS |
| Other origins | 0 | 0, PASS |
| Layout shift, phone | 0.02 | 0, PASS |
| Blocking time, phone, 4x CPU | 200 ms | 15 ms, median of 5, PASS |
| Interactions at 4x CPU | 200 ms | worst 88 ms across all runs, PASS |
| Stage scroll at 4x CPU | no task over 50 ms | none, about 60 frames per second, PASS |
| Turn drag at 4x CPU | no task over 50 ms | **FAIL, intermittent**: 2 of 10 first drags in the quieter retest (54 and 57 ms). A blank page has the same stall; the page's own share is 9 to 15 ms. Owner exception granted 2026-12-30. See below |
| Largest contentful paint | 2.22 s, **Lighthouse** mobile, median of 5 | **NOT TESTED** with Lighthouse (not installed; needs a download). `prototypes/r7/perf.mjs` with applied slow-4G and 4x CPU: 1.57 s, median of 5. The method differs, so this does not close the budget |
| Lighthouse SEO, `public-demo` | 95 | **NOT TESTED** |

### The missed turn drag budget
The long task is the first frame of the first drag. Retested on 2026-12-30 while the machine was quieter (idle CPU mostly 40 to 70%, with dips to 9%), against a blank page holding one slider.

| First drag | Blank page | Home |
|---|---|---|
| Tasks of 50 ms or more at 4x CPU, 10 runs each | 1 (50 ms) | 2 (54 and 57 ms) |
| Silent wait before the browser handles the mouse move, no CPU slowdown, 5 traces each | 24 to 51 ms | 24 to 34 ms |
| CPU used by that whole frame, no CPU slowdown | 1.1 to 1.5 ms | 3.0 to 4.1 ms |
| Rest of the frame at 4x CPU, without the wait | 1.2 to 3.6 ms | 9.1 to 15.4 ms |

- **The wait is not caused by the page.** Every traced first drag has it, on the blank page too, before any page script runs. Why Chrome waits there is not known. It was seen only in automated Chrome 160; a drag by hand was not measured.
- Home adds 9 to 15 ms on top at 4x CPU, which is sometimes enough to pass 50 ms. No code was changed: making the page faster would not remove the wait.
- This replaces an earlier note here that the stall was specific to this page. That rested on 4 clean runs of the blank page, which was too few.
- Hiding the drawing, its blur or everything below the hero made no difference (4 of 8 runs each, against 5 of 8 as built, on the busy machine).

## Deviations from the spec
- The no-script figure is chosen in CSS (`scripting: none`), not with `<noscript>`.
- The chapter ruler becomes the Sections list below 1180 px, where eight labels no longer fit.
- The hero's table of spans sits after the pinned stage, not inside it.

## Open
- **D-15, `BLOCKED`:** no private channel for vulnerability reports has been supplied. The site links only to the security docs.
- CI on the redesign pull request fails on its image scan (operating-system packages). It is outside R7 and must be fixed before a merge to `main`.
- Largest start-up task on the throttled phone is about 106 ms (median). No R7 budget covers it.

## Gate R7
T-02 to T-10 pass. One budget is missed at times (turn drag, first frame) because of a wait inside Chrome; the owner granted an exception for it (AC-14). The two Lighthouse rows, the real-stack journeys and the container assets are still not tested. **Owner approved R7 on 2026-12-30 ("Accept and commit").**
