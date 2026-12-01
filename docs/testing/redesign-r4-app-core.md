# Solid Time redesign — R4 app core (gate record)

**Date:** 2026-11-30 · **PRs (stacked):** #11 shell + Jump → #12 charts → #13 trace list → #14 overview → this polish PR
**Spec:** §11, §12.6, §12.8, §12.10, §12.11, §13, §14

## Defects
| ID | Fix | Proof | Status |
|---|---|---|---|
| D-07 chart text scaled with width (measured 3.5–9.2 px) | Only plot lines stretch (non-scaling strokes); labels, end labels, partial hatching and cursor are HTML ≥ 12 px in a reserved height | sweep at 6 widths with `chart.*` removed from the known list | PASS |
| D-08 (rest) phone list nine lines per trace; nav two rows | Three-line phone rows (typical 90 px); one-row phone bar | `shell.spec.ts` D-08 and 375 tests | PASS |
| D-11 text-only sidebar, no mark, glyph icons | Rail with mark, wordmark, icons, collapse with tooltips; drawer; glyphs in shared tables, chips, badges and trace view replaced | `shell.spec.ts`; screenshots | PASS (remaining glyphs in pages rebuilt at R5–R7) |
| D-13 19–29 tab stops before the first data control | "Skip to results" as the second tab stop on data pages | `shell.spec.ts` D-13: first trace link within 10 presses after it | PASS |
| M-10 new rows replaced the list on every refresh | Automatic refresh holds new rows behind "N new traces" | `states/trace-view.spec.ts` M-10 | PASS |

## Also delivered
Jump (Ctrl/⌘+K: routes, services through a guarded server action, "Open trace" for a 32-hex ID); rail preference cookie read by the server; measure strips with hatched withheld percentiles in the spec's wording (CC-03); aligned overview charts with a shared cursor; percentile range plots with legend; priority columns at middle widths; component CSS moved into `@layer components` (root cause of utilities being ignored).

## Evidence
| Check | Result |
|---|---|
| Unit | 167 passed, 8 skipped (auth DB, CI only) |
| Real stack e2e (journeys J-02/J-03/J-04, axe, sweep, shell) | **108/108** |
| Fixture states + trace view + M-10 | **32/32** |
| Screenshots | `docs/testing/screenshots/r4-app-core/` (9 page states × 375/768/1440, drawer, Jump, collapsed rail) |

## Open (minor / polish, carried)
- Trace list at 768 px still scrolls sideways inside its labelled region (Completeness at the edge).
- Phone filter disclosure for the trace list (§12.8) not built.
- Trace-view phone toolbar still several rows (R3-07).
- Neighbourhood drawing on service detail (§12.11) not built — it is on the spec's cut list; owner to decide keep or cut.
- Start times wrap in narrow "Recent traces" panels on the service page.

## Gate R4
Task gates (J-02 slow service → slow span; phone investigation through list, tree and table) and sweeps pass. **Owner approved R4 and CC-03 on 2026-11-30 ("Approve, merge").** The neighbourhood-drawing keep-or-cut question is still open.
