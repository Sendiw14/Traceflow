# TRACEFLOW — Design tokens (Solid Time)

**Status:** R1b (2026-11-29). Replaces the M1 token draft (ADR-0007). **Source of truth:** `apps/web/src/styles/tokens.css`. Spec: redesign spec §6, §7.1.

## Rules
- `tokens.css` is the only place raw colour values live in `apps/web/src`; `src/styles/tokens.test.ts` fails on any hex or colour function elsewhere (standalone SVG/image assets exempt) and checks that the colours equal the CI script below.
- `docs/design/tools/contrast.py --check` runs in CI (web job): text ≥ 4.5, non-text ≥ 3, service colours ≥ 4.9 on paper/bench/wash with white text ≥ 5.5, and no service colour closer than 11.5 to `fault` (OKLab × 100) in normal vision or Machado 2009 protan/deutan/tritan simulation. Measured closest: **11.998** (slot 5 teal, deuteranopia).
- Tailwind reads tokens through `@theme inline` in `app/globals.css` (`bg-bench`, `text-ink-2`, `border-edge`, `bg-svc-3` …).

## Colour (one job each)
| Token | Value | Job | On white |
|---|---|---|---|
| `paper` | `#FFFFFF` | page | |
| `bench` | `#F1F2F6` | work surfaces, wells | |
| `rule` | `#D8DAE5` | decorative dividers only | 1.39 |
| `edge` | `#74788F` | control borders, axes | 4.35 |
| `ink` / `ink-2` / `ink-3` | `#171A45` / `#3B3F6B` / `#565B80` | text, structure, focus | 16.53 / 9.96 / 6.55 |
| `tape` | `#FFD21F` | playhead tag, primary fill; never text, never the only cue | 1.45 |
| `wash` | `#FFF1B8` | selection, hover, pressed | |
| `fault` / `fault-wash` | `#B8201E` / `#FCEAE9` | error only | 6.43 |
| `ok` | `#0A6641` | explicit ok status, successful action only | 7.02 |
| `svc-0`…`svc-5` | `#7445CE` `#4F6473` `#6E2B58` `#2A5CDA` `#3A2A8C` `#00756E` | service identity; slot = FNV-1a(name) % 6 (`lib/service-color.ts`; orders 2, gateway 3, inventory 5). Name always shown as text | ≥ 5.57 |

Pressed/selected (D-06): `wash` fill + weight 650 + 3 px inset ink bar (+ outline in forced colours), never colour alone.

## Space, radius, elevation, layers
Spacing uses Tailwind's 4 px scale; tokens exist only for the two values used in plain CSS (`space-2` 8, `space-4` 16). Radius by role: `bar` 2 (bars, tags), `control` 6, `overlay` 10, also as the classes `rounded-bar`, `rounded-control` and `rounded-overlay`. One overlay shadow, `0 8px 32px rgb(23 26 69 / 0.14)`, with a `rule` border. Layers: `z-sticky` 10 and `z-popover` 50. Dialogs, the drawer and the sheet use the browser's top layer and need no number.

Control heights: 40 px (`.btn`, `.field`), 44 px for the primary action, 32 px for `.btn-dense` (copy buttons inside data rows).

## Motion
Tokens in use: `dur-quick` 150, `dur-hover` 180, `dur-move` 240, `dur-panel` 260 ms and `ease-out` `cubic-bezier(.2,.7,.2,1)`. The home page's script-driven moves carry their own timings. Catalogue: `motion-spec.md`.

## Legacy aliases
Removed at R8 (AC-01). No pre-redesign token name remains in `src/`. Tokens that no page used were removed as well; add one back only together with its first use.

## Forced colours
A mark drawn only with a background (bar, service mark, playhead line, plot point) carries the class `tf-mark`, which gives it the system text colour. Pressed buttons and the current link get an outline.
