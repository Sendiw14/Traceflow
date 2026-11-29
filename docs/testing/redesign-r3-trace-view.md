# Solid Time redesign — R3 trace view (progress record, not yet at gate)

**Date:** 2026-11-30 · **Branch:** `redesign/r3-trace-view`

## Done
- Pure helpers `lib/trace-zoom.ts` (window zoom/pan/drag, 1-2-5 ticks, bar clipping and label placement) with 7 tests.
- Trace view rebuilt: overview strip with time-window zoom (drag plus Zoom in/out, Earlier, Later, Reset; "Showing x to y of z"; aggregated above 240 rows and says so), sticky ruler with tape playhead tag, rows with service-colour tab, error icon + "error" text, dimension bars whose duration label never leaves the plot, dashed clipped ends, "outside the shown window", clock skew kept off the axis, phone two-line rows; inspector beside the views from 1320 px, below with "Go to span details" from 768 px, bottom sheet `<dialog>` under 768 px (Next error span does not open it; Close returns focus to the row). Header facts restyled as a ruled strip. Keyboard contract unchanged.
- Fixed while building: `.btn` was `inline-block` (unlayered) and stacked icons over labels; row `aria-label` broke WCAG 2.5.3 (axe) and was removed.

## Tests (local)
Unit 166 passed (8 auth-DB skipped). Real stack: a11y, journeys (J-02, J-03), demo, mobile specs 56/56 after the axe fix; a full real-stack run before that fix was 99/101 (the two axe failures, now fixed). Fixture: states + new `e2e/states/trace-view.spec.ts` (zoom, playhead, show-span, placement, phone sheet) **31/31**.

## Large-trace measurements (fixture API, Chromium, macOS laptop)
| Spans | CPU | First rows after response | Keyboard-operable | Select | Expand/collapse | Budget |
|---|---|---|---|---|---|---|
| 1,000 | 1x | 670 ms | 700 ms | 43 ms | 16 ms | 2.5 s / 200 ms — PASS |
| 5,000 | 1x | 441 ms | 717 ms | 109 ms | 41 ms | 5 s / 200 ms — PASS |
| 5,001 (opens collapsed) | 1x | 193 ms | 529 ms | 29 ms | 3 ms | PASS |
| 1,000 | 4x | 424 ms | 864 ms | 29 ms | 28 ms | informational |
| 5,000 | 4x | 1,134 ms | 1,144 ms | 24 ms | **504 ms** (collapse all 5,000 rows) | 200 ms is an unthrottled budget; 4x shows headroom is small |

## Left for the R3 gate
Full real-stack run after the last fixes; sweep run; screenshot set (375/768/1440, all states) and a video for the owner; two critique passes in `docs/testing/redesign-review.md`; 768 px check; demo trace page check; hostile-telemetry look.
