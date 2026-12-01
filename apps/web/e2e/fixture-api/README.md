# Fixture API (test only)

A stand-in for trace-api used to reach states the real stack cannot easily produce (redesign spec §19.2). It is outside `src/`, not in the web image, and referenced by no app code. It **supplements** the real-stack suite (`pnpm test:e2e`); it never replaces real OTLP journeys as proof that the product works.

- `world.ts`: data from the five captured demo traces; aggregates computed with trace-api's rules (SERVER spans only, nearest-rank percentiles with floors 1/20/100, edges only from direct cross-service parent/child pairs). Responses are typed against the generated client types (`satisfies`).
- `scenarios.ts`: named scenarios — `baseline`, `never-ingested`, `empty-window`, `few-samples`, `partial`, `truncated`, `lite`, `spans-1000`, `spans-5000`, `spans-5001`, `clock-skew`, `many-roots`, `services-50`, `services-51`, `hostile`, `read-only`, `retention-failed`, `rejected`, `late-spans`, and `error-<code>` for every Problem code.
- `server.ts`: the 11 operations, bearer auth, filters, cursor paging, Problem bodies (503 with `Retry-After`). Control: `POST /__scenario {"name": "..."}` (returns `focus`, the trace ID a scenario adds); `GET /__scenario` lists them.

Run: `pnpm -C apps/web test:states` (starts the fixture API on 18181 and the web app on 3200 via `e2e/fixture-serve.sh`). Times are relative to the server's clock, so screenshot tests must mask times. Runs on Node's built-in TypeScript type stripping (Node 24+), no extra dependency.
