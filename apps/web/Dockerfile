# Build context MUST be the repository root (workspace lockfile + api/openapi.yaml):
#   docker build -f apps/web/Dockerfile .
# Base image pinned by digest (index digest of node:26-alpine resolved from Docker Hub 2026-12-30; bump deliberately).
# The runtime stage drops the base image's bundled npm (never run there; it carried the scanner findings).
FROM node:26-alpine@sha256:5f34ae846dc28d3666d2929d94301a3cf79ca946c36f467525ee869dfb171e33 AS base
ENV PNPM_HOME=/pnpm PATH=/pnpm:$PATH NEXT_TELEMETRY_DISABLED=1
RUN npm install -g pnpm@9.15.9

FROM base AS deps
WORKDIR /repo
COPY package.json pnpm-workspace.yaml pnpm-lock.yaml ./
COPY apps/web/package.json apps/web/
RUN pnpm install --frozen-lockfile --filter @traceflow/web...

FROM base AS build
WORKDIR /repo
COPY --from=deps /repo/node_modules ./node_modules
COPY --from=deps /repo/apps/web/node_modules ./apps/web/node_modules
COPY package.json pnpm-workspace.yaml ./
COPY api ./api
COPY apps/web ./apps/web
WORKDIR /repo/apps/web
RUN pnpm gen:api && pnpm build

FROM node:26-alpine@sha256:5f34ae846dc28d3666d2929d94301a3cf79ca946c36f467525ee869dfb171e33 AS runtime
ENV NODE_ENV=production NEXT_TELEMETRY_DISABLED=1 HOSTNAME=0.0.0.0 PORT=3000
WORKDIR /app
# busybox: CVE-2026-124747 is fixed in 1.38.0-r12, newer than this base image; drop this line at the next digest bump.
RUN apk upgrade --no-cache busybox busybox-binsh ssl_client \
 && addgroup -S -g 10001 app && adduser -S -u 10001 -G app app \
 && rm -rf /usr/local/lib/node_modules/npm /usr/local/bin/npm /usr/local/bin/npx
COPY --from=build --chown=app:app /repo/apps/web/.next/standalone ./
COPY --from=build --chown=app:app /repo/apps/web/.next/static ./apps/web/.next/static
COPY --from=build --chown=app:app /repo/apps/web/public ./apps/web/public
USER 10001:10001
EXPOSE 3000
CMD ["node", "apps/web/server.js"]
