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
| R3-07 | 375 | any | minor, open | Toolbar takes four rows of buttons on phones; first data row starts far down the page | open: compact phone toolbar with the app shell at R4 (D-11, D-13) | — |
| R3-08 | 375–1440 | not-found, error | minor, open | Not-found and error states still use the pre-redesign look | open: system views at R5 (§12.15) | — |
| R3-09 | 1440 | no selection | polish, open | Empty inspector column is a large blank area | open: consider a short "how to read this" note at R4 | — |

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
