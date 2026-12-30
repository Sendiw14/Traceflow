# Changelog

All notable changes to TRACEFLOW. Format: [Keep a Changelog](https://keepachangelog.com/en/1.1.0/); versions follow [SemVer](https://semver.org/).
A release is cut by moving `Unreleased` to a `## [x.y.z] - YYYY-MM-DD` section and pushing tag `vx.y.z` (see `docs/runbooks/release.md`).

## [Unreleased]

## [0.1.0] - 2026-12-30

First release, for evaluation on your own machine. It is a preview, not a production release: readiness is (C) integrated functionality. See `docs/testing/release-evidence.md` for what is and is not verified.

### Known limits
- Not deployed anywhere yet. The production setup is validated as configuration only.
- GitHub sign-in is tested against a simulated GitHub, not the real one.
- No independent security review, no screen-reader pass and no WCAG conformance claim.
- Public pages miss their largest-paint limit on a simulated slow phone (about 2.9 s; `/demo` 3.0 s).
- Speed is measured on a developer machine, not on the 4 vCPU / 8 GB reference host.
- The published images are built for `linux/amd64` only. The quick start builds from source and does not need them.
- There is no private channel for vulnerability reports yet.

### Added
- OTLP/HTTP binary Protobuf trace ingest (`POST /v1/traces`, gzip) with spec-conformant 200 / partial success / 400 / 413 / 415 / 429 / 503 responses; success only after the database commit.
- Storage in PostgreSQL 18 with idempotent replay, first-write-wins conflict handling, per-trace serialized summaries, size limits, Go-side redaction and hourly retention.
- Query API 1.0.0 (`api/openapi.yaml`): overview, traces with cursor pagination, trace and span detail, services, evidence-only dependency graph, latency series and histogram, ingestion status, settings.
- Solid Time redesign of every page (ADR-0007): new type, colour, icons and layout; app rail with a drawer on phones, Jump (Ctrl or Cmd K), time-window zoom in the trace view, phone layouts for tables, filters and the span inspector.
- Rebuilt public home page, brand files, social image, and per-profile metadata, `robots.txt` and `sitemap.xml` (`TRACEFLOW_PUBLIC_URL`).
- Web app: editorial site, docs, synthetic `/demo`, and the `/app` diagnostics workspace (overview, traces, waterfall/tree/inspector, services, map with edge table, analytics, onboarding, settings).
- Operator sign-in with GitHub (numeric-ID allowlist, `__Host-` session cookies, 12 h idle / 7 d absolute), enforced on pages, server actions and every data read.
- Deployment profiles `local-dev`, `operator-prod`, `public-demo` with server-side gating; `compose.production.yaml` with Caddy TLS.
- Least-privilege database roles and a one-shot `migrate` job; separate auth database.
- Encrypted backup and restore scripts (`age`), runbooks, failure drills.
- Demo system (gateway → orders → inventory) with five deterministic scenarios and a traffic generator.
- CI: Go (race, PostgreSQL integration, contract + oracle tests, codegen drift), web (lint, typecheck, unit, build), secrets scan, Trivy image/lockfile gate with SBOM, Compose smoke running the README quickstart and Playwright journeys.

### Security
- Go 1.27.5 and `golang.org/x/net` 0.64.0 fix CVE-2026-97044, CVE-2026-97048, CVE-2026-97049, CVE-2026-97050 and CVE-2026-97053 in the trace-api and demo images.
- better-auth's origin/CSRF checks are forced on (they are skipped by default when `NODE_ENV=test`).
- Content Security Policy with a per-response nonce on every page.
- Known third-party findings: `postgres:18.7` (gosu) and Collector 0.165.0 — see `docs/security/security-testing.md`.
