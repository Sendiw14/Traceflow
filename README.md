<div align="center">

# TRACEFLOW

**Every request has a story. See the whole picture.**

Self-hostable, open-source distributed tracing for OpenTelemetry.
Find slow and failing requests, follow them across services, and see which services call which, from recorded evidence only.

[![CI](https://github.com/Sendiw14/Traceflow/actions/workflows/ci.yml/badge.svg)](https://github.com/Sendiw14/Traceflow/actions/workflows/ci.yml)
![Go](https://img.shields.io/badge/Go-1.27-00ADD8)
![Next.js](https://img.shields.io/badge/Next.js-16-000000)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-18-4169E1)
[![License: Apache-2.0](https://img.shields.io/badge/license-Apache--2.0-blue.svg)](LICENSE)

[Quick start](#quick-start) · [Features](#features) · [Send your traces](#send-your-own-traces) · [How it works](#how-it-works) · [Quality](#quality) · [Docs](#documentation)

<img src="docs/assets/readme/home.jpg" alt="TRACEFLOW landing page: the headline beside a waterfall of nine spans from the gateway, orders and inventory services" width="900">

**V1 is in development.** It runs on your machine today and is not deployed anywhere.

</div>

---

## Why TRACEFLOW

When one request touches several services, the cause of a slow checkout or a 502 is often a few hops away from the service that returned it. The same questions come up every time: _Where did the time go? Which service failed first? What called it? What is missing from this picture?_

TRACEFLOW answers them from the spans your services emit:

- **Real OpenTelemetry in.** OTLP/HTTP binary Protobuf through a pinned OpenTelemetry Collector. A request is acknowledged only after it is committed to PostgreSQL.
- **Honest about gaps.** A span whose parent never arrived is labelled "parent span not received". Estimated durations, clock skew and truncated traces are flagged. Every aggregate says which spans it covers and how many samples back it.
- **Evidence-only service map.** An edge exists only where a recorded parent span in one service has a child span in another. A missing edge is never presented as proof of no dependency.
- **Private by default.** The query API and ingest listener are never published, and sensitive attributes are redacted before storage.
- **Small.** One Go service, one PostgreSQL database and one Next.js app, run with Docker Compose.

## Quick start

```bash
git clone https://github.com/Sendiw14/Traceflow.git && cd Traceflow
```

<!-- quickstart:start — CI runs the bash blocks between these markers verbatim -->
```bash
make env   # writes .env with fresh random local secrets (never overwrites an existing .env)
make up    # builds and starts PostgreSQL, trace-api, web, the Collector and three demo services
```

Generate one trace per demo scenario and print their IDs:

```bash
docker compose run --rm load
```
<!-- quickstart:end -->

Requires **Docker with the Compose plugin**, **make**, **openssl** and **Git**. The first build takes a few minutes. Stop with `make down`; data stays in the `pgdata` Docker volume.

The last command prints one line per scenario: name, trace ID, HTTP status. The `error` scenario returns 502 on purpose.

```text
slow 4873bbc6… 200
```

A `traffic` service repeats the scenarios every 15 seconds, so the app always has fresh data.

### Find the slow span

1. Open **http://127.0.0.1:3000/app/traces**. The web app is published on `127.0.0.1` only.
2. Set *Min duration* to `800ms`, or paste the `slow` trace ID into `/app/traces/<trace ID>`.
3. In the waterfall, the widest bar is **`SELECT stock`** in **inventory** (about 820 ms): the database call that makes the request slow.
4. For the `error` trace, use *Next error span*. The `missing-parent` trace shows a span under "Parent span not received" instead of inventing a parent.

## Features

<table>
<tr>
<td width="50%">

**Trace view**
Waterfall, tree and table views of every trace. Zoom into a time window, jump to the next error span, and open a span to read its attributes and events. Traces of up to 5,000 spans stay usable.

</td>
<td width="50%">

<img src="docs/assets/readme/trace.jpg" alt="Trace view of a failed checkout request: a waterfall of six spans across gateway, orders and inventory, five of them with errors">

</td>
</tr>
<tr>
<td>

<img src="docs/assets/readme/overview.jpg" alt="Overview page with request count, error rate, latency percentiles and a latency chart">

</td>
<td>

**Overview and analytics**
Latency percentiles, error rate and throughput per service, with links to an example trace. A percentile is withheld when a time bucket has too few samples. Every chart has a table view.

</td>
</tr>
<tr>
<td>

**Service map**
Built only from observed parent and child spans across services. Line width shows trace count, red dashes show errors, and an edge table lists the evidence with sample traces.

</td>
<td>

<img src="docs/assets/readme/map.jpg" alt="Service map with gateway calling orders and orders calling inventory, each with request count and error rate">

</td>
</tr>
</table>

Everything works from the keyboard, and the map and charts have table alternatives. Pages are tested with axe and do not scroll sideways from 320 px to 1920 px. All screenshots show the synthetic demo data that ships with the repository.

## Send your own traces

The Collector listens on the Compose `ingest` network only (remote ingest is off by default). To export from a container of your own:

```bash
docker network connect traceflow_ingest <your-container>
# then point its OTLP/HTTP trace exporter at http://collector:4318/v1/traces
```

A complete instrumented example is in [`examples/demo-system`](examples/demo-system/main.go); the in-app page `/docs/instrumentation` explains delivery and sampling caveats.

## How it works

```mermaid
flowchart LR
  A["Your services<br/>(OpenTelemetry SDKs)"] -- "OTLP/HTTP protobuf" --> C["OpenTelemetry Collector<br/>redaction · bounded queue"]
  C --> T["trace-api (Go)<br/>ingest :4318 · query :8080<br/>(private)"]
  T --> P[("PostgreSQL 18")]
  W["Next.js web app<br/>site · docs · /app · BFF"] -- "service token" --> T
  B(["Browser"]) --> W
```

The browser only ever talks to the Next.js app, which calls the query API on the server. The Go models and the TypeScript client are both generated from [`api/openapi.yaml`](api/openapi.yaml).

| Path | What it is |
| --- | --- |
| `services/trace-api` | Go: OTLP/HTTP receiver (`:4318`, private) and query API (`:8080`, private) |
| `apps/web` | Next.js: public site, docs, `/app` diagnostics, server-side backend-for-frontend |
| `api/openapi.yaml` | Query API contract (1.0.0) |
| `infra/otel` · `infra/caddy` | Pinned Collector config (redaction, bounded queue); Caddy TLS edge for production |
| `examples/demo-system` | Three instrumented demo services with deterministic scenarios |
| `compose.yaml` · `compose.production.yaml` | Local stack; single-server operator deployment |
| `docs/` | Requirements, architecture and decision records, design, security, testing, runbooks |

## Privacy and security

- **Local:** traces stay in your own PostgreSQL. The `local-dev` profile has no sign-in, so keep the web app on `127.0.0.1` (the default) and do not expose port 4318.
- **Hosted:** the dashboard needs GitHub sign-in for listed accounts. The public demo profile serves synthetic, read-only data.
- Every page has a Content Security Policy and loads nothing from another origin. Private pages are never cached.
- There has been no independent security review, and no compliance certification is claimed.

Details: [threat model](docs/security/threat-model.md) · [testing evidence](docs/security/security-testing.md).

## Quality

| Check | Result |
| --- | --- |
| Go tests with the race detector, on a real PostgreSQL | 49 passing on 2026-12-30 |
| Web unit tests, sign-in database included | 200 passing on 2026-12-30 |
| End-to-end on the local stack (Playwright: Chromium, Firefox, WebKit) | 247 passing, 2 skipped on 2026-12-30 |
| axe, 74 scans of routes and states | 0 violations; **no screen-reader pass and no WCAG conformance claim** |
| Ingest and query speed | Targets met on a developer machine; **not yet measured on the 4 vCPU / 8 GB reference host** |
| Page speed on a simulated slow phone | **Over the paint-time target**: about 2.9 s, target 2.2 s ([details](docs/testing/redesign-r8-hardening.md)) |
| GitHub sign-in | Tested against a simulated GitHub; **real GitHub not yet verified** |
| Hosted deployment (Caddy TLS) | Configuration validated; **not deployed anywhere** |

The full evidence table is [`docs/testing/release-evidence.md`](docs/testing/release-evidence.md).

## Documentation

- **In the app:** http://127.0.0.1:3000/docs (getting started, instrumentation, architecture, deployment, security)
- [Architecture](docs/architecture) and [decision records](docs/adr) · [API (OpenAPI)](api/openapi.yaml)
- [Deployment](docs/runbooks/deployment.md) · [Backup and restore](docs/runbooks/backup-restore.md) · [Release](docs/runbooks/release.md)
- [Specification](docs/specs/TRACEFLOW_FINAL_MASTER_PROMPT_V2.md) · [Task board](docs/workflow/task-board.md)

## Development

```bash
cd services/trace-api && go test -race ./...   # set TRACEFLOW_TEST_DATABASE_URL to a disposable PostgreSQL for the integration tests
pnpm install && pnpm -C apps/web test          # unit tests; see apps/web/e2e/README.md for the browser tests
```

After changing the API contract, run `go generate ./internal/api` (in `services/trace-api`) and `pnpm -C apps/web gen:api`. CI fails if the generated files drift.

## License

[Apache-2.0](LICENSE)
