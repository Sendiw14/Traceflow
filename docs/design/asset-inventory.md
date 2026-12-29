# TRACEFLOW — Asset Inventory and Provenance (M1-D3)

**Status:** checked at R8 (2026-12-30) · **Spec:** §9.1, redesign spec §9
Rule: every shipped asset has provenance, licence, hash, and an owner.

**What ships is the second table (ST-01 to ST-08).** The first table is the 2026-11-22 plan and is kept for its history only: none of its rows was imported or drawn under that name. The fonts, icons, mark and social image were replaced by ST rows, and the home and architecture drawings are built by code from captured demo traces.

| ID | Asset | Type | Source / provenance | Licence | Redistribution in repo | Hash/version | Status |
| --- | --- | --- | --- | --- | --- | --- | --- |
| AS-01 | Inter (variable, latin subset) | Font | Upstream rsms/inter release archive (official) | SIL OFL 1.1 | Allowed with `OFL.txt` + copyright; no reserved-name rename | recorded at import | NOT YET IMPORTED |
| AS-02 | JetBrains Mono (variable, latin) | Font | Upstream JetBrains/JetBrainsMono release | SIL OFL 1.1 | as AS-01 | at import | NOT YET IMPORTED |
| AS-03 | Instrument Serif (Regular, Italic, latin) | Font | Upstream Google Fonts repo (Instrument Type) — *source archive, not the CDN* | SIL OFL 1.1 | as AS-01 | at import | NOT YET IMPORTED |
| AS-04 | TRACEFLOW mark + wordmark | SVG logo | Original, authored in-repo (spec in `identity.md` §4) | Project licence (Apache-2.0 for code/docs); brand-use note: name/logo not licensed for impersonation — owner decision pending | n/a (original) | git SHA | NOT YET AUTHORED |
| AS-05 | Favicon set (SVG, 32, 180) | Images | Derived from AS-04 | as AS-04 | n/a | git SHA | NOT YET AUTHORED |
| AS-06 | Hero trace-line illustration | Inline SVG | Original; generated from repository synthetic fixture trace | Apache-2.0 | n/a | fixture version + SHA | NOT YET AUTHORED |
| AS-07 | Signal-path section dividers, empty-state and 404 illustrations | Inline SVG | Original | Apache-2.0 | n/a | git SHA | NOT YET AUTHORED |
| AS-08 | Icon set (≈24 glyphs) | SVG | **Option A:** original on 24-grid. **Option B:** Lucide (ISC, upstream lucide-icons) — copy individual SVGs only with licence notice | A: Apache-2.0; B: ISC (to verify; requires notice file) | A n/a; B allowed with notice | per icon / version | DECISION PENDING (ADR at M2) |
| AS-09 | Open Graph / social image | PNG | Rendered from AS-04/AS-06 | Apache-2.0 | n/a | git SHA | NOT YET AUTHORED |
| AS-10 | Synthetic fixture JSON for hero/journey | JSON | Generated from `examples/demo-system` run (Opus) | Apache-2.0 | n/a | fixture version | BLOCKED on demo system (M3) |
| AS-11 | Code-highlighting theme (build-time) | CSS tokens | Own theme using design tokens (no third-party theme) | Apache-2.0 | n/a | git SHA | NOT YET AUTHORED |

## Solid Time assets (R1b, 2026-11-29) — supersede AS-01..AS-05 and AS-08 above (ADR-0007)
| ID | Asset | Source / provenance | Licence | SHA-256 | Status |
| --- | --- | --- | --- | --- | --- |
| ST-01 | Archivo variable, latin, wdth+wght (`src/assets/fonts/archivo-latin-wdth-normal.woff2`, 90,104 B) | `npm pack @fontsource-variable/archivo@5.3.0`, file `files/archivo-latin-wdth-normal.woff2` | SIL OFL 1.1 (`OFL-archivo.txt`, from the package `LICENSE`) | `e3a28eade21a900c7155a247757f4b2834c07bb7ef07ad7efa55cebaac1e8f5e` | IMPORTED |
| ST-02 | Atkinson Hyperlegible Mono variable, latin, wght (`atkinson-hyperlegible-mono-latin-wght-normal.woff2`, 17,752 B) | `npm pack @fontsource-variable/atkinson-hyperlegible-mono@5.3.0` | SIL OFL 1.1 (`OFL-atkinson-hyperlegible-mono.txt`) | `2706b1ee4f452e744ea91f7e4908cbde9c5d35521bf5ffffc71a382a2de89613` | IMPORTED |
| ST-03 | Mark (`components/brand/Mark.tsx`, `src/app/icon.svg`) | Original, authored in-repo | Apache-2.0 (brand-use note pending owner) | git SHA | AUTHORED |
| ST-04 | `src/app/favicon.ico` (16/32/48 PNG), `src/app/apple-icon.png` (180, opaque) | Rendered from ST-03 by `apps/web/scripts/render-icons.mjs` | as ST-03 | git SHA | AUTHORED |
| ST-05 | Icon set, 33 icons (`components/icons/Icon.tsx`) | Original drawings, 24 grid, 1.75 px stroke, 45° elbows; no icon library, no traced drawings | Apache-2.0 | git SHA | AUTHORED |
| ST-06 | Wordmark, lockup and one-colour versions (`src/assets/brand/*.svg`; `Lettering` in `components/brand/Mark.tsx`) | Lettering is Archivo (ST-01) at 118% width, weight 700, with its own kerning, converted to outlines through Chrome's PDF output on 2026-12-30 | Artwork Apache-2.0 (brand-use note pending owner); letterforms from an OFL 1.1 font | git SHA | AUTHORED |
| ST-07 | Social image `public/og.png` (1200 by 630, 70 KB) | Rendered from the real home page by `apps/web/scripts/render-og.mjs` | Apache-2.0 | `20f7509c12e6dd2b176adf186a9c083c40365d0eee5cfd4e4433f6a6bae8f148` | AUTHORED |
| ST-08 | Architecture drawing (`components/site/ArchitectureFigure.tsx`), used on `/` and `/docs/architecture` | Original; real HTML text | Apache-2.0 | git SHA | AUTHORED |

Reviewer (not author) confirmation of ST-01/ST-02 licence texts: pending (gate R1b).

## Not used (explicit)
Stock photography, stock illustration, AI-generated imagery, third-party UI kits, Google Fonts/Adobe Fonts CDN links, Lottie/third-party animation files, trademarked logos (including GitHub's mark beyond the permitted GitHub-sign-in button — follow GitHub's current brand guidelines at M5 and record the licence), reference-site artwork.

## Privacy / performance constraints
No third-party network requests from any route for assets (fonts, icons, images, analytics). Image/SVG budgets: each illustration ≤ 20 KB SVG gz; total public-route critical assets ≤ 150 KB fonts + ≤ 60 KB SVG (targets, **NOT TESTED**).

## Import procedure (M5)
1. Download upstream archive in a clean temp directory; record URL, version, SHA-256. 2. Compare licence text with the one distributed in the archive; copy `OFL.txt`/`LICENSE`. 3. Subset with documented command (recorded in this file). 4. Add row details (hash, date, reviewer). 5. Reviewer (not author) confirms.
