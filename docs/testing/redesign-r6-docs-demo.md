# Solid Time redesign — R6 docs and demo (gate record)

**Date:** 2026-12-01 · **Branch:** `redesign/r6-docs-demo` · **Spec:** §11.3, §11.4, §12.2, §12.4, §12.5

## Delivered
| Area | Change | Proof |
|---|---|---|
| Docs shell | Ruled version banner; nav with the rail's current style; reading type (title in the title style, 1.0625 rem / relaxed body, 72 ch lead); on-page contents with a tape playhead at the current heading (`aria-current="location"`); ruled callouts with icons; bench code blocks; icon prev/next | `docs.spec.ts` (banner text, one H1, anchors, `aria-current`, prev/next, copy "Copied", commands, D-01 status), axe, sweep |
| Demo shell | Ink band with the exact text (T-13), sticky (static under 640 px tall); header with Demo navigation, Docs, GitHub; no private links (T-22) | `demo.spec.ts`, isolation unit test |
| Demo "Start here" | Slowest request, latest error and a missing-parent trace, each shown only when the current data has one; all `/demo/traces/…` | new spec in `demo.spec.ts` (links stay in the demo and open a trace) |
| Demo error states | `ProblemState signIn={false}` on demo pages (shared charts and trace detail too): no `/login` link even for an unauthorized error (finding logged at R1b) | screenshot of the demo with the API unreachable shows Retry only |
| Demo charts | The aligned charts span the full width (a leftover two-column wrapper squeezed them) | screenshots |

The demo trace page uses the R3 trace view with demo links and the R5 not-found state.

## Evidence
| Check | Result |
|---|---|
| Unit | 168 passed, 8 skipped (auth DB, CI only) |
| Real stack e2e incl. **J-05** (public demo, no private path), docs tests, axe, sweep | **111/111** |
| Fixture specs | **32/32** |
| Screenshots | `docs/testing/screenshots/r6-docs-demo/` (4 docs pages + demo + demo service × 375/768/1440, demo trace) |

## Open (minor)
- Docs tables scroll inside `.table-wrap` but the region is not yet labelled or focusable (spec §12.2).
- Demo header wraps to two rows at 375 px (Docs and GitHub under the demo links).

## Gate R6
J-05 and the docs tests pass. **Owner approved R6 on 2026-12-01 ("Approve, merge").**
