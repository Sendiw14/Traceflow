# Solid Time redesign — R5 app complete (gate record)

**Date:** 2026-12-01 · **PRs (stacked):** #16 map → this PR · **Spec:** §11.5, §12.3, §12.7, §12.12–12.15

## Delivered
| Area | Change | Proof |
|---|---|---|
| Map (D-10) | HTML plates (no text < 12 px at any zoom; compact tabs below 70 %, the focused name shown), restrained dashed error overlay with counts in legend and details, icon zoom cluster + "Move view" popover, view follows keyboard focus, evidence links first, table selection focuses the details, Escape/Back return focus | `e2e/map.spec.ts` (D-10 keyboard path; text size and error stroke), J-04, axe, sweep (map removed from the known list) |
| Map layout bug (pre-existing) | Cyclic service graphs collapsed into one column 12,764 px to the right; back edges are now ignored when layering | `graph-layout.test.ts` ring of 50 |
| Analytics | Linear / Log scale radio group on latency (axis says "log scale"); percentiles in ink shades with dashes; previous period thinner dotted, labelled "(previous period)" | real-stack journeys, axe |
| Onboarding | Four numbered steps beside a status panel that stays visible on wide screens; break symbol → ok bar, closing once per browser session in 450 ms (Web Animations, static under reduced motion) | states specs (never-ingested, rejected), J-01 shape |
| Settings | Section names on the left, content on the right; one column on phones | states (read-only, failed run) |
| Sign-in | Form column + still aria-hidden flat trace on wide screens; texts unchanged; expired return path its own element | `login.spec.ts` (all states), J-06 |
| System views | One SystemState (break across a time axis, safe ways onward) for every 404/500; no stack traces; gated 404 unchanged | `profiles.spec.ts` (identical gated 404), smoke |

## Evidence
| Check | Result |
|---|---|
| Unit | 168 passed, 8 skipped (auth DB, CI only) |
| Real stack e2e incl. J-01 shape, J-04, J-06 login states, axe, sweep | **110/110** |
| Fixture specs | **32/32** |
| 50-service fixture map drawn after navigation | 176 ms (local; budget 1 s) |
| Screenshots | `docs/testing/screenshots/r5-app-complete/` (12 states × 375/768/1440) |

## Open (minor / polish, carried)
- Map "Move view" popover uses the browser's default popover position (no anchor positioning fallback yet).
- Analytics panel sizes still the pre-redesign grid; distribution and percentile table are side by side only where the old grid already did it.
- Neighbourhood drawing (service page) keep/cut still with the owner.

## Gate R5
J-01, J-04 and J-06 pass. **Owner approved R5 on 2026-12-01 ("Approve, merge").** Neighbourhood drawing keep-or-cut still open.
