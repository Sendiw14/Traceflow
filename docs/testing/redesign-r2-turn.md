# Solid Time redesign — R2: the Turn prototype (gate record)

**Date:** 2026-11-29 · **Branch:** `redesign/r2-turn` · **Spec:** redesign spec §5, §7, §8, §16
**Data:** `DEMO_TRACES.parallel` unchanged (9 spans, 3 services, 23.1 ms root, two inventory branches side by side).

## What exists

| Deliverable | Status | Evidence |
|---|---|---|
| Geometry module `src/features/solid-time/geometry.ts` (orthographic yaw/pitch; X time, Y rows from the product's `buildTree` + `flatten`, Z service layer by first appearance) | PASS | `geometry.test.ts`, **44 tests**: for all five scenarios at t = 0, .25, .5, .75, 1 (studio and portrait poses) projected X-length ratios equal duration ratios to 0.001; at t = 1 `x = x0 + k·start` and `width = k·dur` within 0.5 px, depth collapses, row order equals the flattened order; deterministic; every box inside the viewport; missing parent is a break row, never a box; open-span readout `start ≤ T < end` incl. edges; caption numbers (0.6 to 22.3 ms) computed from the data |
| L1 client SVG renderer `TurnFigure.tsx` with three treatments | PASS | same geometry for all three; colours are tokens; 2 px floor; parent→child connectors, layer labels, root dimension line, tape cross-section |
| Working prototype with View and Time sliders | PASS (Chromium) | `apps/web/prototypes/turn/` (Vite, **not an app route**, not shipped): `pnpm -C apps/web proto:turn` → http://127.0.0.1:5180; readout "At 12.0 ms, 9 spans are open." |
| Screenshots, 375 and 1440, both poses | PASS | `docs/testing/screenshots/r2-turn/` (12 images, `prototypes/turn/shots.mjs`) |
| L2 WebGL spike | NOT DONE: not justified (below) | |
| G-3D evidence | N/A unless L2 is chosen | |

Iteration notes (what the first renders showed and what changed): the first pose (yaw 0.62) made long bars dive diagonally and the layers did not read as layers; raising farther layers collided with row order. Final: gentler yaw 0.30, pitch 0.62 (portrait 0.22/0.70), first service at the back, so rows and layers step down toward the viewer as one cascade; opaque face shading so nothing shows through.

## Candidates

| | A — studio model | B — drafted axonometric | C — layered planes |
|---|---|---|---|
| Object, 1440 | `studio-object-1440.png` | `drafted-object-1440.png` | `planes-object-1440.png` |
| Object, 375 | `studio-object-375.png` | `drafted-object-375.png` | `planes-object-375.png` |
| Waterfall (t = 1) | `studio-waterfall-*.png` | `drafted-waterfall-*.png` | `planes-waterfall-*.png` |
| Legibility at 375 | Good: solid service colours carry identity at small size | Weaker: colour only on a thin front face; white tops dominate | Fair: planes crowd the narrow frame |
| True scale readable | Yes: dimension line and cross-section | Yes, the most "measured" look | Yes |
| Recognisable without the logo | Strongest: cascade of coloured solids + tape playhead | Distinct, but closer to generic technical drawing | Distinct; planes explain "layer = service" best |
| Flattening convincing | Yes: top and end faces vanish, fronts become the product bars | Yes, but the jump from white solids to coloured bars is larger | Yes; planes disappear behind the bars |
| Cost | SVG only; one blur filter for the contact shadow | SVG only, cheapest | SVG only; most shapes |

**Recommendation: A (studio model) in L1 SVG**, keeping B's ink dimension line (already in A). Weaknesses of A: the lightened top faces read as a paler tint of the service colour (the hue stays the same); the contact shadow uses a blur filter (cost to measure at R7); labels are placed per layer, not yet tested with long service names.

**L2 (WebGL/OGL): recommend no-go.** SVG already delivers matte solids, shading, contact shadow and the translucent cross-section. WebGL would add only softer light, at the price of a new runtime dependency (OGL, last release January 2025), a lazy chunk, and the G-3D checks. Per spec §8.7, L1 in the chosen treatment is then the product.

Spec note for the owner: treatment B as specified has "a hatched ground", but law 3 reserves hatching for "not whole". The prototype uses a dotted ground instead.

## Not tested
Drag frame rate and long tasks at 4x CPU (to measure when the hero is built at R7; geometry for 9 spans is trivial); reduced-motion buttons and MO-01/MO-02 (R7); Firefox/WebKit; real phones.

## Decisions (gate R2)
- 2026-11-29, owner: **treatment A, no WebGL** ("A, no WebGL"). Recorded in [ADR-0008](../adr/0008-turn-l1-svg-no-webgl.md).
