# Solid Time redesign — R3 trace view (gate record)

**Date:** 2026-11-30 · **Branch:** `redesign/r3-trace-view` · **Spec:** §7, §11.5, §12.9, §13–16

## What changed
- Overview strip with a local time window: pointer drag plus Zoom in, Zoom out, Earlier, Later, Reset; "Showing x to y of z"; aggregates rows above 240 lines and says so. It changes only on explicit actions.
- Sticky ruler (3, 4 or 6 ticks by width) with a tape playhead tag at the selected span's start offset, and a playhead line.
- Rows: service-colour tab, error icon + screen-reader "error", one-line truncated names, `<bdi>`-isolated telemetry; 16 px bars in the service colour (fault fill for errors with the service tab kept); duration labels inside, after or before the bar so they never leave the plot; dashed clipped ends; "outside the shown window"; clock skew kept off the axis.
- Inspector: beside the views from 1320 px; below with "Go to span details" (focuses its heading) from 768 px; under 768 px a bottom-sheet `<dialog>` opened by tapping a row or "Details". "Next error span" never opens it; Close returns focus to the row and keeps the selection; Escape closes the sheet first.
- "Show this span" when the selected span is outside the window.
- Header facts as a ruled strip; duration prominent with its basis.
- Keyboard contract and every test ID unchanged.

## Evidence
| Check | Result |
|---|---|
| Unit | 166 passed, 8 skipped (auth DB, CI only) — incl. `trace-zoom.test.ts` (7) |
| Real stack e2e incl. J-02, J-03, demo, mobile, a11y (axe), sweep | **101/101** |
| Fixture state + trace-view specs | **31/31** (zoom, playhead, show-span, placement at 1440/1024, phone sheet, hostile telemetry) |
| Screenshots | `docs/testing/screenshots/r3-trace/`: 14 states × 375/768/1440 + phone sheet |
| Video | `docs/testing/screenshots/r3-trace/keyboard-1440.webm` (keyboard-only: Next error span, arrows, Enter, Escape, zoom, reset) |
| Critique | two passes, `docs/testing/redesign-review.md` (6 fixed, 3 open minor/polish for R4/R5) |

## Large traces (fixture API, Chromium, macOS laptop)
| Spans | CPU | First rows after response | Keyboard-operable | Select | Expand/collapse | Budget (§16) |
|---|---|---|---|---|---|---|
| 1,000 | 1x | 670 ms | 700 ms | 43 ms | 16 ms | ≤ 2.5 s, ≤ 200 ms — PASS |
| 5,000 | 1x | 441 ms | 717 ms | 109 ms | 41 ms | ≤ 5 s, ≤ 200 ms — PASS |
| 5,001 (opens collapsed) | 1x | 193 ms | 529 ms | 29 ms | 3 ms | PASS |
| 1,000 | 4x | 424 ms | 864 ms | 29 ms | 28 ms | informational |
| 5,000 | 4x | 1,134 ms | 1,144 ms | 24 ms | 504 ms (collapse all) | informational: little headroom at 4x |

No virtualisation was added: measurements do not require it (spec §12.9).

## Not tested
Firefox, WebKit, real Safari and phones; VoiceOver/NVDA; forced-colours and colour-vision emulation on this screen (§15, due at R8); interaction to next paint at 4x for view switch.

## Gate R3
No open blockers or majors. **Owner reviewed the screenshots and the video and approved R3 on 2026-11-30 ("Approve, merge when green").**
