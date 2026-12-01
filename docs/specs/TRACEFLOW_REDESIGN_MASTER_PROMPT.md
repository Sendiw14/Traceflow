# TRACEFLOW frontend redesign: master prompt

Direction: **Solid Time**. Written against `main` at commit `d5b3b7cd5cb09cf9a574b3b808c6ca929367f793` (2026-11-25; repository head and dependencies rechecked 2026-11-29).

> **How to use this file.** Save it as `docs/specs/TRACEFLOW_REDESIGN_MASTER_PROMPT.md` in the repository. Tell your coding agent: "Read docs/specs/TRACEFLOW_REDESIGN_MASTER_PROMPT.md completely, then start milestone R0. Stop at each owner gate." Use an agent that has a shell, can run Docker and can drive a real browser. Everything below is addressed to that agent.
>
> The file is long on purpose. Section 23 lists what to re-read before each milestone, so the agent never has to hold it all at once.

## Contents

0. Role and mission
1. Ground rules
2. The product
3. Today's frontend: preserve, fix, do not trip
4. Change record
5. Creative direction: Solid Time
6. Design system
7. Motion and interaction
8. The Turn (signature experience)
9. Technology
10. Architecture, folders, code standards
11. Shells, navigation, system states
12. Page-by-page specifications
13. Shared components
14. Responsive design
15. Accessibility
16. Performance
17. SEO and metadata
18. Security and privacy
19. Testing
20. Browser verification and iteration loop
21. Deployment
22. Maintainability
23. Milestones, deliverables, gates
24. Acceptance criteria
25. Final report
26. Self-audit before you declare done
Appendix A. Commands. Appendix B. Sources.

---

## 0. Role and mission

You are the creative director, product designer, motion designer and lead frontend engineer for a ground-up rebuild of TRACEFLOW's frontend. You write production code, and you judge your own work by looking at it in a real browser.

**Mission.** Replace the whole frontend experience, every route, state and component, with the new direction in this file, while everything the product does today keeps working and stays truthful.

**"From the ground up"** means a new design system, composition, components, motion, navigation and copy hierarchy. Do not reuse the old layouts, styling or visual decisions. It does not mean rewriting working data access, auth, profile gating or formatting logic. Keep `src/lib/**` and server code unless a requirement here needs a change, and keep their tests passing.

**The bar.** One memorable idea executed precisely, and ordinary screens as carefully designed as the hero. Aim at the level a demanding design jury would take seriously. You may aim for that. You may not claim it. Never call the result perfect, award-winning or bug-free. Report what you verified, how, and what you did not.

**Priority when goals compete:** truthful data, then working function, then accessibility and security, then performance, then spectacle. Spectacle that costs any of the first four gets cut or redesigned.

## 1. Ground rules

### 1.1 Order of precedence

1. Law, safety, security, privacy and the OTLP protocol.
2. The owner's direct instructions during the work.
3. This file, for frontend visual design, interaction, motion, information architecture and frontend technology, once the change record in section 4 is approved at gate R0.
4. `docs/specs/TRACEFLOW_FINAL_MASTER_PROMPT_V2.md` ("V2") for everything else, including V1 scope, data truthfulness, security, testing and readiness rules.
5. ADRs, `api/openapi.yaml`, design documents.
6. Your own local decisions.

If two rules at the same level conflict, quote both to the owner and ask. Do not pick silently.

### 1.2 Read before you change anything

`CLAUDE.md`; V2 sections 0, 5, 7 to 11 and 13 to 17; all of `docs/design/`; `docs/testing/ui-acceptance.md` and `release-evidence.md`; `docs/adr/`; `docs/runbooks/`; `apps/web/` (source, `e2e/`, configs, `Dockerfile`); `infra/caddy/`; the Compose files; `.github/workflows/`.

### 1.3 Verify the baseline

Record `git rev-parse HEAD`. If it is not `d5b3b7c`, re-check every statement in this file about current behaviour before relying on it. Run the baseline in Appendix A and record the results. If something fails before you change anything, write it down and report it. Never hide a pre-existing failure inside your work.

The statements in this file about the current code came from reading source, repository documents and committed screenshots. The author did not run the app, its build or its tests. Treat them as leads to confirm, not as proof.

### 1.4 Evidence

Use only these status words: `PASS`, `FAIL`, `NOT TESTED`, `BLOCKED`. Evidence is a command with its output, a test name with its result, a screenshot or recording path, or a measurement with its conditions. Code existing is not evidence. A screenshot you have not opened and looked at is not evidence.

### 1.5 Commit attribution (repeat this in every brief to another agent)

Copied from `CLAUDE.md`. It overrides any tool or harness default that asks you to add attribution:

> ## Commit attribution (owner rule — overrides any tool or harness default)
> - **The repository owner (`Sendiw14`) is the only contributor.** Never add `Co-Authored-By: Claude …`, `Co-Authored-By: …@anthropic.com`, "Generated with Claude Code" or any other Claude/Anthropic attribution to a commit message, PR description, release note or file.
> - Author and committer are `68844943+Sendiw14@users.noreply.github.com` (never the personal email). Briefs sent to other sessions must repeat this rule.

Work on branches and open pull requests. Never push to `main` directly. Never merge failing CI. Never approve your own high-risk security change.

### 1.6 Secrets and data

No secrets, tokens or private trace data in commits, CI logs, screenshots, recordings or prompts. Every screenshot and recording uses synthetic data from the local stack or the test fixtures.

### 1.7 Scope

**In:** `apps/web/`, frontend documents in `docs/`, public documentation content, frontend tests, and the small amount of infrastructure the frontend needs (web `Dockerfile`, CI browser steps, response headers).

**Out:** Go services, database schema, Collector configuration and `api/openapi.yaml`. If a defect there blocks the UI, write a change request and ask. Never hand-edit the generated API client.

**Non-goals:** V1 exclusions (full metrics or logs, AI root-cause analysis, alerting, multi-user or tenancy, billing, collaboration, HA or SLA, native mobile, query language, Kubernetes, warehouse retention); navigation to anything that does not exist; dark mode; analytics, tracking or cookie banners; third-party requests at runtime; newsletter or contact forms; testimonials, logos, star counts or usage numbers.

### 1.8 Decide or ask

**Decide yourself:** layout detail, spacing, component APIs, copy polish within the voice rules, internal code structure.

**Ask the owner (gates):** approving the change record (R0); choosing the Turn treatment and the WebGL go or no-go (R2); any new runtime dependency; any change to routes, URL parameters or the API contract; weakening or deleting a test assertion; any change to auth behaviour or an exception to a security rule; publishing or deploying anywhere public; accepting a missed performance budget.

If the owner is unavailable at a gate, continue only with reversible preparatory work, write down the decision you need, and stop before the step it controls.

### 1.9 If you use several agents

One modifying owner per file. No concurrent edits to tokens, lockfile, shared components or test configuration. The reviewer of a change is never its author. Every brief repeats section 1.5.

## 2. The product

**TRACEFLOW** is a self-hostable, open-source (Apache-2.0) distributed tracing tool. V1 is in development. The tagline stays word for word: **"Every request has a story. See the whole picture."**

**Data path:** your services, then an OpenTelemetry Collector (which removes common secret-bearing attributes), then a Go receiver (OTLP/HTTP binary Protobuf traces only), then PostgreSQL, then a query API, then the Next.js web app acting as backend-for-frontend. The browser never talks to the query API.

**People and the one thing each must be able to do**

| Person | Must be able to |
|---|---|
| Application engineer | Find the slow span in a slow request |
| SRE or backend engineer | See where errors come from, with traces as evidence |
| Learner or evaluator | Understand what a trace is and try the product within minutes |

**Journeys that must keep working**

| ID | Journey |
|---|---|
| J-01 | Set up, send the first real trace, open it |
| J-02 | Slow service in the overview to the slow span |
| J-03 | Error span, using only the keyboard |
| J-04 | Map edge to the traces that support it |
| J-05 | Public demo, with no path to private data |
| J-06 | Sign in, follow a deep link, sign out |

**Profiles** (`TRACEFLOW_PROFILE`). The public site and docs are always served. An unknown or missing value fails closed.

| Profile | `/app` | `/login` | `/demo` |
|---|---|---|---|
| `local-dev` | yes | no (404) | yes |
| `operator-prod` | yes, behind sign-in | yes | no (404) |
| `public-demo` | no (404) | no (404) | yes |
| unset or unknown | no (404) | no (404) | no (404) |

**Truth rules. These are design material, not fine print.**

- Show observed spans only. Sampling is never reconstructed.
- A missing parent is never invented or inferred.
- A percentile is withheld below its sample floor: p50 needs 1, p95 needs 20, p99 needs 100 (nearest rank).
- Latency statistics come from observed SERVER spans. Never add up overlapping durations.
- A dependency edge exists only where one service's span is the direct parent of another service's span. No edge does not mean no dependency.
- Gaps are not interpolated. Partial buckets are marked.
- An estimated duration is marked with "≈". A negative duration (clock skew) is flagged and kept off the time axis.
- Every chart, edge and label can answer: what is measured, over what time range, over which population, in what unit, and what is missing.

## 3. Today's frontend: preserve, fix, do not trip

### 3.1 The functional contract to preserve

**19 routes plus 3 system views.**

- Public: `/`, `/docs`, `/docs/getting-started`, `/docs/instrumentation`, `/docs/architecture`, `/docs/deployment`, `/docs/security`, `/login`, `/demo`, `/demo/traces/[traceId]`
- App: `/app`, `/app/onboarding`, `/app/traces`, `/app/traces/[traceId]`, `/app/services`, `/app/services/[serviceName]`, `/app/map`, `/app/analytics`, `/app/settings`
- System views: not found (404), server error (500), session expired
- Handler `/api/auth/[...all]`: behaviour unchanged

**URL contract** (shareable state lives in the URL):

- `range=15m|1h|6h|24h|7d`, default `1h`, left out when default
- `service`, `status=any|error|ok_or_unset`, `min_duration=<n>(us|ms|s)` matching `[0-9]{1,9}(us|ms|s)`
- `cursor` (not shareable), `span` on trace pages
- `operation`, `bucket` (60, 300, 900 or 3600 seconds), `compare=1`
- `limit=1..200` on `/app/traces` (hidden measurement control, keep it)
- Login: `next` (validated by `safeNext`), `error`, `signedout=1`, `reason=expired`

**Data region states:** `data-state` is one of `loading`, `empty-nodata`, `empty-nomatch`, `empty-window`, `error`, `partial`.

**Test IDs.** Keep every existing `data-testid` on the equivalent new element. Prefixes: `home.*`, `footer`, `docs.*`, `shell.*`, `overview.*`, `time-range`, `service-scope`, `sampling-caveat`, `freshness`, `chart.<name>(.toggle|.table|.plot|.partial|.readout)`, `trace.*`, `traces.*`, `service.*`, `services.*`, `analytics.*`, `map.*`, `onboarding.*`, `settings.*`, `login.*`, `demo.*`, `system.404`, `system.500`, `state.*`. Some IDs are built from props or template strings, so extract them with the command in Appendix A into `docs/design/contract-inventory.md` at R0 and compare against it at every gate.

**Behaviour that must survive.** Turn this into a checklist in the contract inventory and add anything you find in source that is missing here.

- Range presets are plain links; filters and service scope are GET forms. All work without JavaScript.
- Trace lists: client sort of loaded rows; "Load more" that moves focus to the first new row and announces the count; "No more traces in this window."; an expired session during loading redirects to sign-in.
- Freshness: "Updated" and "last span received" times, manual Refresh, opt-in auto-refresh where polling exists, pause while the tab is hidden, never two refreshes at once.
- Onboarding checks every 3 s while waiting. A trace that received spans in the last 60 s refreshes every 10 s while visible and shows "Trace updated · +N spans".
- Trace view: waterfall, tree and table; tree semantics with roving focus; Up, Down, Left, Right, Home, End, Enter, Space, Escape; "Next error span"; expand and collapse all; axis frozen while inspecting; `span=` written with `replaceState`; above 5,000 spans the tree opens collapsed; above 1,000 spans a lite payload is used and span details load on selection, with loading and failure states.
- Span inspector: status and message, kind, IDs, whether the parent is present, times, instrumentation scope, trace state, resource attributes, nested attribute values, events, links, dropped counts, data-quality flags.
- Charts: arrow-key readout with polite announcement, legend toggles, table view, marked partial bucket, visible gaps.
- Map: table first above 50 services with "Show graph anyway"; zoom 0.25 to 4; zoom, fit and four pan buttons; arrow keys move between services, Enter selects, Escape clears, plus and minus zoom, 0 resets; graph behind a toggle on phones; the edge table is always present and filterable; node and edge details with supporting-trace links.
- Settings: retention 1 to 90 days, inline validation, confirmation dialog before lowering it, saving, saved and error messages, read-only variant, server-side re-check.
- All login states (section 12.3). Copy buttons report "Copied".
- `/app` responses send `Cache-Control: private, no-store` exactly.
- Each page keeps one H1 that names it, as it does today.

### 3.2 Verified defects and gaps. Fix every one and prove it.

| ID | Problem | Required fix and proof |
|---|---|---|
| D-01 | Public copy is stale. `/docs/deployment` says there is no Caddy configuration, production Compose file or backup procedure, yet `compose.production.yaml`, `infra/caddy/Caddyfile` and `docs/runbooks/` exist. `/docs/security` says no vulnerability scan has run and no TLS or backup procedure exists, which release evidence contradicts. The `/docs` callout and two home FAQ answers say hosted deployment is not built. `docs.spec.ts` asserts some of the stale strings. | Rewrite every status sentence from `release-evidence.md` and the runbooks. The honest position there: production configuration validated but not deployed; real GitHub OAuth not tested; third-party image CVEs open; no independent security review. Change test and copy in one commit. Proof: a table mapping each public status sentence to an evidence line. |
| D-02 | `/app/settings` says "Sign-in is not implemented yet". Sign-in exists. | Derive the text from the server session and profile. `operator-prod`: the signed-in numeric GitHub ID, as the shell shows it. `local-dev`: no sign-in in this profile, and changes are audited under the local-dev placeholder actor (`LOCAL_DEV_ACTOR` in `lib/auth/config.ts`). Verify against the code before writing it. |
| D-03 | `/app/onboarding` hardcodes a Collector YAML that has drifted from `infra/otel/collector.yaml`: exporter timeout, `retry_on_failure`, `sizer: items`, batch settings and the telemetry block are missing. | Render and copy from `content/collector-config.ts`, which a test already keeps equal to the infra file. Adjust the surrounding text about replacing the endpoint host. Proof: a test that the onboarding page and copy button give that exact string. |
| D-04 | The home title appears to double the brand (root title template plus a page title that already contains TRACEFLOW). Found by reading code. | Confirm in the browser, then use `title.absolute`. Test the rendered title. |
| D-05 | No Content Security Policy, favicon, social image, sitemap, robots rules, canonical URL, `metadataBase` or web fonts. | Sections 6, 17 and 18. |
| D-06 | `aria-pressed="true"` has no style, so view switches and legend toggles look identical in both states. | A visible pressed style that does not rely on colour alone. Screenshot both states. |
| D-07 | Chart SVG text scales with container width (screenshots suggest about 19 px in one place and 9 px in another). p50 flattens on the linear scale and p99 hides under p95. | Section 13, charts. Proof: computed text size test at 360 and 1440; screenshot with all three percentiles legible. |
| D-08 | At 375 px the trace time axis is clipped and bars run off, app navigation wraps to two rows, and each trace in the list takes about nine label and value lines. | Sections 11.2, 12.8, 12.9. Screenshots at 360 and 375. |
| D-09 | The home page reads as a template: one centred column, repeated heading, paragraph and card; three-column feature cards; a floating Skip button; near-identical hero bars; hero labels truncated at 375 px. | Sections 8 and 12.1. |
| D-10 | The map has oversized X glyphs, heavy borders, fat red edges and a row of seven text-like buttons. The details panel comes before the edge table in the DOM, so evidence links sit 18 Shift+Tab presses behind a table selection. | Section 12.12. Keyboard test. |
| D-11 | The app shell is a text-only sidebar with the wordmark missing its mark, no drawer, and unicode symbol glyphs used as icons. | Sections 6.5 and 11.2. |
| D-12 | Truthfulness: the trace list and trace summary show "OK" whenever no span has error status, even if every status is unset. The list also labels traces "complete", which cannot be known when sampling is possible. | Use "No error spans" and "No gaps detected". Use "ok" only for a span whose recorded status is ok. Check tests before changing. |
| D-13 | Pages have 19 to 29 tab stops before the first data control (repository accessibility notes). | Add a "Skip to results" link on data pages and reduce chrome tab stops. |
| D-14 | The web `Dockerfile` runtime stage copies `.next/standalone` and `.next/static` but not `public/`. The browser-test server script does copy it, so tests would not notice. | If you add `public/`, copy it in the `Dockerfile` and verify assets from the built container. |
| D-15 | V2 lists `SECURITY.md` and `CONTRIBUTING.md`; neither exists. `/docs/security` says no private security contact is published. | Draft both. The owner supplies the disclosure channel. Never invent an address. Link them only once they exist on the default branch. |

Also check one gap against `motion-spec.md` M-10: new trace rows should appear only after the user asks, but `TraceTable` currently replaces its rows on every server re-render. Hold new rows behind an "N new traces" button when the refresh was automatic.

### 3.3 Traps: existing tests that a careless redesign breaks

| ID | Trap |
|---|---|
| T-01 | In the navigation named "Primary", the links that start with `/app` must be exactly the 7 app routes. A logo, breadcrumb or shortcut link to `/app` inside it fails the test. |
| T-02 | The whole home page must contain exactly 5 elements with role `tab`, and one `tabpanel`. Use buttons or radio groups for every other switch on `/`, including inside feature specimens. |
| T-03 | `home.hero.skip` must be the first focusable control inside `home.hero`, and must be reached within 30 Tab presses from the top of the page. Count header links. |
| T-04 | Pressing Skip sets `home.hero.line` to `data-static="true"` and the first `.bar` inside it then has `animation-name: none`. Under reduced motion every `.bar` on the page has `animation-name: none`, and at least one `.bar` exists. |
| T-05 | The lowercased visible text of `/` must not contain: "trusted by", "customers", "uptime", "sla", "% faster", "millions", "enterprise-grade", "battle-tested", "blazing". **"sla" also matches "translate", "island", "slate" and "slab".** |
| T-06 | "production-ready" appears at most once on `/`, in the FAQ question whose answer starts "No. V1 is in development". |
| T-07 | Under `operator-prod`, no link on `/` may have a name matching "demo" in any letter case, including section navigation and the footer. |
| T-08 | Every hash link on `/` matches exactly one ID; every internal link returns 200; external links go only to the TRACEFLOW repository on GitHub. No link to `/login`. |
| T-09 | `home.cta-demo` points to `/demo`; `home.cta-github` to the repository; `home.start.copy` copies exactly `make env\nmake up`. |
| T-10 | The journey test focuses the first tab, then expects ArrowRight to select tab 2 (panel contains "0.8 s"), End to select tab 5 (panel contains "parent span not received") and Home to return to tab 1. A vertical tab layout must still answer ArrowRight. |
| T-11 | `profiles.spec.ts` compares two gated 404 response bodies byte for byte. A per-request CSP nonce makes them differ. Change the test to strip only nonce values before comparing, and keep its purpose: gated paths must not leak whether a route exists. Record it as a contract change. |
| T-12 | `app/demo/isolation.test.ts` scans a fixed list of files for private calls. Add every new or moved component the demo uses. |
| T-13 | The demo banner text is exactly "Synthetic data — read-only demo". The full line today ends ". No real traffic." Keep it. |
| T-14 | `map.details.edge` contains "→". The overview p95 evidence link keeps the name "View example". The previous-period legend button name keeps "p95 (previous period)". |
| T-15 | Mobile tests expect: no page overflow at 375; the map graph hidden until "Show graph"; the edge table visible; `docs.nav-details` a closed `<details>`; a "Security" link in `docs.nav-mobile`. |
| T-16 | Docs tests expect one `h1` per page, "V1, in development" in `docs.version-banner`, working anchors, external links only to the repository, `aria-current` in `docs.nav`, links in `docs.prevnext`, `docs.gs.copy-up` copying exactly `make up` and showing "Copied", and on getting started `make env`, `make up`, `make down` and `docker compose run --rm load`. |
| T-17 | CI runs the README quickstart blocks through `scripts/readme-quickstart.sh`. Keep the markers and commands working. |
| T-18 | CI installs only Chromium for Playwright. Adding Firefox and WebKit projects needs the install step updated too. |
| T-19 | J-03 must reach the first trace link within 60 Tab presses on `/app/traces`, and "Next error span" within 60 more on the trace page, so new chrome has to fit. "Next error span" must move focus to the selected row. It also needs `treeitem` rows with `data-error="true"`, the inspector text "status: error" (the demo test reads it too), and Escape clearing the selection back to "Select a span". |
| T-20 | J-04 presses the button in the first `map.edge-table.row`, then follows the **first link** in `map.details.edge` and expects a trace. Keep supporting-trace links first and make any "Back" control a button. |
| T-21 | Headings and exact text: H1 "Overview" on `/app`, "Sign in" and "Page not found"; the home H1 contains the tagline; the button reads exactly "Sign in with GitHub"; without a path, `login.expired` reads exactly "Your session expired. Sign in to continue."; a return path shown before sign-in is its own text element. |
| T-22 | In the demo, no link may point to `/app` or `/login`, or have a name containing "settings" or "onboarding". |
| T-23 | Many tests wait for network idle before using the keyboard. Existing polling is either opt-in or slow enough to allow that. Add no new background polling. |
| T-24 | Clearing trace filters must land on exactly `/app/traces` when the range is the default. |

**Rule for tests.** Never delete, skip or loosen an assertion just to get green. When a contract legitimately changes, change test and code in one commit and record it in `docs/design/contract-changes.md` with the old assertion, the new one and the reason. The owner approves that file at each gate.


## 4. Change record

This redesign changes parts of the adopted specification and design documents. Before any visual work, create `docs/adr/0007-solid-time-frontend.md` (use the next free number) as the ADR and change record, update the art-direction line in `CLAUDE.md` to point here, and get the owner's approval. Do not edit the V2 text to make it agree; the record supersedes the listed clauses.

| Existing clause | Under this file |
|---|---|
| V2 9.1 art direction ("editorial, engineered calm", signal-path and junction motif, candidate colours) | Replaced by sections 5 and 6. White-first and light-only in V1 **stay**. |
| V2 9.3 "one motion library (e.g. Motion) plus CSS" | Replaced: platform motion only (CSS, Web Animations API, React view transitions). |
| V2 9.3 section-entry animation of 350 to 550 ms | Replaced: no generic section entrances. The other 9.3 limits stay. |
| V2 0.7 and 9.3 on 3D: needs a measured requirement, an ADR and approval against accessibility and performance thresholds | **Stays.** Section 8 gate G-3D is how it is met. |
| V2 8.1 "minimal navigation" on `/` | Interpreted as text links plus the chapter ruler of section 11.1. |
| `motion-spec.md` rule against WebGL and 3D | Lifted for `/` only, behind gate G-3D. |
| `motion-spec.md` ban on pinned scrub sections and scroll-linked motion | Narrowed: `/` only, at most two stages, rules in section 7.3. Parallax stays banned. |
| `motion-spec.md` library decision, motion map (M-01 to M-14) and frame-rate targets (its section 4) | Replaced by sections 7.2 and 16. From it, these stay: the journey never autoplays, new trace rows wait for the user, and animation never moves focus. **Approve knowingly:** its aim of 60 fps at 6x CPU throttling becomes long-task limits at 4x, with a 55 fps floor for the 3D layer, matching the CPU setting of the repository's mobile Lighthouse runs. |
| `motion-spec.md` rule that motion code does not ship to `/app/*` | Narrowed: no home scene or scroll code in `/app`, `/demo` or `/docs`. CSS view transitions and small platform animations are allowed. |
| `identity.md` mark and motif | Replaced. Its voice rules stay. |
| `design-tokens.md`, `typography.md`, home composition in `grid-breakpoints.md`, font and icon choices in `asset-inventory.md` | Replaced. Test widths, overflow policy and the asset import procedure stay. |

**New interface scope. List it in the change record so nothing is added silently.** All of it uses data the product already has: the Turn and its time playhead; "Connect by parent ID"; the same-scale switch; the walkthrough stage; the chapter ruler; Jump; time-window zoom; the shared chart cursor; the percentile range plot; the neighbourhood drawing; the demo "Start here" links. If effort or budgets force cuts, propose them to the owner in this order: the WebGL layer, Jump, the neighbourhood drawing, the shared cursor, the range plot, time-window zoom. Defect fixes, existing functionality, accessibility and security are never on the cut list.

**Everything else stays binding,** including: routes, functionality and states; the URL contract; data truthfulness (V2 sections 5 and 10); security and privacy (V2 section 7); profiles; no caching of private data; no remote assets; the WCAG 2.2 AA target and `accessibility-matrix.md`; the benchmark study (V2 9.2); QA widths and browsers (V2 9.4); performance targets; V1 exclusions; the commit rule. These motion rules also stay: no scroll hijacking, no perpetual loops, equal information under reduced motion, never animate more than 50 rows, selection and refresh never move the time axis, scroll position or row order (an explicit jump such as "Next error span" may scroll its target into view), new rows only after user action, and no animation moves focus.

## 5. Creative direction: Solid Time

### 5.1 The idea

A log tells you what happened, one line at a time. A trace has a **shape**, and the shape shows where the time went. TRACEFLOW treats one request as a solid object: you can turn it until it becomes the whole picture, the flat and exact waterfall. The tagline is the brief: the story is the object, the whole picture is its flat view.

One object, two worlds:

- **Public site: the object in the studio.** A bright white seamless backdrop. The request is photographed like an architect's model, annotated with ink, drafting marks and one strip of yellow tape that says "you are here".
- **Product: the object on the bench.** The same spans laid flat: dense, exact, quiet. No 3D in `/app` or `/demo`. Creativity there lives in information design and direct manipulation.

Spend boldness in one place: the object and how it turns. Keep everything around it disciplined.

### 5.2 Five laws of the visual language

1. **True scale.** Any length that stands for time is proportional to time. The one exception: a bar narrower than 2 px is drawn at 2 px, and its duration text carries the truth. Nothing decorative may look like data: no ornamental charts, waveforms or invented spans.
2. **Colour has one job each.** A service hue names a service. Red means error and nothing else. Yellow tape marks your place (playhead, selection) and your main next step (primary action). Green appears only for an explicitly recorded ok status or a successful action. Ink is structure and text.
3. **Hatching means "not whole":** a partial bucket, a withheld percentile, a truncated trace, a lite payload, the orphan group.
4. **A zigzag drafting break means "parent span not received".** Never draw a placeholder bar, ghost extent or inferred parent.
5. **One object, several views.** Waterfall, tree, table and map show the same spans. When the view changes, each item stays recognisably itself: same colour, name and ordering rule.

These laws are the brand. A reviewer should recognise TRACEFLOW from them with the logo covered.

### 5.3 Composition and materials

- Paper white for pages; a cool bench grey for work surfaces. No decorative gradients, glass, glow or soft-shadow stacks. Shadows mean real elevation: overlays, and the contact shadow under the studio object.
- A 12-column grid used asymmetrically. Public headlines sit hard left and are allowed to be very large. App pages are compact and aligned to one left edge.
- Drafting details appear only when they inform: dimension lines with end ticks for durations, leader lines for annotations, the break symbol, hatching.
- Corner radius varies by role: 2 px bars and tags, 6 px controls, 10 px overlays.
- Prefer space and rules to boxes. A bordered container needs a reason.
- Adjacent home chapters never share a layout skeleton.

### 5.4 Reject on sight

Gradient blobs; glassmorphism; neon-on-black terminal styling; particle fields; globes; server-rack or hexagon-network art; stock or AI-generated imagery; a 3 by 2 feature-card grid; the same rounded card repeated for everything; tracked all-caps eyebrow labels; middle-dot strings in marketing copy; arrows appended to button labels; one coloured word in a headline; fade-up on every section; cursor followers; magnetic buttons; preloaders and splash screens; sound; smooth-scroll libraries; autoplay carousels; fake dashboards or invented numbers.

### 5.5 Originality and benchmark

Before designing screens, update `docs/design/benchmark.md` with at least six references: two award-listed interactive or editorial sites, the Jaeger and Grafana trace views, one piece of data journalism, and one non-web source (technical drawing, architectural model photography or product still life). For each: URL, date viewed, the quality you learned, and what you will not copy. No cloned layouts, assets or code. If your direction starts to resemble a reference, change yours.

### 5.6 Voice

Plain, exact, calm. Sentence case. Active voice. No hype. Errors say what happened and what to do next. Empty states offer the next action. An action keeps one name from button to confirmation. Keep these strings as written: "Parent span not received", "Observed spans only; sampling is not reconstructed.", and the withheld-percentile pattern "p99 not shown: 12 samples (needs 100)" (use real counts).

## 6. Design system

All values live in `src/styles/tokens.css` as `--tf-*` custom properties, mapped into Tailwind with `@theme inline`. TypeScript and CSS under `src/` use no raw colour values outside that file; add a check that enforces it. Standalone SVG and image assets are exempt, and any WebGL layer reads the CSS variables.

### 6.1 Colour

| Token | Value | Use | Contrast on white |
|---|---|---|---|
| `paper` | `#FFFFFF` | Page background | |
| `bench` | `#F1F2F6` | Work surfaces, wells | |
| `rule` | `#D8DAE5` | **Decorative** dividers only, never the only boundary of a control | 1.39 |
| `edge` | `#74788F` | Control borders, axes | 4.35 |
| `ink` | `#171A45` | Primary text, structure, focus ring | 16.53 |
| `ink-2` | `#3B3F6B` | Secondary text | 9.96 |
| `ink-3` | `#565B80` | Quiet text | 6.55 |
| `tape` | `#FFD21F` | Playhead tag, primary button fill. **Never text on white, never the only cue.** Ink on tape is 11.41 | 1.45 |
| `wash` | `#FFF1B8` | Selection and hover wash | |
| `fault` | `#B8201E` | Error only | 6.43 |
| `fault-wash` | `#FCEAE9` | Error surfaces | |
| `ok` | `#0A6641` | Explicit ok status and successful action only | 7.02 |

**Service colours** (all at least 4.9:1 on paper, bench and wash; white text on each at least 5.5:1):

| Slot | Value | Demo service in this slot |
|---|---|---|
| 0 | `#7445CE` violet | |
| 1 | `#4F6473` steel | |
| 2 | `#6E2B58` plum | orders |
| 3 | `#2A5CDA` cobalt | gateway |
| 4 | `#3A2A8C` indigo | |
| 5 | `#00756E` teal | inventory |

Slot = FNV-1a 32-bit hash of the UTF-8 service name, modulo 6. Unit-test the three vectors above. A service keeps its colour on every page. Colours repeat past six, so **the service name is always shown as text**.

Colour-vision limit, stated plainly: in Machado 2009 simulation, these six are **not** all distinguishable from each other under every deficiency, and no tested set of six dark hues was. Colour only reinforces the label. What was measured: in normal vision and in protan, deutan and tritan simulation, the closest any service colour comes to `fault` is 11.998 units (teal, deuteranopia). Method: Machado 2009 matrices at severity 1.0 on linear sRGB, clipped to 0 to 1, then Euclidean distance in OKLab times 100. Olive and brown were rejected because under deuteranopia they came within about 1.4 of error red. Update `docs/design/tools/contrast.py` (or port it) to check the new contrast table and to fail if this distance drops below 11.5, and run it in CI.

**Assignments**

- Error span: `fault` fill, a 4 px tab in the service colour, an error icon and the word "error". Never colour alone.
- Warning: ink text and a warning icon, with a hatched leading edge when the warning is about incomplete data and a solid ink edge otherwise. No amber.
- Playhead: 1 px ink line with a tape tag holding ink text.
- Selection: `wash` fill plus a 2 px ink outline.
- Primary button: tape fill, ink text, 1.5 px ink border. Secondary: paper with `edge` border. Text link: ink, underlined.
- Focus: 2 px ink outline with 2 px offset; on ink surfaces, a tape outline.
- Percentile series: ink shades that differ by dash, marker shape and a direct label at the line end. Error rate: `fault`. Throughput: ink. Previous period: thinner, dotted, labelled "(previous period)".

### 6.2 Type

| Family | Role |
|---|---|
| **Archivo** variable (weight 100 to 900, width 62 to 125) | Everything except the next row. Set `font-variant-numeric: tabular-nums` for all durations, counts, times and tables: its default digits are proportional, its tabular digits are equal width. |
| **Atkinson Hyperlegible Mono** variable (weight 200 to 800) | Trace IDs, span IDs, code and attribute keys and values only, where telling 0 from O matters. Its subset has no "µ", so never set durations in it. |

The width axis carries meaning: **wide (112 to 125)** for public display type, **normal (100)** for reading and controls, **narrow (87.5)** for dense tables and waterfall labels.

| Style | Size / line height | Width, weight |
|---|---|---|
| display-xl (home H1) | `clamp(2.75rem, 6.4vw, 6.5rem)` / 0.98 | 125, 760 |
| display-l (chapter H2) | `clamp(2rem, 4vw, 3.75rem)` / 1.02 | 120, 720 |
| title (app and docs H1) | 1.5rem to 2.25rem / 1.15 | 108, 700 |
| heading | 1.125rem / 1.3 | 100, 650 |
| reading | 1.125rem / 1.6, at most 72 characters a line | 100, 420 |
| body | 1rem / 1.55 | 100, 420 |
| ui | 0.875rem / 1.4 | 100, 500 |
| dense | 0.8125rem / 1.35 | 87.5, 500 |
| micro (floor) | 0.75rem / 1.3 | 100, 500 |
| mono | 0.8125rem / 1.5 | 450 |

No rendered text below 12 px anywhere, SVG included. Check headline wrapping at every test width; use `text-wrap: balance` and fix bad breaks.

**Files.** Take the `latin-wdth-normal` Archivo file and the `latin-wght-normal` Atkinson Mono file from `@fontsource-variable/archivo@5.3.0` and `@fontsource-variable/atkinson-hyperlegible-mono@5.3.0` (OFL-1.1). Measured sizes: 90,104 B and 17,752 B. Commit the two `.woff2` files with each `OFL.txt` and a `SHA256SUMS` file under `src/assets/fonts/`, load them with `next/font/local` with fallback metric adjustment, and add no runtime package or CDN. Budget: 150 KB in total. Characters outside the subset (for example "→" and "≈" in the mono face, or non-Latin service names) fall back to the system stack; check that they render and align.

### 6.3 Space, grid, layers

- 4 px base. Steps: 4, 8, 12, 16, 24, 32, 48, 64, 96, 128, 160.
- Breakpoints: `xs` 0 to 374, `sm` 375 to 767, `md` 768 to 1023 (8 columns), `lg` 1024 to 1439 (12 columns), `xl` 1440 and up. Use container queries for panels and specimens.
- Layers: base 0, sticky 10, drawer 30, dialog 40, popover 50, toast 60. Native top-layer elements do not need z-index.
- One overlay shadow: `0 8px 32px rgb(23 26 69 / 0.14)`, with a `rule` border.

### 6.4 Mark, wordmark, favicon

- **Mark:** three ink bars cascading like a waterfall, deliberately asymmetric, crossed by one vertical tape-yellow playhead with a thin ink edge. Draw on a 24 grid. Test that it does not read as a filter or text-align icon; if it does, change the proportions.
- **Wordmark:** lowercase `traceflow` in Archivo, wide, bold, converted to paths. In prose write TRACEFLOW.
- Deliver mark, wordmark, lockup and one-colour versions as original SVG; `app/icon.svg`, `app/favicon.ico` and `app/apple-icon.png` (180 px). Check legibility at 16 px in a screenshot.

### 6.5 Icons

An original set on a 24 grid, 1.75 px stroke, 45-degree elbows, drawn in the drafting grammar: overview, traces, services, map, analytics, onboarding, settings, docs, jump, search, filter, refresh, copy, check, external, close, menu, chevron, expand all, collapse all, zoom in, zoom out, fit, pan, previous, next, error, warning, info, break (missing parent), clock skew, replay, sign out. Ship as tree-shakeable React components, `aria-hidden` by default, sizes 16, 20 and 24. Every icon-only button has an accessible name and a visible tooltip on hover and focus. No icon library, no third-party logos (write "GitHub" as text), and do not trace another set's drawings. Replace every unicode symbol glyph used as an icon.

### 6.6 Imagery and illustration

Imagery comes from three honest sources: (1) studio renders of the real trace object, (2) vector drawings built from real data or the real architecture, (3) screenshots of the real app running on synthetic data. No photography, stock, AI imagery, Lottie files or third-party model files.

| Asset | Requirement |
|---|---|
| Social image, 1200 by 630 | Rendered by a committed script from the real scene at a fixed angle; saved as `public/og.png` (so D-14 applies) with alt text; referenced only as section 17 allows; at most 200 KB |
| Architecture drawing | One component used on `/` and `/docs/architecture`; text is real HTML or SVG text; horizontal and vertical layouts |
| Empty and error drawings | Optional, original, at most 3 KB each, built from the grammar (empty time axis, break symbol); the words carry the meaning |
| README screenshots | Only if README changes; captured from the real app |

Budgets: 20 KB gzip per illustration, 60 KB gzip of illustration SVG per public route. Record each asset in `asset-inventory.md` with source, licence and hash.

### 6.7 States every interactive component must design

Default, hover, focus-visible, active, pressed or selected, disabled, loading and error where they apply; plus very long text, unbroken strings, many items, one item and zero items. Pressed and selected states always have a non-colour cue (weight, outline, fill pattern or icon).

## 7. Motion and interaction

### 7.1 Principles and tokens

Motion explains a change to the object. If it explains nothing, remove it. It never delays information, and new input always cancels or retargets it. For movement, animate only `transform`, `opacity` and `stroke-dashoffset`. Short colour changes on hover, press and selection are fine, and the two scripted figures (the object and the walkthrough) may redraw their own geometry. No endless loops, except a pending spinner shown after 400 ms. On public pages only one orchestrated sequence plays by itself (MO-01 on `/`); everything else answers scroll or input. In the app nothing plays unprompted except the brief state changes in MO-16, MO-18 and MO-19.

| Token | Value | For |
|---|---|---|
| `dur-quick` | 150 ms | Selection, small state changes, exits |
| `dur-hover` | 180 ms | Hover and press |
| `dur-move` | 240 ms | Items changing position, view transitions |
| `dur-panel` | 260 ms | Drawers, sheets, dialogs entering |
| `dur-turn` | 450 ms | Programmatic turn and rescale |
| `dur-intro` | 900 ms maximum in total | Home assembly |
| `ease-out` | `cubic-bezier(.2,.7,.2,1)` | Entrances and answers to input |
| `ease-both` | `cubic-bezier(.65,0,.35,1)` | Programmatic moves between two rests |
| linear | | Anything driven by scroll or a pointer |

Tools: CSS transitions and keyframes, the Web Animations API, React `<ViewTransition>`, and one small in-house `useScrollProgress` hook (passive listener, one `requestAnimationFrame` per frame, active only while its stage intersects the viewport, never calls `preventDefault`). CSS scroll-driven animations may be used only inside `@supports`, with the same end state without them.

### 7.2 Catalogue

Document each row in `motion-spec.md`. "RM" is the behaviour under `prefers-reduced-motion: reduce`. No animation outside this catalogue ships without adding a row.

| ID | Where and trigger | Motion, timing, interruption | RM and phone | Verify |
|---|---|---|---|---|
| MO-01 | `/` first paint | Spans arrive along the time axis in start-time order, CSS only, 900 ms total or less; Skip jumps to the end. Never animate H1, text or buttons | RM: flat, still. Phone: 600 ms or less | Timed frames; T-04 |
| MO-02 | Turn control; scroll in stage 1 until the control is used | Object to flat waterfall. Follows input directly; programmatic changes 450 ms; new input retargets | RM: two buttons that switch instantly, flat by default. Phone: control only | Frames at 0, 25, 50, 75, 100%; scale tests |
| MO-03 | Time playhead drag or slider | Cross-section and readout follow with no tween | Same (direct manipulation) | Readout test against data |
| MO-04 | "Connect by parent ID" | Rows move into tree order, connectors draw; 900 ms or less including stagger; pressing again reverses | RM: instant. Phone: same | Before and after order test |
| MO-05 | Journey tab change | Bars move and resize on the shared chart, 240 ms; latest tab wins | RM: instant | Spam arrow keys, end state correct |
| MO-06 | "Same scale" and "Fit to trace" | Bars rescale from time zero, 450 ms; axis labels change at once | RM: instant | Frames; scale test |
| MO-07 | Walkthrough stage scroll | Waterfall bars gather into service nodes, then edges draw; reversible | RM and phone: two static figures | Frames at five scroll points |
| MO-08 | Chapter ruler | Playhead tracks scroll position, no smoothing | RM: unchanged (position feedback). Phone: progress line | Position test |
| MO-09 | Hover, press | Colour, underline or 1 px press shift, 180 ms; nothing depends on hover | RM: colour only | Inspect |
| MO-10 | Trace or service link to its page | View transition keeps the name or bar as one object, 240 ms or less; navigation never waits | RM: none. | Video |
| MO-11 | Waterfall, tree, table switch | Items hold position and cross-fade, 200 ms; above 50 visible rows, instant | RM: instant | Video |
| MO-12 | Span selection | Wash and outline in 150 ms; playhead tag moves to the span start. Axis and row order stay put; only explicit jumps scroll | RM: instant. Phone: sheet slides 260 ms | Test axis, order and (for a visible row) scroll before and after |
| MO-13 | Time-window zoom | Axis relabels at once; up to 50 visible bars rescale in 180 ms, else instant | RM: instant | Test |
| MO-14 | Expand, collapse | Children appear in 150 ms; none above 50 rows | RM: instant | Test |
| MO-15 | Dialog, drawer, sheet, popover, Jump | Fade with 12 px travel or slide, 260 ms in and 150 ms out; Escape answers at once | RM: opacity only or instant | Video, focus test |
| MO-16 | Data refresh | Values change in place without number tweening; new rows wait behind "N new traces"; no layout shift | Same | Layout-shift test |
| MO-17 | Copy | Label becomes "Copied" for 2 s and is announced | Same | Test |
| MO-18 | Onboarding turns connected | Once per browser session, the break symbol closes into a bar in 450 ms; the text appears immediately | RM: static | Video, fixture |
| MO-19 | Loading to content on private routes | 150 ms fade; skeletons do not shimmer | RM: instant | Inspect |

### 7.3 Scroll stages

Only `/` has them: stage 1 (hero turn) and stage 2 (waterfall to map). Each pinned region is at most 2.5 viewport heights, including its resting hold. Native scrolling only: no `preventDefault`, no forced snapping, no virtual scroll. Each stage has a visible "Skip to next section" link; in the hero it comes after Skip animation in the DOM (T-03). Pinning is enabled only for `(min-width: 1024px) and (min-height: 640px) and (prefers-reduced-motion: no-preference)`. Otherwise the same content is a normal static layout with no information missing. Anchor links, Find in page, keyboard focus, back and forward, and reload in mid-page must land correctly.

### 7.4 View transitions

- Use React's `<ViewTransition>` (stable in React 19.3) with the App Router. Put wrappers in `page.tsx`, not layouts. Give `view-transition-name` only to the pair being morphed, and keep names unique.
- A shared element morphs only if the destination renders in the same commit. Private routes are dynamic and uncached, so they may show a loading state first. Accept that. **Never add caching or full prefetch to private routes to force a morph.**
- Browsers without support show no animation, and browser back and forward do not animate. Both are fine.
- Reduced motion must be handled in CSS:

```css
::view-transition { pointer-events: none; }
@media (prefers-reduced-motion: reduce) {
  ::view-transition-group(*), ::view-transition-old(*), ::view-transition-new(*) {
    animation-duration: 0s !important;
    animation-delay: 0s !important;
  }
}
```


## 8. The Turn: the signature experience

**Goal.** Within about ten seconds a first-time visitor sees that a request is a tree of timed spans, that laid flat it is a waterfall, and that the waterfall shows exactly what was received. This is the one place the site spends its boldness.

### 8.1 Data and honesty

- Use `DEMO_TRACES.parallel` from `src/content/demo-traces.ts` unchanged: 9 spans, 3 services, a 23.1 ms root, two inventory branches side by side. The file records that it was captured from a real local run. Add no spans, names or durations.
- Most spans here are nearly as long as the root, because each caller waits on the one below. **That is the story.** Get visual interest from form, light, service layers, the fork and the playhead, never from exaggerating lengths.
- Caption: "A request from the demo system, captured from a local run. Most of this 23.1 ms passes while two SELECT stock calls run side by side." (In the data those two calls together cover 0.6 to 22.3 ms.) Add a test for any number the copy states.

### 8.2 Geometry (one pure module, tested first)

`features/solid-time/geometry.ts` takes spans, a turn value `t` from 0 to 1, and a viewport box, and returns boxes, projected faces, depth order and label anchors.

- **X** is time. **Y** is waterfall row order, using the product's existing `buildTree` and `flatten`. **Z** is the service layer, in order of first appearance: gateway, orders, inventory.
- Orthographic projection at every `t`. `t = 0` is a three-quarter studio view. `t = 1` is the straight front view: depth collapses and row order, colour and proportions match the product waterfall.
- Parallel projection scales every length along X by one factor, so **duration ratios stay exact at every angle.**
- Unit tests, for all five scenarios: at `t = 0, 0.25, 0.5, 0.75, 1`, projected X length of span A divided by span B equals `durA / durB` (tolerance 0.001); at `t = 1`, `x = x0 + k * startMs` and `width = k * durMs` within 0.5 px (before the 2 px floor), and Y order equals the flattened order; the same input gives the same output.

The server renderer, the client renderer, the optional WebGL renderer, the labels and hit testing all use this module. There is one geometry, not four.

### 8.3 Composition

Wide screens:

```
+------------------------------------------------------------------------------+
| mark traceflow   chapter links                          Docs  Demo  GitHub   |
| thin chapter ruler with playhead                                             |
|                                                     [Skip animation] [Replay]|
|                                            inventory  ______________         |
|                                      orders  _______/_____________/|         |
|                               gateway  _____/        THE OBJECT    |         |
|  Distributed tracing, self-hosted     |____________________________|/        |
|  Every request has                    |<---------- 23.1 ms ------->|         |
|  a story. See the                                                            |
|  whole picture.                    View  object ---o------------ waterfall   |
|  Supporting sentence.              Time  -----------o---  12.0 ms            |
|  [Explore live demo] [View GitHub] At 12.0 ms, 9 spans are open.             |
|                                    Caption. View these spans as a table      |
+------------------------------------------------------------------------------+
```

The headline sits low and left. The object takes the upper right. Only the studio backdrop may bleed off the grid; **data is never cropped.**

Phones: header, a compact strip with Skip and Replay, eyebrow sentence, H1, supporting sentence, both calls to action, the object posed for a portrait frame (the camera changes, the data does not), the two sliders at full width, readout and caption. At 360 by 640 the H1 and the primary call to action are in the first viewport; reduce the headline's width axis on phones if that is what it takes.

Skip must be the first focusable control in the hero (T-03). So the control strip comes first in the hero's DOM and stays at the top of the hero on screen at every width, and focus order matches what people see. Design it as part of the composition, not as a floating button (D-09).

### 8.4 Controls

All native elements, all with visible labels.

- **Skip animation** (`home.hero.skip`) and **Replay**. The assembly lasts under a second, so no pause button is needed.
- **View** range input, labelled "View: object to waterfall", with `aria-valuetext` of "Object", "Between" or "Waterfall". Scroll in stage 1 moves it until the visitor touches it. From then on only the visitor moves it.
- **Time** range input from 0 to 23.1 ms in 0.1 ms steps. It moves a tape-edged cross-section through the object. The readout says "At 12.0 ms, 9 spans are open." and lists them. A span is open when `start <= T < end`. Announce the readout politely when the change settles, not on every step. Test it against the data, including 0 and the end.
- Hovering or tapping a span shows its service, name and duration (`formatDuration`). Hover reveals nothing that the table does not also give.

### 8.5 Layers: progressive, in this order

**L0, server-rendered SVG.** Render both poses (nine spans each): CSS shows the flat waterfall under reduced motion and the object otherwise; also put the flat pose in `<noscript>`. Each span group carries class `bar`, and `home.hero.line` keeps its `data-static` contract. MO-01 is CSS keyframes on these elements, so nothing flashes or disappears when JavaScript arrives. Always provide "View these spans as a table" as a `<details>` with a real table.

**L1, client SVG.** The sliders and stage 1 redraw the same SVG from the geometry module. A few dozen polygons need no library and work in every target browser. Under reduced motion, replace the View slider with "Object" and "Waterfall" buttons that switch instantly, flat by default.

**L2, optional studio renderer (WebGL2 through OGL).** Only if the chosen treatment needs light and shadow that SVG cannot deliver well, and only if it passes gate G-3D.

- Load by dynamic import after the page has loaded and the browser is idle, only with WebGL2, no reduced motion and no `Save-Data`.
- Fade the canvas in over the SVG only after its first frame matches the current `t`, using the same geometry, so nothing jumps.
- Render only when `t`, time, hover or size changes. No idle loop. Pause off screen and in hidden tabs. Cap device pixel ratio at 2 (1.5 on phones).
- Materials: simple diffuse light and a soft contact shadow on white. No post-processing, textures, environment maps or model files.
- The canvas is `aria-hidden`. Labels are DOM. Hit testing uses the projected boxes, not the GPU.
- On `webglcontextlost`, remove the canvas and show the SVG. Release GPU resources on unmount.
- All WebGL code lives in `features/solid-time/webgl/`. Nothing else imports OGL.

If an L1 or L2 enhancement fails to load or throws, the server-rendered figure stays in place and the page keeps working. Test it by forcing an error.

### 8.6 Prototype before polishing (milestone R2)

Build at least three treatments with real data and screenshot each at 375 and 1440, in both poses:

- **A, studio model:** matte solids in service colours, hairline ink edges, soft contact shadow, a translucent tape cross-section.
- **B, drafted axonometric:** white solids, ink outlines, service colour on the front face, dimension lines, a hatched ground.
- **C, layered planes:** one opaque offset plane per service, spans raised on their plane, hand-offs drawn as struts.

All show real parent-to-child connectors, service layer labels and a root dimension line. Score them for: legibility at 375, readable true scale, recognisable as TRACEFLOW without the logo, how convincing the flattening is, and cost. Show the owner the screenshots, your recommendation and its weaknesses. **The owner chooses.** If none is striking, iterate here. Do not carry a weak signature into later milestones.

### 8.7 Gate G-3D (decides whether L2 ships)

L2 ships only if **all** are true, each with evidence:

1. The owner compares L1 and L2 at 375 and 1440 and clearly prefers L2.
2. The lazy scene chunk is at most 40 KB gzip.
3. On the median of five lab runs, LCP moves by no more than 100 ms and CLS stays 0.
4. At 4x CPU throttling, no task during initialisation exceeds 100 ms and none during a drag exceeds 50 ms.
5. A drag holds a median of at least 55 frames per second on a real mid-range phone. Without one, mark this `NOT TESTED` and let the owner decide whether phones get L1 only.
6. A forced context loss (`WEBGL_lose_context`) falls back cleanly.
7. No console errors in Chromium, Firefox and WebKit.

If any fails, delete the L2 code and the OGL dependency. **L1 in the chosen treatment is then the product, and that is a success.** Record the decision in an ADR either way.

## 9. Technology

### 9.1 Keep, at the current exact pins

Next.js 16.4.6, React and React DOM 19.3.1, Tailwind CSS and `@tailwindcss/postcss` 4.3.5, TypeScript 6.0.3, better-auth 1.7.27, pg 8.23.1, openapi-fetch 0.17.0, openapi-typescript 7.13.0, server-only, Vitest 5.1.1, Playwright 1.65.1, `@axe-core/playwright` 4.14.0, ESLint 10.15.0 with `eslint-config-next` 16.4.6, pnpm 9.15.9, Node 26 or later.

- **Browser support:** content and every task work in the current and previous major versions of Chrome, Edge, Firefox and Safari, and in current iOS Safari and Android Chrome. View transitions, scroll-driven CSS and WebGL are enhancements that may be absent.
- TypeScript stays at 6.0.3. ADR-0006 pins it because openapi-typescript 7.13.0 crashes with TypeScript 7. On 2026-11-25, 7.13.0 was still the latest openapi-typescript and declared a TypeScript 5 peer.
- On 2026-11-29 newer releases existed of better-auth (1.7.29, described as bug fixes), Vitest (5.1.2), ESLint (10.16.0) and `@axe-core/playwright` (4.14.1). `pnpm audit` on the committed lockfile reported no known vulnerabilities that day. Do not bundle upgrades into the redesign. At R0 run the audit again and check advisories for every pin; ship any needed fix first, in its own pull request.
- **Never go below these versions.** Security releases in autumn 2026 were fixed in Next.js 16.4.5, React 19.3.1 (Server Components) and Better Auth 1.7.16. The current pins meet all three.

### 9.2 What does each job

| Need | Use |
|---|---|
| Styling | Tailwind with CSS custom-property tokens; CSS Modules only where utilities become unreadable (scene, waterfall) |
| Motion | CSS, Web Animations API, React `<ViewTransition>`, the in-house scroll hook |
| 3D | SVG projection; optionally OGL 1.0.11 for L2 |
| Overlays and inputs | Native `<dialog>`, the `popover` attribute, `<details>`, `<select>`, range inputs. CSS anchor positioning only inside `@supports` with a fallback |
| Tree, listbox, combobox | Small in-house implementations that follow the ARIA Authoring Practices |
| Charts and map | In-house SVG on the existing `lib/chart.ts` and `lib/graph-layout.ts` |
| Fonts | `next/font/local` |
| Tests | Vitest and Playwright, including `toHaveScreenshot` |

### 9.3 Rejected, with reasons

Sizes are gzip of minified representative imports, measured with esbuild **outside** a Next.js build, so they are indicative. For scale, the whole `/` route ships about 152 KB of JavaScript today.

| Option | Why not |
|---|---|
| three.js (about 133 KB for a small subset) or React Three Fiber (about 250 KB) | Far too heavy for a few dozen faces. OGL with the needed modules measured about 18 KB |
| WebGPU | Not in stable Firefox on Linux or Android as of May 2026; nothing here needs it |
| GSAP (about 45 KB with ScrollTrigger) | Proprietary no-charge licence with prohibited uses, not open source, a poor fit for this Apache-2.0 repository; the platform covers the catalogue |
| Motion for React (about 36 KB with the needed features) | The platform covers the catalogue. `motion/mini` (about 3 KB) is allowed only by ADR, naming a catalogue row CSS and the Web Animations API cannot do |
| Lenis or any smooth scroll | Takes over scrolling |
| UI kits, icon, chart or animation-file libraries, Spline or model files, CDN assets | They bring a generic look, weight or remote requests |

A headless component library is allowed only by ADR, for a specific widget that cannot otherwise pass accessibility testing.

OGL caution: it is small and its last npm release was January 2025. Pin it exactly, keep it behind one module, and keep L1 complete without it.

### 9.4 Rules for any new dependency

Owner approval first. Exact pin; licence compatible with Apache-2.0; an ADR saying why the platform cannot do the job, the measured bundle change and how to remove it; a clean supply-chain gate. Only OGL is pre-justified here, and it still has to pass G-3D.

### 9.5 Platform facts checked on 2026-11-25 (check again at R0)

- `<ViewTransition>` is stable in React 19.3 and animates for transitions, Suspense and deferred values.
- The Next.js guide says view transitions work in the App Router without configuration. Transition types need Chromium 125 or newer or a recent Safari or Firefox.
- Same-document View Transitions became Baseline "newly available" in October 2025. CSS scroll-driven animations did so in October 2026, so many visitors will not have them yet.
- A nonce-based CSP in Next.js requires dynamic rendering and is incompatible with Partial Prerendering.

## 10. Architecture, folders, code standards

### 10.1 Rendering

- Server Components by default. Client islands only where there is interaction: home controls and stages, chapter ruler, copy buttons, trace view and inspector, charts, map, trace and service tables, freshness and polling, settings form, sign-in and sign-out, Jump, drawers and sheets.
- A nonce CSP needs **every HTML response to be dynamic, including not-found and error pages.** A statically generated 404 would carry scripts without a nonce and break. Verify the built app by loading an unknown URL and reading the console.
- No home scene or scroll code in `/app`, `/demo` or `/docs`. Verify with the bundle report.
- Everything new is computed from data the app already gets. The redesign needs no API change.

### 10.2 Target structure (follows V2 section 13)

```
apps/web/
  public/               only for files that need a fixed URL, such as the social image (D-14)
  e2e/                  existing specs plus visual, motion, keyboard and security specs
    fixture-api/        test-only stand-in for trace-api (section 19.2)
  src/
    app/                same routes; thin pages that compose features
    assets/fonts/       woff2, OFL.txt, SHA256SUMS
    components/
      ui/               buttons, fields, dialog, sheet, drawer, popover, tag, notice,
                        empty and problem states, skeleton, tooltip, copy, data table
      icons/  brand/
      shell/            public header, chapter ruler, footer, app rail and top bar, demo and
                        docs shells, breadcrumb, Jump, range, scope, freshness, caveat
      charts/           time series, histogram, percentile plot, measure strip
      traces/           list, detail, waterfall, tree, table, inspector, ruler,
                        overview strip, duration bar
      topology/         map, edge table, neighbourhood diagram
    features/
      solid-time/       geometry, SVG object, controls, webgl/ (only if G-3D passes)
      home/             one folder or file per chapter
      docs/  overview/  onboarding/  settings/
    content/            demo traces, collector config, page copy
    lib/                domain logic (existing), plus service colour
    styles/             tokens, base, motion, view transitions
```

Moving files to match this map is allowed. Each move updates imports, tests and the isolation file list (T-12) in the same commit. Keep the current habit of tests next to the code. Create no empty folders. Share a component only when it has two real users. At the end, delete every old style, component and token that nothing uses.

### 10.3 Code standards

Strict TypeScript, no `any` or `@ts-ignore` without a written reason. Lint, type check, tests and build pass with no new warnings. Pure logic (geometry, colour, scaling, zoom windows, formatting) lives outside components and has unit tests. Aim for files under about 300 lines and split by responsibility. Never interpolate telemetry into HTML, style strings or URLs without encoding. No stray console logging, commented-out code or placeholder text. Follow the repository's licence-header habit. Comments explain why.

### 10.4 State and data

The URL holds shareable state. Zoom window, view mode, expanded rows and slider positions stay local. No global store and no client query library. All server reads go through `lib/server/data`, which checks access on every call and returns a result type. No `use cache` or shared caching for private data. Server actions check access again. The browser never calls the query API.

## 11. Shells, navigation, system states

### 11.1 Public site: "the page is a trace"

- **Header on `/`:** lockup linking to `/`; the **chapter ruler**; then Docs, Demo (only when the profile allows it) and GitHub. Sticky, at most 64 px. Set scroll padding so it never covers a focused element or an anchor target.
- **Chapter ruler:** plain text hash links ("Problem", "Five requests", "Features", "Walkthrough", "Architecture", "Run it", "Open source", "Questions"). Text positions stay fixed. A thin track under them has segments proportional to each chapter's real scroll length and a tape playhead at the current position, both recalculated on resize and moved with transforms. The current link has `aria-current="location"`. No invented durations. No label contains "demo" (T-07). Skip link plus lockup plus eight chapters plus three links is 13 tab stops, inside T-03.
- **Compact form:** below 1024 px, and at any width where the eight labels do not fit on one row (check 1024 to 1280 px), show a thin progress line and a "Sections" button that opens the list.
- **Docs and other public pages:** the same header without the ruler.
- **Footer** (`footer`): lockup; "Self-hostable, open-source distributed tracing. V1, in development."; Docs, Live demo (when allowed), GitHub, Apache-2.0 licence, and the security docs. A still drawing: the playhead at rest at the end of a time axis.

### 11.2 App shell

- **1024 px and up:** a left rail of about 232 px that collapses to 64 px with tooltips. Store the choice in a first-party preference cookie that the server layout reads, so there is no layout jump on load. The navigation named "Primary" holds exactly the seven routes with icons and labels (T-01) and `aria-current="page"`. At the foot: in `operator-prod`, "Signed in as GitHub ID ..." and Sign out; in `local-dev`, a plain line saying this profile has no sign-in. Only one navigation named "Primary" is exposed at a time: rail or drawer, never both.
- **Top bar:** breadcrumb and a **Jump** button. Below it each page has a sticky toolbar with only the controls it supports: range, scope, freshness. On short screens (under 640 px high) the toolbar does not stick.
- **768 to 1023 px:** a top bar with a menu button that opens a drawer (modal `<dialog>`, Escape closes, focus returns).
- **Under 768 px:** one row with mark, page name and menu. No bottom tab bar. No two-row navigation.
- Skip link "Skip to content" everywhere; "Skip to results" on data pages.

**Jump** is the one new navigation feature. It opens from its button or Ctrl+K (Command+K on macOS). A modal dialog holds a combobox with a list. It offers only what exists: the seven app routes; services, loaded when it opens through a server action that uses the guarded data layer, with loading, error and none states; and "Open trace ..." when the input is 32 hexadecimal characters, validated with the existing helper. Enter goes, Escape closes and returns focus. It searches no spans, operations or attributes and must not pretend to. It appears only in `/app`.

### 11.3 Demo shell

A persistent, sticky ink band with white text, `role="note"`, `demo.banner`, exact text (T-13). It must not cover focused content. Header: lockup, a "Demo" navigation with Overview, Services and Traces, then Docs and GitHub. No link to `/app`, `/login`, settings or onboarding.

### 11.4 Docs shell

`docs.version-banner`; sidebar `docs.nav` with `aria-current` on wide screens; a closed `<details>` (`docs.nav-details`, `docs.nav-mobile`) on small ones; an on-page table of contents where the playhead marks the current heading; `docs.prevnext`.

### 11.5 System states (design each one; none is an afterthought)

| State | Requirement |
|---|---|
| Loading | A route-level skeleton that matches the final layout of that page (list, trace, map, charts and so on are different), no shimmer, no layout shift |
| `empty-nodata` | Nothing ever received: say so and link to onboarding (app only) |
| `empty-window` | Nothing in this range: show when the last span arrived and offer a longer range |
| `empty-nomatch` | Filters or search match nothing: name them and offer to clear |
| `error` | Heading, explanation, server detail and field errors if any, "retry after" when given, and the right action (reset view, sign in or retry). Cover every `lib/problem-copy.ts` code: `invalid_parameter`, `window_too_large`, `cursor_invalid`, `cursor_filter_mismatch`, `unauthorized`, `forbidden`, `not_found`, `query_timeout`, default |
| `partial` | A notice with icon and text next to what it affects. One failed panel never blanks the page |
| Session expired | Go to sign-in with `reason=expired` and a safe return path, from page loads and from client actions |
| Pending | The control that was used says what is happening ("Loading…", "Refreshing…", "Saving…", "Redirecting to GitHub…") and cannot be sent twice |
| Large or lite data | Said plainly next to the view it changes |
| Slow or failed refresh | Keep the old data visibly dated; never show it as fresh |
| Without JavaScript | Public content, docs, range links, filter forms and login messages remain usable |


## 12. Page-by-page specifications

For every page, design and screenshot all states in 11.5 that apply, at the widths in section 14. "Keep" means the current content and behaviour survive. Read each current page before replacing it.

### 12.1 `/` (home)

**Job:** understand what TRACEFLOW is, believe it because the visuals are real, then try it or run it. It must not depend on the query API.

| # | Chapter and test ID | Composition |
|---|---|---|
| 1 | Hero, `home.hero` | Section 8; stage 1 |
| 2 | Problem | Full-width bench; text beside loose rows |
| 3 | Five requests, `home.journey-section` | Scenario rail over one large shared chart |
| 4 | Features, `home.features` | Editorial sequence of live specimens at varied scale |
| 5 | Walkthrough, `home.walkthrough` | Stage 2 |
| 6 | Architecture, `home.architecture` | One continuous drawing |
| 7 | Run it, `home.getting-started` | Oversized commands |
| 8 | Open source, `home.oss` | Short, typographic, asymmetric |
| 9 | Questions, `home.faq` | Question list in columns |
| 10 | Final call, `home.final-cta` | The object at rest |

#### Art direction, chapter by chapter

The signature stays in the hero, but every chapter needs one strong idea of its own, built from real material and the five laws. Treat these as starting points to prototype and improve. None of them adds a scroll stage or an uncatalogued animation.

| Chapter | Surface | The one strong idea |
|---|---|---|
| Hero | Paper studio sweep | The object at large scale over its root dimension line, with the wide headline set against it |
| Problem | Bench | Density you can feel: nine full records in narrow type, which then indent into a tree joined by ink elbow connectors |
| Five requests | Paper | One chart as wide as the grid with tall bars; each tab carries its real duration, so the slow one stands out before any click |
| Features | Paper and bench in turn | A set of drawing sheets at deliberately unequal sizes: the waterfall largest, the missing-parent break drawn oversized, withheld percentiles as large hatched slots |
| Walkthrough | Bench, wide | The same coloured bars visibly become the three map nodes |
| Architecture | Paper | One unbroken drawing across the grid, with the browser boundary as its heaviest line |
| Run it | Bench | Two commands at display size in the mono face (its only display use), with nothing competing |
| Open source | Paper | "Apache-2.0" as the only large element, set off-centre in wide type |
| Questions | Paper | A calm index: two columns of questions divided by rules |
| Final call | Paper | The hero's object again, flat and full width, playhead parked at the end: the last frame of the story |

Where chapters meet, let a time axis, rule or elbow connector lead the eye from one to the next. Surfaces stay light.

#### Chapter requirements

**1. Hero.** A plain sentence-case line "Distributed tracing, self-hosted" (not tracked capitals). H1: the tagline. Supporting text, kept: "TRACEFLOW is an open-source tool for following one request across your services and finding where latency and errors start. V1 is in development." Calls to action: "Explore live demo" (`home.cta-demo`) when the demo is allowed, otherwise "Read the docs" (`home.cta-docs`); and "View GitHub" (`home.cta-github`).

**2. Problem.** H2: "When one request crosses several services, logs stop being enough" (reworded so it matches the three-service example). Keep the two ideas: the cause of a slow checkout or a 502 is often a few hops away; TRACEFLOW lays out the spans your services emit so you can follow evidence. Interaction: the hero's nine spans as unordered rows (sorted by span ID), each with service, name, span ID, parent ID and duration. These are real fields, **not invented log lines**, so do not call them logs. The button "Connect by parent ID" turns them into the tree (MO-04); it then reads "Show unordered rows". Use a real list, reorder the DOM, announce the change. Caption: "Same nine spans, same fields. Only the order and indentation change."

**3. Five requests.** Keep the heading "A request, five ways", the introduction and each scenario's facts. Five tabs (`home.journey.step`) with arrow, Home and End keys, never autoplaying. One chart on a shared axis, with a two-option radio group: **Fit to trace** (default) and **Same scale** (every scenario against the longest, 828.3 ms). In Same scale the other four become slivers, which is the point; offer a plain line computed from data: normal 26.6 ms against slow 828 ms, about 31 times longer.
Slow: copy keeps "0.8 s". Error: error styling on the five error spans and not on the database span, exactly as recorded. Parallel: a bracket marks the two branches that overlap. Missing parent: the break symbol, the words "parent span not received", no ghost parent. The link "Look for traces like this in the live demo" appears only when the demo is allowed. Phones: a scrollable tab rail with a visible cue, text above, two-line rows.

**4. Features.** H2 "What you get today". Keep the six facts from the current feature copy. Each is a **working specimen** on demo data, with different sizes and layouts. Not six cards. Specimens reuse the product's presentational parts and pure logic only: **no URL writes, server actions, polling, server data modules or app-only links on public pages.** Several current components do these things (the trace view writes `span=` into the URL; the trace table imports a server action), so separate the presentation first.

1. Waterfall, tree and table: the parallel trace; switched with pressed buttons (T-02).
2. Honest about gaps: the missing-parent trace with the orphan group and its notice.
3. Services and latency: SERVER spans of the five captured traces, labelled as such: gateway 4, orders 5, inventory 6. For orders, nearest-rank p50 is 22.6 ms, then "p95 not shown: 5 samples (needs 20)" and "p99 not shown: 5 samples (needs 100)". Compute these with a tested helper.
4. Dependency map: from the parallel trace, gateway to orders (1 parent-child pair) and orders to inventory (2 pairs), with the same facts in a table.
5. Ingestion visibility: the reject reasons the receiver can report (`invalid_id`, `invalid_timestamp`, `invalid_span`, `conflicting_replay`, `trace_span_limit`) with the advice text from `lib/onboarding.ts`. Show no counts.
6. Self-hostable: PostgreSQL, one Go service, one Next.js app and an OpenTelemetry Collector, started with Docker Compose.

**5. Walkthrough.** H2 "Waterfall and map". Stage 2: the parallel trace's waterfall gathers into three service nodes and the two observed edges draw (MO-07), with three short narration steps that also read as a static list. The caveat that a missing edge does not prove there is no dependency is visible. A table of the edges follows. Static fallback: the two figures side by side or stacked.

**6. Architecture.** H2 "How it fits together". The three steps are a real sequence, so number them; this is the only numbering on the page. One drawing: your services, Collector ("removes common secret-bearing attributes"; never claim it removes all secrets), receiver, PostgreSQL, query API, web app, your browser, with a visible boundary showing that the browser talks only to the web app. Duplicates are absorbed and conflicting replays kept apart. Link "Read the architecture notes". Horizontal on wide screens, vertical on phones.

**7. Run it.** H2 "Run it locally". The two commands very large on the bench with copy (`home.start.copy`), the prerequisites (Docker with Compose, make, openssl), "Then open `http://127.0.0.1:3000/app`" as text rather than a link, and a link to getting started.

**8. Open source.** Keep the facts: Apache-2.0; read, run, fork; decision records live beside the code. Link "Source on GitHub" and the decision records in the repository. Add the contribution link only after D-15. No counts and no runtime calls to GitHub.

**9. Questions.** H2 "Questions". The seven current questions as `<details>` (`home.faq.item`), with D-01 corrections. Keep the first answer's opening (T-06).

**10. Final call.** H2 "See a trace for yourself". The flat object, still, with the playhead at the end. A plain second drawing, not a second live scene. Links: live demo (when allowed), Getting started, View GitHub.

**Done when:** T-02 to T-10 pass; each chapter has its own composition; no card grid; no sideways page scroll at 320 or 360; the reduced-motion, no-JavaScript and no-WebGL screenshots carry the same information; budgets in section 16 pass.

### 12.2 Documentation: `/docs` and five pages

**Job:** install, instrument, understand, operate and know the limits. External links go only to the TRACEFLOW repository (T-16). Docs are quiet and highly readable: reading style, anchored headings, copy buttons on every code block (reporting "Copied"), tables and code that scroll inside their own labelled region, shell from 11.4. One signature touch only: the playhead in the table of contents. Keep all current content, then apply the corrections below. Verify every command and sample against the repository; mark any you could not run as `NOT TESTED` in your report.

| Page | Must contain |
|---|---|
| `/docs` | Version banner; accurate status table and callout (D-01); a reading path for each of the three kinds of reader; links to all five pages |
| `/docs/getting-started` | Prerequisites, environment, `make env`, `make up`, `make down`, sample traces including `docker compose run --rm load`, the scenario walkthrough (filter by "Has error spans", then "Next error span"), troubleshooting |
| `/docs/instrumentation` | OpenTelemetry SDK configuration, expected output, copyable examples checked against the demo services |
| `/docs/architecture` | Shared architecture drawing, data flow, trust boundaries, exact protocol, retention, sampling, profiles table |
| `/docs/deployment` | Local and single-server operator instructions, TLS, secrets including `TRACEFLOW_AUTH_SECRET`, backup, restore, update and rollback, all derived from the runbooks and release evidence, saying clearly that no real host has been deployed |
| `/docs/security` | Threat boundary, ingestion off by default, redaction and its limits, sign-in status, scan results with open third-party CVEs, no independent review, how to report a problem (D-15) |

`docs.spec.ts` currently requires phrases such as "Not built yet" and forbids naming `compose.production.yaml` on the deployment page. Update those assertions together with the corrected text and record them. While still true, keep the security phrases "Real GitHub sign-in has not been tested", "Sign-in is implemented for the operator-prod profile" and "Remote OTLP ingestion is off by default".

### 12.3 `/login`

**Job:** sign in and return to where you were going. Wide screens: the form in a left column; on the right, a still, `aria-hidden` flat object with the playhead at zero. Phones: lockup and form only. H1 "Sign in".

| Situation | Shows |
|---|---|
| Default | Button "Sign in with GitHub" (`login.github-button`); "Access is limited to allow-listed GitHub accounts." |
| Safe `next` other than `/app` | "Sign in to continue to {path}." (path in its own element, T-21) |
| `signedout=1` | "You have signed out." |
| `reason=expired` | "Your session expired. Sign in to continue to {path}." or without the path; unsafe paths ignored |
| `error=denied` | "This GitHub account is not allowed on this deployment." |
| Other error | "Sign-in did not complete. Try again." |
| Starting | "Redirecting to GitHub…", button busy |
| Start failed | "Could not start sign-in. Check your connection and try again.", button usable again |
| Not configured | "Sign-in is not configured on this deployment." Name no environment variables |
| Already signed in | Redirect to `next` |
| Other profiles | 404 |

### 12.4 `/demo`

**Job:** investigate without installing anything (J-05), always knowing the data is synthetic. Calls only the endpoints the public demo exposes: overview, server latency, services, one service, traces and trace detail.

Order: banner and header; title, range and the current introduction facts (gateway, orders, inventory; five deterministic request kinds; read-only; fabricated); **"Start here"**, up to three real entry points built from the current data: "Open the slowest request" and "Open the latest error" from the overview exemplars, and "Open a trace with a missing parent" when a loaded trace has one. Hide any that has no data. Then filters (service, trace status, minimum duration, Apply, `demo.filters.clear`), `#overview` (measure strip and charts), `#services`, `#service` when `?service=` is set ("Investigating {service}": five measures, operations with evidence links, observed calls, idle and not-found states), and `#traces` (list with paging). It uses app components in a roomier arrangement. Where it auto-refreshes, new traces wait behind "N new traces". Every state in 11.5 that applies, including no match and empty window.

### 12.5 `/demo/traces/[traceId]`

The full trace view of 12.9 with demo links, banner, a way back to the demo trace list, not-found state, `system.404` for a malformed ID, and `span=` links that survive reload. No private call or link (T-12).

### 12.6 `/app` (overview)

**Job:** answer "is something wrong, and which trace shows it?" quickly (start of J-02).

- Toolbar: range, service scope, freshness with opt-in auto-refresh.
- **Measure strip** (`overview.kpis`), one ruled band instead of six cards: Requests, Error rate, p50, p95, p99, Traces, each with its unit and note. A withheld percentile is a hatched slot with the reason. "View example" under error rate and p95 opens the evidence span. The population note stays (`overview.population`). Two columns on phones.
- **Aligned small multiples:** latency, error rate and throughput stacked on one time axis with a **shared time cursor**, so one pointer or arrow key reads all three at the same bucket. Each keeps its own table view.
- Top services with the percentile range plot, and recent traces with duration bars, "Open the full trace list". New rows brought by auto-refresh wait behind "N new traces".
- Ingestion health: accepted, duplicate, rejected, conflicts, received, last request, "Connection help". Then the sampling caveat.
- States: never ingested (onboarding link); empty window (last span time, "Show last 7 d"); independent failures per region.

### 12.7 `/app/onboarding`

**Job:** get the first real trace (J-01). Four real, numbered steps beside a status panel that stays visible on wide screens.

- Status: **waiting** ("No data yet — listening.", break symbol), **quiet** (connected before, nothing accepted in 15 minutes), **connected** (count, latest request, "Open the latest trace"). MO-18 once on connect. Announce changes of state, not every poll.
- Checks every 3 s only while waiting and visible; says "Checking every 3 s." or "Paused (tab hidden)."
- Warnings for failed ingest requests by HTTP status and for each reject reason with its advice; keep the note that spans dropped before reaching TRACEFLOW never appear here.
- Collector configuration from the single source (D-03), in a focusable scroll region with copy. Troubleshooting: the three current items.

### 12.8 `/app/traces`

**Job:** find the trace that matters.

- Filter form (GET, works without JavaScript): service (any span); status "Any", "Has error spans", "No error spans"; minimum duration with format help and an inline message; Apply; Clear. Removable chips named "Remove filter ...". Notices for invalid parameters. Under 768 px the form sits in a disclosure that shows how many filters are active.
- Result line: count (with "+" when more exist), newest first, the UTC window, and "traces involving this service (any span)" when filtered.
- Columns: Start (UTC), Trace ID, Root operation (or "root not received"), Services (four, then "+n"), Duration with a **duration bar**, Spans, Errors, Status, Completeness (D-12).
- Sorting acts on loaded rows only. When the order is not newest first, say "Sorted within N loaded traces".
- Paging as in 3.1. This list refreshes only when the user asks.
- Phone row, three lines: root operation with error mark; duration bar and value; start time, spans, services and any gap flag. Nothing is lost: remaining values stay available in the row's accessible content or an expander.
- States: never ingested, no match, empty window, error with reset, loading.

### 12.9 `/app/traces/[traceId]`: the flagship product screen

**Job:** show where the time went and where the error started (J-02, J-03). This is the most important screen in the product. It is the first page you rebuild (milestone R3) and gets the most iteration.

```
Wide (inspector beside the views from 1320 px)
+------------------------------------------------------------------+-------------+
| Traces / 4f2a91c0                                     Updated ... |             |
| gateway: GET /checkout                                           |             |
| trace ID (full, mono) [Copy]                                     | Inspector   |
| Start | End | Duration (basis) | Status | Spans | Services       | status      |
| notices                                                          | timing      |
| overview strip: whole trace  [====window====]   zoom  reset      | attributes  |
| [Waterfall] [Tree] [Table]    [Next error span] [Expand] [Collapse]| events    |
| time ruler ---------------|playhead +1.6 ms---------------------  | links      |
| v gateway  GET /checkout  |================================|     | quality     |
|   v gateway GET            |===============================|     |             |
|     v orders GET /orders    |=============================|      |             |
+------------------------------------------------------------------+-------------+
```

- **Header** (`trace.header`, `trace.summary`): breadcrumb, "service: root name" or "Trace (root not received)", full ID with copy, start, end, duration with its basis ("root span" or "estimate"), status (D-12), span count, services.
- **Notices** (`trace.notices`): truncated, missing parent, several roots, no root, clock skew, estimated duration, recently received. Then the sampling statement with last span received.
- **Overview strip with time-window zoom** (new; computed from the loaded spans): the whole trace in miniature with a selectable window. Pointer drag, plus equal buttons for zoom in, zoom out, earlier, later and reset (no drag-only path). Local state, not in the URL, no request. Changes only on an explicit action, never from selection or refresh. The ruler relabels, clipped bars show a continuation mark, and the view says "Showing x to y of z". If the selected span is outside the window (after "Next error span" or a `span=` link), leave the axis alone, mark the row as outside the window and offer "Show this span". For large traces the strip draws a capped, aggregated shape and says so.
- **Views:** pressed buttons (D-06). Waterfall: sticky ruler; name column with indent guides, service colour mark, service name, span name and error mark; the orphan group under a break symbol titled "Parent span not received"; **dimension-line bars** with end ticks and duration labels that never collide or leave the plot; negative durations are listed as clock skew and not drawn. Tree and table remain complete alternatives.
- **Playhead:** selecting a span places a line at its start with a tape tag showing the offset. Selecting a visible row never moves the axis, scroll or row order. An explicit jump ("Next error span", a `span=` link) may scroll its target into view, and never changes the axis or order.
- **Inspector** (`trace.inspector`): everything in 3.1, grouped into status, timing, identity, attributes (span and resource), events with offsets from span start, links, scope, quality. Long and nested values wrap or expand; each has a sensible copy action where useful. Empty text "Select a span". Lite loading, failure and retry.
- **Placement:** from 1320 px a side column of about 380 px; 768 to 1319 px below the views with a "Go to span details" control that moves focus only when pressed; under 768 px a bottom sheet (`<dialog>`) with a Close button, whose closing returns focus to the row. On phones the sheet opens when the user taps a row or presses "Details"; "Next error span" selects the row, brings it into view and focuses it without opening the sheet, so repeated use is not interrupted. Escape closes the sheet first, then clears the selection.
- **Phone waterfall:** two lines per row (name and duration, then a full-width bar), at most four ruler ticks, nothing clipped (D-08).
- **Keyboard:** the full contract in 3.1, as an ARIA treeview with useful accessible names. "Next error span" moves focus to the row it selects (T-19).
- **Size:** keep the 1,000 and 5,000 thresholds unless measurement justifies a change. Measure 1,000 and 5,000 spans. Virtualise only if measurements require it, and then keep tree semantics (level, set size, position).
- States: loading, `trace.not-found` ("Trace not found." with its reasons and a way back), error, malformed ID (`system.404`), partial, truncated, lite, large, single span, all errors, no root, many roots, updated live, hostile or very long names.

### 12.10 `/app/services`

**Job:** which service is slow or failing? Range, freshness, a client search ("Filter services") with its own no-match state, and a sortable table, default requests descending: Service ("idle in window" when applicable), Requests ("no server spans" when none), Error rate with count, p50, p95, p99, Samples, Last observed. Add a **percentile range plot** per row on one shared scale, always beside the numbers and never instead of them; withheld values keep "n<20" or "n<100" with the sample count. Keep the population note (`services.population-note`) and caveat. Phones: stacked rows with the plot. States: never ingested, empty window, error, loading.

### 12.11 `/app/services/[serviceName]`

Breadcrumb; name; last observed; range; freshness. Idle notice with "Show last 7 d"; "spans but no SERVER spans" notice; five-measure strip and population note; latency and error charts; **operations** table (requests, error rate, three percentiles, samples, evidence: "slowest request", "latest error", up to three error traces) with the per-operation chart on `?operation=` at `#op-chart` and "Hide operation chart"; a small **neighbourhood drawing** of observed callers and callees above the downstream and upstream edge tables, with both no-edge sentences kept, including that this does not prove the service makes no calls; recent traces and "Open filtered trace list". `service.not-found` ("No such service.") with a way back. Handle encoded, long and non-Latin names.

### 12.12 `/app/map`

**Job:** which services call which, and what proves it (J-04)?

- Range, freshness, the caveat (`map.caveat`).
- **Graph:** on the bench; each node is a plate with a service colour edge, full name (truncate visibly and give the full name to assistive technology and on focus), requests and error rate or "no server spans". Edge width follows call volume on a log scale with a legend. Errors show as a restrained dashed fault overlay with an icon and count in the legend and details, not as a thick red stroke. Layout stays deterministic. No flowing particles.
- **Controls:** a compact icon cluster for zoom out, zoom in and fit, plus a "Move view" popover with the four pan buttons. Keep zoom limits and all keys in 3.1. Keep a non-drag path for everything.
- **Evidence:** selecting a node or edge shows details with supporting-trace links. Fix D-10: put the details after the graph in the DOM. A selection made in the edge table moves focus to the details heading; a selection made on the graph keeps focus there and announces the details. Escape, from the graph or the details, clears the selection (the J-04 test expects the details to disappear) and "Back" does the same; focus returns to the row or node it came from. Mind T-20.
- The edge table (`map.edge-table`, filterable) is always present and is the primary alternative.
- More than 50 services: table first, "Show graph anyway". Phones: graph hidden until "Show graph".
- States: never ingested; no services in window; services but no cross-service edges (list them); error. Test a 50-service map with seeded fixture data and report timing.

### 12.13 `/app/analytics`

**Job:** how have latency and errors changed, and how much data backs it?

- Scope form: service; operation (disabled until a service is chosen); bucket; compare with previous period; Apply; Reset. Notices for a never-observed service and a failed previous-period request.
- **Latency over time**, full width: p50, p95, p99 and, when comparing, previous p50 and p95; legend toggles; a **Linear or Log** radio group (default linear; the axis says "log scale").
- Error rate over time. Percentile table with "nearest-rank" or the reason it is withheld. **Distribution** histogram with markers for any available percentile, the excluded negative-duration count and a table alternative. These two sit side by side on wide screens.
- Error breakdown by operation when scoped, else by service, with error-trace links. Sample counts: SERVER spans, errors, status unset, excluded for clock skew. Source line (`analytics.source`) and caveat.
- Vary panel sizes by importance; do not stack identical boxes. States: never ingested, no SERVER spans in window, error, per-panel failure, loading.

### 12.14 `/app/settings`

A settings layout: section names on the left, content on the right; one column on phones.

- **Retention:** the form (whole days 1 to 90; "Enter a whole number from 1 to 90."; save disabled until a valid change; "Saving…"; "Retention set to N days. Recorded in the audit log."; server field errors; expired session goes to sign-in). Lowering opens a confirmation in a native `<dialog>`, as today (never `window.confirm`): "Reduce retention to N days?", what will be deleted and when, that it cannot be undone, Cancel focused first, focus returned afterwards. Current value, next run, last run with counts, a warning if the last run was not ok. Read-only deployments get the read-only notice.
- **Deployment:** profile, operator text (D-02), "All times are shown in UTC." **Limits:** the five read-only limits. **Ingestion:** last hour and "Connection help". **Unavailable** and error states.
- The rail preference is the only interface preference. Add no theme or time-zone settings.

### 12.15 System views

- **Not found** (`system.404`, H1 "Page not found"): the break symbol across a time axis, plain words and safe ways onward. App and demo versions keep their shells. A gated 404 must not echo the path or differ between gated paths. Keep the current status-code behaviour for malformed trace IDs unless changing it is trivial and tested.
- **Server error** (`system.500`, root, app and demo error boundaries): what happened, a retry button, a way home, no stack traces or internal messages. Add `global-error.tsx` if the root layout can throw.
- **Session expired:** the sign-in state in 12.3.

## 13. Shared components

Record each in `component-inventory.md`: props contract, states, keyboard, focus, responsive behaviour, test IDs, motion IDs, performance note.

| Component | Requirements |
|---|---|
| Time series chart | Text stays at least 12 px at every width (D-07): either draw at measured pixel width in a reserved height, or stretch only the plot paths (non-scaling strokes) and place text and markers in HTML. Dash, marker and direct end labels per series; coinciding series remain identifiable; explicit scale control; gaps and partial buckets shown; focusable, arrows plus Home and End with a polite readout on key use only; legend toggles with pressed style; table view; reserved height so layout never shifts |
| Histogram | Same text rule; bin ranges and counts reachable by keyboard and table; percentile markers only when values exist |
| Percentile range plot | Shared zero-based scale, distinct shapes, numbers always visible, hatched withheld slots |
| Measure strip | Semantic list, tabular figures, unit beside value, note and evidence link slots |
| Duration bar | Width relative to the longest **loaded** trace, said in the column header; no bar for clock skew; estimates get a dashed outline and "≈"; rescales instantly when rows change |
| Data table | Real `<table>`, caption, `aria-sort`, sort buttons, row and column headers, a phone layout, a labelled scroll region when needed |
| Waterfall, tree, table, inspector | Section 12.9; shared geometry and colour helpers |
| Map, edge table, neighbourhood | Section 12.12 |
| Range, scope, filter fields | Links and GET forms, visible labels, errors tied to fields, current range marked |
| Freshness, auto-refresh | Contract in 3.1; no overlap; pause when hidden |
| Dialog, drawer, sheet, popover | Native elements; labelled; focus trapped where modal and restored; Escape; scroll locked only while modal |
| Jump | Section 11.2; ARIA combobox pattern |
| Notice, empty, problem, tag, badge | Icon plus text, never colour alone; keep `data-state` and `state.*` IDs |
| Skeleton | One per page layout; hidden from assistive technology with one status message |
| Copy button, code block | "Copied" for 2 s, announced; failure says so; code scrolls inside itself |
| Tooltip | Hover and focus, dismissible with Escape, never the only source of information |
| Chapter ruler | Section 11.1 |

## 14. Responsive design

**Test at** widths 320, 360, 375, 768, 1024, 1440 and 1920; heights 640, 800 and 900; 667 by 375 and 812 by 375 landscape; 1440 by 600; 768 by 1366; 200% zoom; 320 CSS px reflow (400%); and the WCAG text-spacing overrides.

- No sideways page scroll anywhere. A region that must scroll sideways is labelled, focusable, visibly scrollable and has a non-visual alternative.
- Targets: at least 44 px for primary actions, 40 px for controls, 32 px for dense rows, never under 24 px.
- Nothing depends on hover. Use `svh` or `dvh` correctly, respect safe areas in sheets, and keep sticky elements from eating short screens or covering focus.

| Pattern | Wide | Middle | Phone |
|---|---|---|---|
| Public navigation | Links and chapter ruler | Progress line and Sections | Same |
| App navigation | Rail | Drawer | One-row bar and drawer |
| Hero | Section 8.3 | Stacked | Portrait pose, no pinning |
| Scroll stages | Pinned | Static | Static |
| Filters | Inline | Wrapped | Disclosure |
| Tables | Columns | Priority columns, rest reachable | Designed multi-line rows |
| Waterfall | Two columns | Narrower names | Two-line rows |
| Inspector | Side column from 1320 | Below | Bottom sheet |
| Charts | Full | Full | Same text size, fewer ticks |
| Map | Graph, then evidence and table | Same, stacked | Table first, graph on request |

Phone layouts are designed, not shrunk. An investigation must work on a phone through the list, tree and table.

## 15. Accessibility (WCAG 2.2 AA target)

Keep every contract in `accessibility-matrix.md` and update it for new components.

- Text contrast at least 4.5:1 (3:1 for large text), non-text 3:1. Enforced by the token script.
- Everything works with a keyboard, in a logical order, with a visible focus indicator that is never hidden by sticky bars (2.4.11). No drag-only action (2.5.7). Targets per section 14.
- One `h1`, correct heading order, landmarks, skip links, `lang`, unique page titles.
- Native elements first; ARIA only where needed, following the Authoring Practices for tree, tabs, combobox and listbox.
- Live regions are rare and polite. No announcement on every poll or pointer move.
- Charts, the object and the map always have table equivalents with the same facts.
- Errors are identified in text and tied to their fields. No time limits. No flashing.
- Check forced-colours mode: bars, selection, focus and the playhead stay visible.
- Check grayscale and protanopia, deuteranopia, tritanopia and achromatopsia (Chromium's `Emulation.setEmulatedVisionDeficiency`) on the trace view, charts and map. Service identity and errors must stay readable through text and shape.
- Automated: axe with the WCAG 2.0, 2.1 and 2.2 A and AA tags, zero violations on every route and every state, including open dialogs, sheets, Jump and errors. Automated checks do not prove conformance.
- Manual: keyboard pass of J-01 to J-06, recorded. Screen-reader pass with VoiceOver or NVDA using a written script. If you cannot run one, mark it `NOT TESTED` and give the owner the script. The repository records VoiceOver as not tested today.

## 16. Performance

**Re-measure the baseline at R0 on your own machine.** Repository documents report a single Lighthouse run: `/` mobile 99 with LCP 2.12 s and CLS 0; docs 2.04 to 2.18 s; `/demo` 2.25 s; route JavaScript 140 to 152 KB gzip (about 140 KB of it framework); CSS 6.5 KB. The room under 2.5 s is small.

| Budget | Limit |
|---|---|
| Lab LCP, public routes, Lighthouse mobile, median of 5 | 2.5 s or less, and no more than 200 ms worse than your R0 median |
| Lab CLS, every route, including font load and refresh | 0.02 or less; aim for 0 |
| Lab total blocking time, mobile | 200 ms or less |
| Initial JavaScript per route, gzip | At most 25 KB above your R0 figure and never above 200 KB |
| Lazy scene chunk (L2 only) | 40 KB gzip |
| CSS per route, gzip | 25 KB |
| Fonts | 150 KB in total; preload only what the first view needs |
| Illustration SVG per public route, gzip | 60 KB |
| Third-party requests | Zero |
| Interaction to next paint at 4x CPU: sort, tab, view switch, span select, expand | 200 ms or less, and nothing measured today gets over 20% slower |
| Turn drag and stage scroll at 4x CPU | No task over 50 ms; report frame rate |
| 200-row trace list at 4x CPU | No load task over 150 ms (today 129 ms is reported) |
| 1,000-span and 5,000-span trace, unthrottled | First rows drawn and keyboard-operable within 2.5 s and 5 s after the response; select and expand 200 ms or less |
| 50-service map, unthrottled | Drawn within 1 s after the response |

The last three rows are new targets with no baseline. If one is missed, record the measurement and a mitigation and ask the owner. Never drop data to hit a number.

**Techniques:** server rendering first; small client islands; lazy-load only what is not needed for the first view; the H1 is the likely LCP element and nothing may delay it; reserve space for everything that loads; no images that need run-time optimisation; measure before adding memoisation or virtualisation.

**Method:** production build in the container or standalone server. Extend `scripts/lighthouse.sh` to take the median of five; use `ui-acceptance.mjs` for bundles and dense lists. Record machine, browser version and throttling. Field targets (p75 LCP 2.5 s, INP 200 ms, CLS 0.1) stay `NOT TESTED` until there is real traffic. Server performance targets in V2 are unchanged.

## 17. SEO and metadata

- Every route has a unique, accurate title and description. Fix D-04.
- **Indexing depends on the profile at run time.** Only `public-demo` may be indexed: public pages and `/demo`, with `/demo/traces/*` set to `noindex`. `operator-prod`, `local-dev` and unknown profiles send `noindex` everywhere and a disallow-all robots file.
- One image serves many profiles, so `robots` and `sitemap` routes must read the profile **at request time** (force them dynamic). Test every profile against the same build.
- Add `metadataBase`, canonical URLs, a sitemap and social-image tags only when a public URL is configured (`TRACEFLOW_PUBLIC_URL`, validated as an https origin; document it in `.env.example`). Build them in `generateMetadata` at request time. Without a URL, emit no social image rather than a localhost address. Never invent a domain.
- Open Graph and large-card metadata with the original social image and alt text.
- `SoftwareSourceCode` structured data on `/` with only true fields: name, description, repository, licence, languages. No ratings, prices or user counts.
- Semantic HTML, descriptive link text, correct status codes. Lighthouse SEO 95 or higher on public pages under `public-demo`.

## 18. Security and privacy

**Keep:** server-only secrets; the backend-for-frontend boundary; access checks on every read and server action; `assertArea` in layouts as a second layer behind the proxy; profiles that fail closed; `safeNext`; session limits and full-page sign-out; `private, no-store` on `/app`; the headers Caddy sets; a gated 404 that reveals nothing.

**Add a nonce-based Content Security Policy** in `proxy.ts`, following the Next.js guide:

```
default-src 'self';
script-src 'self' 'nonce-{N}' 'strict-dynamic';
style-src 'self' 'nonce-{N}';
style-src-attr 'unsafe-inline';
img-src 'self' data: blob:;
font-src 'self';
connect-src 'self';
object-src 'none';
base-uri 'self';
form-action 'self';
frame-ancestors 'none';
```

- `style-src-attr` is there for server-rendered style attributes such as bar positions. Development may need extra allowances (evaluation, inline styles, the reload websocket); none may reach production. Add `upgrade-insecure-requests` only when the configured public URL is https, or local http breaks.
- Treat this policy as a starting point. Tighten what you can; loosening anything needs the owner.
- The proxy matcher covers only `/app`, `/demo` and `/login` today. Widen it to all document routes while keeping gating logic path-specific, keeping the `x-tf-path` request header, and sending the policy on rewritten 404s too. **Do not copy a documentation matcher that skips prefetch requests for gated paths:** gating must run on every request to them.
- All documents must be dynamic (10.1). Update T-11.
- Verify GitHub sign-in's redirect against the test double. Real GitHub stays `NOT TESTED` unless the owner provides a test app.
- Test: zero violations on every route and state in three browser engines, and an injected inline script without a nonce is blocked.
- Do not set headers twice: check responses through Caddy.

**Telemetry is hostile input.** Service names, span names, attributes, events and status messages can contain anything. Render them as text only. Never turn them into HTML, automatic links or style strings. Isolate direction (`<bdi>` or `unicode-bidi: isolate`) so override characters cannot reorder nearby labels. Test with a fixture holding script tags, quotes, bidirectional overrides, newlines, very long unbroken strings, non-Latin text and deep nested values, sent through real OTLP ingest as well as the fixture API.

Run the dependency audit, secret scan and image scan that CI runs. A change to this policy, proxy or anything touching sign-in needs independent review and owner approval.

## 19. Testing

### 19.1 Layers

| Layer | Covers |
|---|---|
| Unit (Vitest) | Existing tests; geometry scale and order; service colour vectors; open-span readout; specimen percentiles; stated copy numbers; zoom and duration-bar math; metadata, robots and sitemap by profile; onboarding configuration equality |
| End to end on the real stack | Every existing spec, with logged contract changes; new specs for turn, playhead, connect, same-scale, stage skip links, ruler, Jump, zoom, inspector sheet, "N new traces", measure and cursor behaviour |
| State coverage on the fixture API | Every state in 11.5 and every special case in section 12 |
| Accessibility | Section 15 |
| Security | Headers, policy violations, gating and proxy-skip tests, demo isolation, hostile telemetry, no third-party requests |
| Quality sweeps on every route | No console errors or warnings from app code; no failed requests; no request to another origin; no sideways overflow; no computed or rendered text under 12 px |

### 19.2 Fixture API (build at R1)

A real stack cannot easily produce every state, so build a small **test-only** HTTP server in `apps/web/e2e/fixture-api/` that implements the `api/openapi.yaml` responses, typed against the generated client types, with named scenarios: never ingested, empty window, no match, each error code, slow, partial, truncated, lite, 1,000 and 5,000 spans, withheld percentiles, clock skew, missing parent, many roots, 50 and 51 services, hostile strings, read-only settings, failed retention run, rejected spans and late spans. Tests point `TRACE_API_URL` at it.

Run its tests from a separate Playwright configuration, so the existing one still demands the real stack, and mask the few values the app derives from the current clock.

It never ships: it is outside `src/`, absent from the image, and referenced by no app code. It supplements the real stack and **never replaces real OTLP journeys** as proof that the product works.

### 19.3 Browsers

Add Playwright `firefox` and `webkit` projects for smoke, accessibility, home and trace specs, and update the CI install step (T-18). Playwright WebKit is not Safari. Real Safari, iOS Safari and Android Chrome are `NOT TESTED` until someone runs them on those browsers.

### 19.4 Visual regression

Use `toHaveScreenshot` on public pages and on app states served by the fixture API, with fixed times and data: every route and key state at 375 and 1440, plus 768 for overview, trace and map. Create baselines on the same operating system and browser image that CI uses. Update a baseline only after looking at the difference, and say why in the pull request.

### 19.5 Motion verification

For each catalogue row:

1. **Frames:** for CSS and Web Animations, pause `document.getAnimations()`, set `currentTime` to chosen values and take screenshots. For scroll-driven work, set exact scroll positions. For view transitions, record video.
2. **End state:** assert final positions and text.
3. **Interruption:** reverse, retrigger and spam input mid-flight, resize, switch tabs, navigate away and back. No stuck, doubled or invisible content.
4. **Reduced motion:** with `reducedMotion: 'reduce'`, no transform animation or transition runs on any route during load or scripted use, stages are unpinned, and information matches.
5. **Cost:** a performance trace at 4x CPU for MO-01, 02, 05, 07 and 13.

Open the frames and videos and look at them.

### 19.6 Traceability

Add `UX-*`, `A11Y-*`, `PERF-*` and `SEC-*` rows for this redesign to `docs/requirements/traceability.md`, in its existing columns, linking every defect, catalogue row and acceptance criterion to a test or manual proof.

## 20. Browser verification and iteration loop (mandatory)

Reading code is not visual inspection. Use Playwright with real browser engines, plus an interactive browser if you have one. If you cannot run a browser, stop and say so; do not declare visual work done. If you cannot run Docker, real-stack journeys are `BLOCKED`: you may keep working against the fixture API, but never report those journeys as passed.

Use the **real stack** with the load generator for journeys and the **fixture API** for states. For each page in each milestone:

1. **Capture** first-view and full-page screenshots at every width, for every state.
2. **Inspect each image.** What do you see first, and is it the page's job? Alignment, rhythm, hierarchy, density; headline breaks; clipping, overlap and truncation; small text; colour laws (5.2); empty areas; consistency with sibling pages.
3. **Exercise** with pointer, keyboard and touch emulation: every control, every state change, back and forward, reload, resize.
4. **Motion** as in 19.5.
5. **Health:** console, network, policy violations, layout-shift entries.
6. **Log** every finding in `docs/testing/redesign-review.md`: ID, page, width, state, severity (blocker, major, minor, polish), evidence, fix, re-check evidence.
7. **Fix and capture again.** Repeat until there are no open blockers or majors. Fix minors or record why not.

**At least two full critique passes per page.** The second is done after the first fixes, preferably by a reviewer who did not write the code. Look at pages side by side as well as alone.

**Critique questions:** With the logo covered, is this still recognisably TRACEFLOW? Would this layout fit any other software product unchanged? If so, redesign it. Does each chapter earn its space? Can each app page answer its job within about five seconds? Is anything decorative pretending to be data? Does it hold up in grayscale and when squinting? What would you remove? Is the dullest page (settings, errors, docs) as carefully made as the hero? Do not give yourself numeric scores.

**Task gates (from V2).** A slow service in the overview leads to a trace with the slow span highlighted. A failed span can be read using only the keyboard. A sampled or incomplete trace is visibly marked. Five observations never produce a p99 claim. At phone width an investigation works through list, tree and table. New: from the first two home screens a visitor can say what TRACEFLOW is, who it is for and how to try it. Only real people can prove that last one: ask the owner to try it with a few, or mark it `NOT TESTED`.

## 21. Deployment

- The social image adds a `public/` folder; copy it in the web `Dockerfile` (D-14). Browser tests build their own server, so **also verify from the built image:** every font, icon, favicon, social image and static asset returns 200.
- The web container is read-only with a temporary `/tmp`. Do not depend on run-time image optimisation. Check logs for read-only file-system errors.
- Check all profiles from one image: `local-dev`, `public-demo`, `operator-prod` with test credentials, and unset.
- The health check requests `/`; keep the home page independent of other services.
- Through Caddy, check the policy and other headers appear once and compression works.
- Keep all CI jobs green, including supply-chain and quickstart jobs. Upload screenshots and reports as artifacts without secrets.
- **This redesign deploys nothing public.** Releasing or deploying needs explicit owner approval and follows the runbooks. Write down how to roll back (the previous image).

## 22. Maintainability

- Update in the same pull request as the change: identity, tokens, typography, motion, grid, component inventory, page matrix, accessibility matrix, asset inventory and benchmark in `docs/design/`; the ADRs; the changelog; how to run the new tests and refresh baselines (in `CONTRIBUTING.md` once it exists).
- Tokens are the only source of colour, type, space and timing. The colour script and hex check run in CI.
- No orphan CSS, unused components, unused tokens or leftover old design.
- A new contributor must be able to add a page state or service colour without reading the whole codebase.

## 23. Milestones, deliverables, gates

Work on an integration branch `redesign/solid-time`, with one pull request per milestone slice into it, kept up to date with `main`. Merge to `main` only after R8 so users never see a half-redesigned product. The exception is R1a: those fixes go to `main` on their own.

| Milestone | Deliverables | Re-read first (plus 3.3) | Exit gate |
|---|---|---|---|
| **R0 Baseline and governance** (no visual change) | Baseline run results; `contract-inventory.md`; baseline screenshots; re-measured performance; advisory check; ADR and change record; `CLAUDE.md` update; benchmark | 1 to 5 | **Owner approves the change record**, including a trial of OGL in R2 |
| **R1a Truth fixes** | D-01, D-02, D-03, D-04, D-12, with tests and contract log | 2, 3, 12.2, 12.7, 12.14 | CI green; owner approves the public status wording |
| **R1b Foundations** | Tokens, colour script, fonts, mark, favicons, icons, base and shared components (D-06), motion tokens, fixture API, visual and sweep harness, nonce policy so all later work is built under it, D-14 | 6, 10, 13, 15, 18, 19 | Existing tests green with logged changes; axe clean on components; no policy violations; text and overflow sweeps run |
| **R2 The Turn prototype** | Tested geometry; three treatments; working L1; L2 spike if justified; G-3D evidence | 5, 7, 8, 16 | **Owner picks the treatment and decides on L2** |
| **R3 Trace view** (flagship vertical slice) | 12.9 complete with every state, including the trace part of D-08; J-02 and J-03 on the real stack; large-trace measurements | 7, 11.5, 12.9, 13 to 16 | No blockers or majors (the old shell may still surround the page until R4); **owner reviews screenshots and video** |
| **R4 App core** | App shell, Jump, overview, trace list, services, service detail; D-07, rest of D-08, D-11, D-13 | 11, 12.6, 12.8, 12.10, 12.11, 13, 14 | Their task gates and sweeps pass |
| **R5 App complete** | Map (D-10), analytics, onboarding, settings, sign-in, system views | 11.5, 12.3, 12.7, 12.12 to 12.15 | J-01, J-04, J-06 pass |
| **R6 Demo and docs** | 12.2, 12.4, 12.5 | 11.3, 11.4, 12.2, 12.4, 12.5 | J-05 and docs tests pass |
| **R7 Public home and brand** | All chapters (D-09), shared drawings, social image, metadata (rest of D-05), D-15 if the owner supplied a channel. Built late so specimens use real finished parts | 5 to 8, 11.1, 12.1, 16, 17 | T-02 to T-10; budgets for `/`; **owner reviews** |
| **R8 Hardening and handover** | Cross-browser and responsive sweeps, motion, performance, accessibility, security, container checks, removal of old code, documents, final report | 14 to 22, 24 to 26 | Every acceptance criterion has a status and evidence; **owner final sign-off** |

At each gate, report in this form: what changed, screenshots and recordings, tests run with results, contract changes, budget table, open findings, `NOT TESTED` and `BLOCKED` items, and the decisions you need. Do not start the next milestone while an exit gate is `FAIL`, unless the owner accepts a written exception.

## 24. Acceptance criteria

| ID | Criterion | Proof |
|---|---|---|
| AC-01 | All 19 routes and 3 system views use the new system; no old component or token remains | Screenshot set; search for old token names and unused files |
| AC-02 | Every behaviour in 3.1 works | Contract checklist with a test or manual proof per line |
| AC-03 | All tests pass; none skipped or focused; every changed assertion is in `contract-changes.md` and approved; none silently removed | CI run; diff of test files |
| AC-04 | D-01 to D-15 are fixed (D-15 may be `BLOCKED` on the owner's contact) | Evidence per ID |
| AC-05 | No axe violations on any route or tested state at 375 and 1440 | Report |
| AC-06 | J-01 to J-06 complete; the keyboard passes keep focus visible and unobscured | Specs and recordings |
| AC-07 | No sideways page overflow on any route at any width in section 14 | Automated `scrollWidth` check |
| AC-08 | No text rendered under 12 px, including SVG | Automated check |
| AC-09 | Colour script: no contrast failures, and no service colour closer than 11.5 to `fault` by the method in 6.1 | CI output |
| AC-10 | Reduced motion meets 19.5 item 4 | Spec and screenshots |
| AC-11 | Geometry scale, order and determinism tests pass for all five scenarios | Unit output |
| AC-12 | The colour assignment vectors pass | Unit output |
| AC-13 | The Skip and `.bar` contracts (T-03, T-04) pass | Spec output |
| AC-14 | Every budget in section 16 is met or has an owner-approved exception | Budget table with conditions |
| AC-15 | CLS 0.02 or less on every route, including font load and refresh | Measurements |
| AC-16 | No policy violations in three engines; injected script blocked | Spec output |
| AC-17 | No request to another origin from any page (OAuth redirect to the test double excepted) | Network assertion |
| AC-18 | No console errors or warnings from app code | Sweep output |
| AC-19 | Metadata, indexing, robots and sitemap are correct for every profile on one build; public pages under `public-demo` score 95 or higher in Lighthouse SEO | Specs and reports |
| AC-20 | Profile gating, proxy-skip protection and the identical gated 404 (nonces removed) hold | `profiles.spec` |
| AC-21 | `/app` responses are exactly `private, no-store`; no private data is cached | Spec output |
| AC-22 | Hostile telemetry shows as inert text without breaking layout | Spec and screenshots |
| AC-23 | Large lists, traces and maps are measured and meet section 16 or carry an approved exception | Measurements |
| AC-24 | Without JavaScript the content and forms in 11.5 remain usable | Spec and screenshots |
| AC-25 | The browser matrix in 19.3 passes; untested browsers are listed | Reports |
| AC-26 | The built image passes section 21 | Command output |
| AC-27 | Every public status claim traces to evidence; no stale document remains | Claim table |
| AC-28 | The screenshot matrix is reviewed twice; no open blocker or major | Review log |
| AC-29 | No new runtime dependency except an approved OGL; licences recorded; supply-chain gate no worse | Lockfile diff, CI |
| AC-30 | The owner approved the change record, the Turn treatment, the trace view, the home page and the final result | Written approvals |
| AC-31 | Every shipped catalogue row has evidence for each check in 19.5 that applies to it, and no animation ships without a row | `motion-spec.md` table linking frames, video and specs |
| AC-32 | Visual-regression baselines cover 19.4 and pass in CI; every baseline change has a stated reason | CI run and pull request notes |
| AC-33 | The forced-colours, grayscale and colour-vision checks in section 15 pass; the screen-reader pass is recorded or marked `NOT TESTED` | Screenshots and notes |

"Beautiful" is not a self-certified criterion. Visual quality is accepted by the owner at the gates, informed by your critique log.

## 25. Final report

Deliver: a summary; milestone results; the acceptance table with status and evidence; changed test assertions; defects fixed; performance before and after with conditions; before and after screenshots and recordings; dependency changes; **everything `NOT TESTED` or `BLOCKED` and what it needs** (expect real GitHub sign-in, real phones, real Safari, screen readers, user sessions, field vitals and public deployment unless someone did them); remaining risks; how to run and review. Do not write "perfect", "bug-free", "fully accessible", "secure" or "award-winning". State what was verified.

## 26. Self-audit before you declare done

1. Re-read this file from the top. For every "must", point to evidence or list it as open.
2. Compare the build with the R0 contract inventory: no lost feature, state, test ID, URL parameter or key.
3. Search for TODO, FIXME, placeholder text, invented numbers, dead code, old tokens, raw colours and symbol-glyph icons.
4. Try to break it: resize during animations; spam toggles and tabs; back and forward during transitions; hide the tab during polling; expire the session mid-action; drop the network during refresh; force WebGL context loss; zoom to 200%; use very long and non-Latin names; load zero spans, one span and 5,000.
5. Check the first view of every route at 360 and 1440 one last time.
6. Remove one thing that does not earn its place.

## Appendix A. Commands (confirm against CI and the README at R0)

```bash
git rev-parse HEAD
pnpm install --frozen-lockfile
pnpm -C apps/web gen:api && git diff --exit-code apps/web/src/lib/api/generated
pnpm -C apps/web lint
pnpm -C apps/web typecheck
pnpm -C apps/web test        # CI also provides a test auth database; see the "web" job
pnpm -C apps/web build

# Real stack and browser tests, mirroring the CI compose job
scripts/readme-quickstart.sh
docker compose -f compose.yaml -f compose.ci.yaml up -d --wait trace-api
set -a; . ./.env; set +a
docker compose --profile tools build load && docker compose run --rm load
pnpm -C apps/web exec playwright install --with-deps chromium   # add firefox webkit with 19.3
TRACE_API_URL=http://127.0.0.1:18080 pnpm -C apps/web test:e2e

# Test ID inventory
cd apps/web && grep -rhoE '(data-testid|testId|rowTestId|copyId)=("[^"]+"|\{`[^`]+`\})' src | sort -u
```

## Appendix B. Sources checked on 2026-11-25

- React 19.3: https://react.dev/blog/2026/09/09/react-19-3
- Next.js view transitions: https://nextjs.org/docs/app/guides/view-transitions
- Next.js Content Security Policy: https://nextjs.org/docs/app/guides/content-security-policy
- Same-document view transitions Baseline: https://web.dev/blog/same-document-view-transitions-are-now-baseline-newly-available
- Web platform, October 2026: https://web.dev/blog/web-platform-10-2026
- WebGPU implementation status: https://github.com/gpuweb/gpuweb/wiki/Implementation-Status
- GSAP licence: https://gsap.com/community/standard-license/
- Package versions and licences: npm registry (versions rechecked 2026-11-29)

Security releases, checked 2026-11-29:

- Better Auth, November 2026: https://vercel.com/kb/bulletin/better-auth-november-2026-security-release
- Next.js, November 2026 (third-party summary): https://centralcsp.com/en/blog/nextjs-vulnerabilities-2026
- React Server Components, October 2026 (third-party summary): https://threatdefence.com/article/react-server-components-rce-ghsa-xqc2-xf4c-x3h3-patching-hunting
- Better Auth 1.7.29: https://github.com/better-auth/better-auth/releases/tag/v1.7.29

**Start with R0 now.** Read first, change nothing visual, and stop at the first owner gate.
