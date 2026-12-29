# TRACEFLOW — Creative Benchmark (M1-D4)

**Status:** DRAFT 0.1.0 (2026-11-22) · **Owner:** Sonnet (design) · **Spec:** §9.2
**Method and limit:** Written from the author's prior knowledge of the named products and design traditions. No site was visited, scraped or screenshotted in this session, and no image or code was copied. Statements about specific products describe general, widely known qualities; verify against live products before citing them externally. Status of any "observed" claim: **NOT TESTED**.

This is a study of *qualities*, not a template. Nothing here permits reproducing a layout, hero, animation, illustration or brand of any reference.

## 1. Editorial / interactive references (public site)

| Reference tradition | Quality worth learning | How TRACEFLOW applies it | Rejected |
| --- | --- | --- | --- |
| Print-editorial web (long-form journalism, type-led product pages) | Large serif/sans contrast, strong measure (60–72ch), confident whitespace, numbered sections | Display serif for hero/section heads, 12-col grid with deliberate empty columns, numbered "journey" steps | Magazine-style decorative drop caps, pull-quotes with no real content |
| Swiss/International typographic style | Hierarchy by size and weight alone; rules (1px lines) as structure | Hairline dividers, left-aligned ragged-right text, one accent colour | Pure minimalism that hides content behind icons |
| Scroll-narrative award sites (Awwwards/FWA-type storytelling) | Pacing: one idea per viewport, state change tied to content, restraint between moments | Single hero line-draw; one scrubbed journey section tied to a real fixture trace | Scroll-jacking, parallax, full-viewport video, WebGL for its own sake, loaders that gate content |
| Technical-diagram illustration (timing diagrams, transit maps, circuit schematics) | Orthogonal paths, junction dots, consistent stroke weight, labels on the line | Identity built from signal path + junction + pulse (see `identity.md`); hero line draws a *real* synthetic trace | Neon glow, gradient mesh blobs, "network of floating nodes" stock art |
| Developer-docs craft (clear sidebars, copy buttons, code with real output) | Scannability, tested snippets, quiet chrome | `/docs/*` layout, copy buttons with live-region confirmation | Marketing copy inside docs |

## 2. Observability products (dashboard)

| Reference | Quality worth learning | Applied | Rejected |
| --- | --- | --- | --- |
| Jaeger-style trace view | Waterfall + tree as the core investigative object; spans selectable; time axis you can trust | Waterfall with fixed axis while reading (§9.3), tree alternative, span inspector | Dated density without hierarchy; tiny hit targets; colour-only error marks |
| Grafana-style dashboards | Semantic density, shared time range, panels that state unit/range | Global time range in URL, every panel carries unit/window/population line (§10) | Panel sprawl, user-built dashboards (out of scope), dark-first theming (not V1) |
| Trace-timeline "service map" views | Evidence-linked graph; selection opens supporting traces | Observed-only graph + mandatory sortable edge table; edge click → sample traces | Auto-layout animation that never settles; inferred edges; large decorative glow |
| Error-tracking products | Grouping and "what changed" framing | Error rows deep-link to failing span with parent/child context | AI "root cause" claims (out of scope, NFR-01) |

## 3. Qualities TRACEFLOW is built around

1. **Engineered calm:** white paper, one signal blue, ink text, hairlines. Colour means state or data; never decoration.
2. **Truth in labels:** every figure shows unit, window, population and what is missing (§10). This *is* a design feature, not footnote text.
3. **Time as the axis of the brand:** trace-line motif, tabular numerals, monospace IDs.
4. **Two registers:** expressive editorial public site; dense, quiet diagnostic app. They share tokens, not layout.
5. **Reduced-motion is a first-class design:** every animated moment has a static, equally informative composition.

## 4. Originality constraints (checklist for every design review)

- [ ] No reference's identifiable hero composition, illustration, wordmark, colour pairing or animation sequence is reproduced.
- [ ] No stock illustration, stock 3D, AI-generated imagery, or third-party icon set beyond those in `asset-inventory.md`.
- [ ] Hero illustration is original vector, derived from the repository's synthetic fixture trace.
- [ ] No claim, metric, customer logo, testimonial or "trusted by" content that is not factual.
- [ ] A reviewer who has seen the references can say what TRACEFLOW *looks like* without naming one of them.

## 5. Expected product benefits and how they are verified

| Benefit | Verification (all **NOT TESTED** until M5–M7) |
| --- | --- |
| Faster first-time comprehension of trace anatomy | Usability task: "find the slow span" without hints (§10) |
| Fewer misreads of sampled/partial data | Task: identify missing-parent trace as incomplete |
| Distinct identity | Reviewer checklist §4 |
| Low motion cost | Performance budgets in `motion-spec.md`; Lighthouse lab proxy |

No score or "x times better" claim will be made.

---

## 6. Solid Time redesign benchmark (R0, 2026-11-29)

**Status:** for gate R0 of the Solid Time redesign ([ADR-0007](../adr/0007-solid-time-frontend.md), redesign spec §5.5). Sections 1 to 5 above are the M1 study and stay as history; where they disagree with the redesign spec (signal path motif, display serif, one signal blue), the redesign spec wins once ADR-0007 is approved.
**Method:** each reference below was opened in a real browser (Claude desktop browser pane, about 800 px wide) on 2026-11-29 and looked at, scrolling where the page scrolls. No asset, layout or code was copied or downloaded into the repository. "What we learned" is a quality, not a component.

| # | Reference (kind) | URL | Viewed | What we learned | What we will not copy |
|---|---|---|---|---|---|
| R-1 | "Where Opportunity Takes Root", Gladeye for the Walton Family Foundation (Awwwards Site of the Day, 28 Nov 2026; editorial, interactive) | https://opportunity.waltonfamilyfoundation.org/ (award page: https://www.awwwards.com/sites/where-opportunity-takes-root) | 2026-11-29 | A very large condensed headline set hard against real material makes the first screen one composition, not a header plus a picture. After the opener the page drops to one calm reading column with a thin vertical rule leading the eye down: one bold moment, then discipline. | The full-screen preloader that gates content (rejected by spec §5.4); serif display face; photographic collage; any of its layout. |
| R-2 | "Grids", Obys (Awwwards Site of the Day, 2 Nov 2026; interactive) | https://grids03.obys.agency/ (award page: https://www.awwwards.com/sites/grids-1) | 2026-11-29 | Composition made only from proportioned rectangles reads as designed without any ornament, which supports drawing spans as plain true-scale bars. | Its desktop-only gate: at about 800 px it showed "this experience is designed for desktop" instead of content. TRACEFLOW keeps every task working at 320 px. Black-dominant surfaces (V1 is white-first). |
| R-3 | Jaeger UI trace view (product; repository screenshot `media/ss_trace.png`) | https://github.com/jaegertracing/jaeger-ui (image: https://github.com/jaegertracing/jaeger-ui/raw/main/media/ss_trace.png) | 2026-11-29 | The miniature of the whole trace above the waterfall with a selected window is a proven navigation aid; it confirms the time-window zoom (spec §12.9). A left name column with indent guides and a service colour stripe scans quickly. Duration labels sit next to the bars. | Span details expanding inline between rows, which pushes later rows down and moves what you were reading (our inspector is separate and the axis and order never move on selection). Pale service colours with weak contrast. Error shown only as a small red glyph. |
| R-4 | Grafana traces visualization (product docs screenshot, Grafana 11.5) | https://grafana.com/docs/grafana/latest/visualizations/panels-visualizations/visualizations/traces/ | 2026-11-29 | "Span filters" with a match count and Prev / Next buttons next to the waterfall: a direct path between matches, the same job as "Next error span". Header puts operation, duration, start time and HTTP status in one line. | Dark-first styling (V1 is light-only). A red bar used as a service colour beside red error icons, which breaks "red means error and nothing else" (spec §5.2 law 2). |
| R-5 | "The Afterlife of Pi", The Pudding (data journalism, Nov 2026) | https://pudding.cool/2026/11/pi | 2026-11-29 | The opening figure explains a ratio by showing it literally (a circle rolling out along a line), with a visible "Pause animation" control directly under it and Play / Restart on later figures. Motion that demonstrates the true proportion, and explicit controls, are exactly what the Turn needs (Skip, Replay, the View and Time sliders). | Its illustration style, characters, photographs, type and the "boss button" gag. |
| R-6 | Axonometric projection (technical drawing; non-web source, encyclopaedia article with projection diagrams) | https://en.wikipedia.org/wiki/Axonometric_projection | 2026-11-29 | An axonometric drawing is an orthographic (parallel) projection with the object rotated; each axis is foreshortened by one fixed factor. So length ratios along the time axis survive at every angle, which is the property the geometry module must prove (spec §8.2). Consequence for design: in the turned pose, lengths are honest relative to each other but not to the page, so the root dimension line must carry its value ("23.1 ms") rather than imply a scale. | Diagram drawings themselves; no drawing is traced or reproduced. |

**Originality check for later gates:** if a TRACEFLOW screen starts to resemble R-1 to R-6 in layout, palette or motion sequence, change ours (spec §5.5). The checklist in section 4 still applies.
