# Redesign review log (spec §20)

Severity: blocker, major, minor, polish. Evidence paths are relative to `docs/testing/screenshots/`.

## R3 — trace view (2026-11-30)

Pass 1 inspected the full R3 set at 375, 768 and 1440 px (14 states). Pass 2 is after the fixes. Both passes were by the author; no second reviewer was available.

| ID | Width | State | Severity | Finding | Fix | Re-check |
|---|---|---|---|---|---|---|
| R3-01 | all | any | major | Icon buttons stacked the icon above the label: global `.btn` was `inline-block` (unlayered CSS beats utilities) | `.btn` is `inline-flex` with a 4 px gap | pass 2, `selected-1440.png` |
| R3-02 | all | any | major | Duration labels were taller than the 12 px bars and spilled over their edges | bars 16 px (12 px on phones), labels vertically centred | pass 2, `parallel-1440.png` |
| R3-03 | 768 | missing-parent, hostile | major | Long service names wrapped one character per line ("invent/ory"; 300-character names became towers) | name and service each truncate on one line; full text stays in the DOM | pass 2, `hostile-768.png`; states spec asserts rows < 48 px |
| R3-04 | all | hostile | major | A bidirectional override in telemetry could reorder surrounding text (spec §18) | telemetry text in `<bdi>` (row names, services, H1, inspector heading, status message) | pass 2; states spec asserts `h1 bdi` |
| R3-05 | 768, 1440 | default, clock-skew | minor | Ruler labels collided (four 1-2-5 ticks on a narrow plot; the last label flipped onto its neighbour) | tick count by width (3 phone, 4 tablet, 6 wide); no label in the last 10 % of the plot | pass 2, `clock-skew-1440.png` |
| R3-06 | all | any | blocker (axe) | Row `aria-label` reordered the visible text (WCAG 2.5.3 label in name) | name comes from visible content; screen-reader-only "error" and duration | `a11y.spec.ts` green |
| R3-07 | 375 | any | minor, closed | Toolbar takes four rows of buttons on phones; first data row starts far down the page | fixed at R8: buttons show icons only under 768 px (names kept for screen readers) and the strip label has its own line | `trace-view.spec.ts`, first view at 360 |
| R3-08 | 375–1440 | not-found, error | minor, closed | Not-found and error states still use the pre-redesign look | fixed at R5: system views redesigned | `states.spec.ts` |
| R3-09 | 1440 | no selection | polish, closed | Empty inspector column is a large blank area | fixed at R4: the empty column says how to fill it | first view at 1440 |

## R7 — public home (2026-12-30)

Three passes over the page at 320, 360, 375, 768, 1024, 1440 and 1920 px plus interactive states, all by the author; no second reviewer was available.

| ID | Width | Severity | Finding | Fix | Re-check |
|---|---|---|---|---|---|
| R7-01 | 320 | major | Header pushed the page 7 px sideways, then 20 px after the outlined wordmark | Tighter header; smaller wordmark under 360 px | `home.spec.ts` widths |
| R7-02 | all | major | Bars restarted their arrival animation mid-turn (redrawing reorders them) | Animation settles once played or on first input | `hero-scroll-*.png` |
| R7-03 | 1024, 1440 | major | H1 and actions filled the pinned height | Size also capped by window height; wider text column | `first-view-1024.png` |
| R7-04 | all | major | In the trace specimens the time axis sat over the last rows | Specimen header is not sticky | `full-1440.png` |
| R7-05 | all | minor | Axis labels did not line up with the bars (4 to 8 px), also in the app's trace view | Header and playhead share the rows' padding and gap | `state-selected-1440.png` |
| R7-06 | all | minor | Pair labels hidden behind the next box in the map drawing | Wider steps | `full-1440.png` |
| R7-07 | 1440 | minor | Hatching beside "Parent span not received" suggested a duration | Removed | `state-request-4-1440.png` |
| R7-08 | phones | major | Layout shift 0.03: the headline rewrapped when Archivo arrived | Fallback faces with wide-text metrics | `home.spec.ts` late font |
| R7-09 | all | major | An error in the walkthrough took the whole page down | Its own error boundary with the still version | `home.spec.ts` forced error |
| R7-10 | all | minor | Home prefetched the demo's chart code (16 KB) | No prefetch for `/demo` links on public pages | `perf.mjs` |

## R8 hardening (2026-12-30)
Author review again; no second reviewer was available. "Also in R0" means the baseline build does the same, checked side by side.

| ID | Width | Severity | Finding | Fix | Re-check |
|---|---|---|---|---|---|
| R8-01 | all | major | Forced colours erased waterfall bars, service marks, playheads and plot points | `.tf-mark` keeps its colour; current page gets an outline | `states.spec.ts` |
| R8-02 | all | major | Without JavaScript, app and demo pages stayed on the loading skeleton (also in R0) | CSS shows the streamed content under `scripting: none` | `shell.spec.ts` (AC-24) |
| R8-03 | 412 and other phones | major | Layout shift up to 0.32 when the font arrived, because rows wrapped at another point | Fixed rows on phones for the demo header, page header, trace summary and strip; four sentences reworded | `fontswap.mjs`, 11 widths |
| R8-04 | 375 | major | One very long service name pushed every value of the phone tables out of view (also in R0) | Fixed table layout; names wrap | `states.spec.ts` |
| R8-05 | 1440 | major | One very long service name pushed the other columns of the services table out of view (also in R0) | Name columns wrap; numbers stay on one line | `states.spec.ts` |
| R8-06 | all | major | A trace that refreshes itself was replaced by the browser's error page when the network dropped (also in R0) | Automatic refresh waits while offline | `shell.spec.ts`, `breakit.mjs` |
| R8-07 | 1440 | major | Expanding 5,000 spans took 464 to 560 ms | Rows outside the window skip layout; row text computed once | `scale.mjs` |
| R8-08 | 1440 | minor | Sorting 200 rows rendered every cell again, slower than R0 | Rows are memoised | `scale.mjs` |
| R8-09 | phones | major | The span inspector's Close button could be pushed off by a long span name | Names wrap; the button keeps its size | `states.spec.ts` |
| R8-10 | all | minor | Right-to-left override characters in names reversed text around them | Names are isolated | `states.spec.ts` |
| R8-11 | all | minor | The settings confirmation sat in the corner and said "1 days" | Centred; correct wording | `states.spec.ts` |
| R8-12 | 375, 1440 | minor | "p95 (previous period)" left the chart's gutter under wide text spacing | Short end label; the legend keeps the full name | `sweep.mjs sizes` |
| R8-13 | 768 to 1024 | polish, open | Wide tables scroll sideways inside their own area | Kept: the page itself never scrolls sideways | `sweep.mjs sizes` |
| R8-14 | phones | polish, open | The trace summary is taller, since dates have their own line | Kept: this is what removed R8-03 there | first view at 360 |
| R8-15 | 320, 375 | major | Found by the first CI run: the percentile plot in the services table ran up to 63 px out of view on small phones | The plot moves under its label when it does not fit. The test had sometimes measured the loading skeleton; it now waits for the content | `states.spec.ts` fails on the old build, passes on the new one |
