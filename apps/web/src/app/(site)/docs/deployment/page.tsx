import { pageMetadata } from "@/lib/metadata";
import Link from "next/link";
import { CodeBlock } from "@/components/site/CodeBlock";
import { Callout, DocArticle, H2 } from "@/components/site/Doc";
import { GITHUB } from "@/components/site/SiteChrome";

export const generateMetadata = () => pageMetadata("/docs/deployment", "Deployment", "Configure, start, update and stop a self-hosted TRACEFLOW stack.");

const TOC = [{ id: "local", title: "Local stack" }, { id: "config", title: "Configuration" }, { id: "lifecycle", title: "Start, stop, update" }, { id: "data", title: "Data" }, { id: "operator", title: "Single-server operator deployment" }];

export default function Deployment() {
  return (
    <DocArticle path="/docs/deployment" title="Deployment" lead="The tested way to run TRACEFLOW is the local Docker Compose stack. A single-server operator configuration exists. It has been validated, but not deployed anywhere." toc={TOC}>
      <H2 id="local">Local stack</H2>
      <p><code>compose.yaml</code> defines <code>postgres</code> (PostgreSQL 18.7), <code>trace-api</code>, <code>web</code>, <code>collector</code> (OpenTelemetry Collector contrib 0.165.0), the demo services <code>gateway</code>, <code>orders</code> and <code>inventory</code>, a <code>traffic</code> generator, and a one-shot <code>load</code> service. Setup steps are in <Link href="/docs/getting-started">Getting started</Link>.</p>
      <ul>
        <li>Only <code>web</code> is published, on <code>127.0.0.1:3000</code>. The networks <code>app</code>, <code>ingest</code>, <code>data</code> and <code>demo</code> are internal.</li>
        <li>PostgreSQL is only on the <code>data</code> network. The web service joins neither <code>data</code> nor <code>ingest</code>.</li>
        <li>The web, trace-api, Collector and demo containers run with a read-only root filesystem and <code>no-new-privileges</code>.</li>
      </ul>
      <H2 id="config">Configuration</H2>
      <p><code>make env</code> creates <code>.env</code> from <code>.env.example</code>, filling every empty secret with random hex (<code>openssl rand -hex 32</code>). It never overwrites an existing file; move <code>.env</code> aside to regenerate the local secrets. The variables are:</p>
      <div className="table-wrap" role="region" aria-label="Environment variables" tabIndex={0}><table>
        <caption className="sr-only">Environment variables</caption>
        <thead><tr><th scope="col">Variable</th><th scope="col">Meaning</th></tr></thead>
        <tbody>
          <tr><th scope="row"><code>TRACEFLOW_PROFILE</code></th><td>Deployment profile; <code>local-dev</code> in the template. Required.</td></tr>
          <tr><th scope="row"><code>POSTGRES_USER</code>, <code>POSTGRES_PASSWORD</code>, <code>POSTGRES_DB</code></th><td>PostgreSQL superuser, used only by the one-shot <code>migrate</code> job.</td></tr>
          <tr><th scope="row"><code>TRACEFLOW_APP_DB_PASSWORD</code>, <code>TRACEFLOW_RO_DB_PASSWORD</code>, <code>TRACEFLOW_AUTH_DB_PASSWORD</code></th><td>Passwords for the runtime database roles that <code>migrate</code> creates: <code>traceflow_app</code> (trace-api, no DDL), <code>traceflow_ro</code> (read-only, for the public demo) and <code>traceflow_auth</code> (web sign-in sessions, in a separate database).</td></tr>
          <tr><th scope="row"><code>TRACEFLOW_SERVICE_TOKEN</code></th><td>Shared secret between the web service and trace-api; at least 64 characters.</td></tr>
        </tbody>
      </table></div>
      <p><code>TRACEFLOW_DATABASE_URL</code> is no longer in <code>.env</code>: Compose builds trace-api&apos;s connection string from the <code>traceflow_app</code> password, and the web service never holds trace-database credentials. The web service also receives <code>TRACE_API_URL</code> (<code>http://trace-api:8080</code> in Compose). Never commit <code>.env</code>.</p>
      <p>The <code>operator-prod</code> sign-in reads these additional variables, which the local template leaves unset: <code>TRACEFLOW_PUBLIC_URL</code> (the https origin), <code>TRACEFLOW_AUTH_SECRET</code> (at least 32 characters), <code>TRACEFLOW_AUTH_DATABASE_URL</code>, <code>GITHUB_CLIENT_ID</code>, <code>GITHUB_CLIENT_SECRET</code> and <code>TRACEFLOW_OPERATOR_GITHUB_IDS</code> (comma-separated numeric GitHub user IDs). With any of them missing or invalid, <code>operator-prod</code> serves no sign-in and <code>/app</code> stays closed. The deployment runbook (below) explains how to set them.</p>
      <H2 id="lifecycle">Start, stop, update</H2>
      <CodeBlock label="Make targets" code={"make up      # docker compose up -d --build --wait\nmake ps      # service status\nmake logs    # recent logs\nmake down    # stop the stack"} copyId="docs.dep.copy-make" />
      <p>To pick up code changes, run <code>make up</code> again; it rebuilds the images.</p>
      <H2 id="data">Data</H2>
      <p>PostgreSQL data lives in the <code>pgdata</code> Docker volume and survives <code>make down</code>. The local profile has no backups; the operator configuration below has backup and restore scripts. Retention is described in <Link href="/docs/architecture#retention">Architecture</Link>.</p>
      <H2 id="operator">Single-server operator deployment</H2>
      <p>The repository contains a configuration for one operator on one server:</p>
      <ul>
        <li><code>compose.production.yaml</code> runs the <code>operator-prod</code> profile behind Caddy (<code>infra/caddy/Caddyfile</code>). Caddy terminates TLS with automatic certificates and is the only service that publishes ports (80 and 443). <code>/demo</code> is not served in this profile and remote OTLP ingestion stays off.</li>
        <li><code>scripts/backup.sh</code> and <code>scripts/restore.sh</code> take logical backups of both databases, encrypted with <code>age</code> to a public key, and restore them onto a clean server.</li>
        <li>Updates change the pinned image references and rerun <code>migrate</code>; migrations are forward-only, so a rollback is the previous images plus a restore if a migration ran.</li>
      </ul>
      <p>The step-by-step procedures are the runbooks in the repository: <a href={`${GITHUB}/blob/main/docs/runbooks/deployment.md`}>deployment</a>, <a href={`${GITHUB}/blob/main/docs/runbooks/backup-restore.md`}>backup and restore</a> and <a href={`${GITHUB}/blob/main/docs/runbooks/release.md`}>release</a>.</p>
      <Callout kind="warn" title="Validated, not deployed">
        The configuration passes Compose and Caddy validation, and a restore drill succeeded on a small synthetic dataset without encryption. It has not been deployed to any host. Sign-in has not been run against a real GitHub OAuth app, encrypted backups and production-size restore times are not tested, and no independent security review has been done. Do not expose <code>/app</code> before sign-in works end to end with your own GitHub OAuth app, and never expose the local profile, which has no sign-in. No <code>public-demo</code> deployment exists either.
      </Callout>
    </DocArticle>
  );
}
