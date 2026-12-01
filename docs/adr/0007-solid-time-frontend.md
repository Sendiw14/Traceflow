# ADR-0007: Solid Time frontend redesign (change record)

- **Status:** Accepted — owner approved at gate R0 on 2026-11-29 ("Approve, start R1a") · **Date:** 2026-11-29
- **Baseline:** `main` at `d5b3b7cd5cb09cf9a574b3b808c6ca929367f793`
- **Source:** [`docs/specs/TRACEFLOW_REDESIGN_MASTER_PROMPT.md`](../specs/TRACEFLOW_REDESIGN_MASTER_PROMPT.md) (the "redesign spec"), section 4
- **Precedence once approved:** the redesign spec governs frontend visual design, interaction, motion, information architecture and frontend technology. V2 (`TRACEFLOW_FINAL_MASTER_PROMPT_V2.md`) still governs everything else. The V2 text is **not** edited; this record supersedes the clauses listed below.

## Context

The V1 frontend works end to end (93 Playwright journeys green on the real stack at the baseline) but reads as a template, carries stale public status copy and has the defects D-01 to D-15 listed in redesign spec §3.2. The owner supplied a ground-up visual redesign, "Solid Time": one request treated as a solid object that turns into the flat waterfall. All product behaviour, data truthfulness, security and the URL contract stay. Only presentation, composition, motion and some new interface built from data the app already has change.

## Decision

Adopt the redesign spec for the frontend, on integration branch `redesign/solid-time`, merged to `main` only after R8 (R1a truth fixes go to `main` on their own). The following clauses are superseded or narrowed.

| Existing clause | Under the redesign spec |
|---|---|
| V2 9.1 art direction ("editorial, engineered calm", signal-path and junction motif, candidate colours) | Replaced by redesign spec §5 and §6. White-first and light-only in V1 **stay**. |
| V2 9.3 "one motion library (e.g. Motion) plus CSS" | Replaced: platform motion only (CSS, Web Animations API, React `<ViewTransition>`). |
| V2 9.3 section-entry animation of 350 to 550 ms | Replaced: no generic section entrances. The other 9.3 limits stay. |
| V2 0.7 and 9.3 on 3D (measured requirement, ADR, approval against accessibility and performance) | **Stays.** Gate G-3D (redesign spec §8.7) is how it is met; a separate ADR records the L2 decision either way. |
| V2 8.1 "minimal navigation" on `/` | Interpreted as text links plus the chapter ruler (§11.1). |
| `motion-spec.md` rule against WebGL and 3D | Lifted for `/` only, behind G-3D. |
| `motion-spec.md` ban on pinned scrub sections and scroll-linked motion | Narrowed: `/` only, at most two stages, rules in §7.3. Parallax stays banned. |
| `motion-spec.md` library decision, motion map M-01 to M-14, frame-rate targets (its §4) | Replaced by §7.2 and §16. Kept from it: the journey never autoplays, new trace rows wait for the user, animation never moves focus. **Knowingly approved change:** 60 fps at 6x CPU becomes long-task limits at 4x CPU, with a 55 fps floor for the 3D layer (matches the repository's mobile Lighthouse CPU setting). |
| `motion-spec.md` "motion code does not ship to `/app/*`" | Narrowed: no home scene or scroll code in `/app`, `/demo` or `/docs`. CSS view transitions and small platform animations are allowed there. |
| `identity.md` mark and motif | Replaced. Its voice rules stay. |
| `design-tokens.md`, `typography.md`, home composition in `grid-breakpoints.md`, font and icon choices in `asset-inventory.md` | Replaced. Test widths, overflow policy and the asset import procedure stay. |

### New interface scope (nothing added silently)

All of it uses data the app already receives; no API change.

1. The Turn (home hero object) and its time playhead
2. "Connect by parent ID" (home, problem chapter)
3. Same-scale switch (home, five requests)
4. Walkthrough stage (waterfall to map)
5. Chapter ruler (home header)
6. Jump (Ctrl/Command+K navigation in `/app`)
7. Time-window zoom on the trace view
8. Shared chart cursor on the overview
9. Percentile range plot (overview top services, services table)
10. Neighbourhood drawing (service detail)
11. Demo "Start here" links

**Cut order** if effort or budgets force cuts (owner decides): the WebGL layer, Jump, the neighbourhood drawing, the shared cursor, the range plot, time-window zoom. Defect fixes, existing functionality, accessibility and security are never on the cut list.

### Stays binding

Routes, functionality and states; the URL contract; data truthfulness (V2 §5, §10); security and privacy (V2 §7); profiles; no caching of private data; no remote assets; WCAG 2.2 AA target and `accessibility-matrix.md`; the benchmark study (V2 9.2); QA widths and browsers (V2 9.4); performance targets; V1 exclusions; the commit attribution rule. Motion rules that stay: no scroll hijacking, no perpetual loops, equal information under reduced motion, never animate more than 50 rows, selection and refresh never move the time axis, scroll position or row order (an explicit jump may scroll its target into view), new rows only after user action, no animation moves focus.

### Dependencies

No new runtime dependency is approved by this record. **OGL 1.0.11 may be trialled in R2** (exact pin, behind `features/solid-time/webgl/` only), and ships only if G-3D passes and the owner approves; otherwise its code and the dependency are removed. The two variable fonts come from `@fontsource-variable/archivo@5.3.0` and `@fontsource-variable/atkinson-hyperlegible-mono@5.3.0` (OFL-1.1) as committed `.woff2` files, not as runtime packages.

## Consequences

- The frontend is rebuilt in milestones R0 to R8 with owner gates at R0 (this record), R1a (public status wording), R2 (Turn treatment and L2 go/no-go), R3 (trace view), R7 (home) and R8 (final).
- Changed test assertions are logged in `docs/design/contract-changes.md` with old assertion, new assertion and reason; the owner approves that file at each gate. Known upcoming changes: T-11 (strip CSP nonces before comparing gated 404 bodies), D-01 copy assertions in `docs.spec.ts`, D-12 status wording.
- A nonce-based Content Security Policy makes every HTML response dynamic, including not-found pages (`/_not-found` is static today).
- Risk: OGL's last npm release was January 2025; it is kept behind one module and L1 (SVG) stays complete without it.

## Approval

| Item | Status |
|---|---|
| Change record (this ADR), including the OGL trial in R2 | **Approved by owner, 2026-11-29** |
| Motion target change (60 fps at 6x CPU → long-task limits at 4x, 55 fps floor for 3D) | **Approved by owner, 2026-11-29** |
