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
