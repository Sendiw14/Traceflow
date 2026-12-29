# TRACEFLOW — Typography (Solid Time)

**Status:** R1b (2026-11-29). Replaces the M1 draft (ADR-0007). Spec: redesign spec §6.2.

| Family | File (committed, `apps/web/src/assets/fonts/`) | Size | Role |
|---|---|---|---|
| **Archivo** variable, weight 100–900, width 62–125 | `archivo-latin-wdth-normal.woff2` from `@fontsource-variable/archivo@5.3.0` | 90,104 B | everything except IDs and code; `font-variant-numeric: tabular-nums` is set on `body` |
| **Atkinson Hyperlegible Mono** variable, weight 200–800 | `atkinson-hyperlegible-mono-latin-wght-normal.woff2` from `@fontsource-variable/atkinson-hyperlegible-mono@5.3.0` | 17,752 B | trace/span IDs, code, attribute keys and values only. No "µ" in the subset: never set durations in it |

Total 107,856 B (budget 150 KB). Licences: SIL OFL 1.1 (`OFL-archivo.txt`, `OFL-atkinson-hyperlegible-mono.txt`); hashes in `SHA256SUMS`. Loaded with `next/font/local` in `app/layout.tsx` (`--tf-font-archivo`, `--tf-font-atkinson-mono`, `display: swap`; Archivo preloaded, mono not preloaded). No runtime package, no CDN.

Width axis carries meaning: wide 112–125 public display, 100 reading and controls, 87.5 dense tables and waterfall labels (set with `font-stretch` where it is used).

| Style | Size / line height | Width, weight |
|---|---|---|
| display-xl (home H1) | `clamp(2.75rem, 6.4vw, 6.5rem)` / 0.98 | 125, 760 |
| display-l (chapter H2) | `clamp(2rem, 4vw, 3.75rem)` / 1.02 | 120, 720 |
| title (app and docs H1) | 1.5–2.25rem / 1.15 | 108, 700 |
| heading | 1.125rem / 1.3 | 100, 650 |
| reading | 1.125rem / 1.6, ≤ 72 ch | 100, 420 |
| body | 1rem / 1.55 | 100, 420 |
| ui | 0.875rem / 1.4 | 100, 500 |
| dense | 0.8125rem / 1.35 | 87.5, 500 |
| micro (floor) | 0.75rem / 1.3 | 100, 500 |
| mono | 0.8125rem / 1.5 | 450 |

**Fallback faces.** `globals.css` defines `tf-sans-fallback` (nine faces, one per width and weight range in use) and `tf-mono-fallback`, both measured against the real fonts, so text keeps its line breaks when a font arrives late. `next/font`'s single automatic fallback is off because it does not know the width axis. Check with `prototypes/r8/fontswap.mjs` after changing a font, a width or a weight.

No rendered text below 12 px anywhere, SVG included. Headlines use `text-wrap: balance`; check breaks at every test width. Characters outside the subsets (for example "→", "≈" in mono, non-Latin service names) fall back to the system stack. The styles above are applied page by page as pages are rebuilt (R3–R7).
