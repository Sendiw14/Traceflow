#!/bin/sh
# State coverage server pair (redesign spec §19.2): the test-only fixture API on 18181 and the web app (local-dev)
# on 3200 pointed at it. The token is a fixed test value used only between these two local processes.
set -e
TOKEN=fixture-only-token-0000000000000000000000000000000000000000000000000000000000000000
[ -d .next/standalone ] || pnpm build
cp -R .next/static .next/standalone/apps/web/.next/static 2>/dev/null || true
[ -d public ] && cp -R public .next/standalone/apps/web/public
trap 'kill 0' EXIT TERM INT
FIXTURE_TOKEN=$TOKEN FIXTURE_PORT=18181 node e2e/fixture-api/server.ts &
TRACE_API_URL=http://127.0.0.1:18181 TRACEFLOW_SERVICE_TOKEN=$TOKEN TRACEFLOW_PROFILE=local-dev HOSTNAME=127.0.0.1 PORT=3200 node .next/standalone/apps/web/server.js
