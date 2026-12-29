import Link from "next/link";
import { AutoRefresh } from "@/components/AutoRefresh";
import { CopyButton } from "@/components/CopyButton";
import { SamplingCaveat } from "@/components/Scope";
import { Notice, PageHeader, Panel, ProblemState } from "@/components/ui";
import { formatCount, formatDateTime } from "@/lib/format";
import { connectionState, failedRequests, rejectAdvice } from "@/lib/onboarding";
import { recentWindow } from "@/lib/time/window";
import { getIngestionStatus } from "@/lib/server/data";
import { COLLECTOR_YAML } from "@/content/collector-config";
import { ConnectMark } from "@/features/onboarding-mark";

export const metadata = { title: "Onboarding", description: "Connect an OpenTelemetry Collector and check that spans arrive." };

export default async function OnboardingPage() {
  const { from, to } = recentWindow(900);
  const r = await getIngestionStatus(from, to);
  const conn = r.ok ? connectionState(r.data) : null;
  return (
    <div data-testid="onboarding">
      <PageHeader title="Onboarding" />
      <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_360px]">
      <aside className="lg:sticky lg:top-20 lg:order-2 lg:self-start">
      <Panel title="Connection status" id="conn" testId="onboarding.status">
        {!r.ok ? <ProblemState problem={r.error} compact /> : (
          <div aria-live="polite" data-state={conn!.kind === "connected" ? "partial" : "empty-nodata"}>
            <div className="mb-3"><ConnectMark connected={conn!.kind === "connected"} /></div>
            {conn!.kind === "waiting" && <p className="m-0" data-testid="onboarding.status.waiting"><strong>No data yet — listening.</strong> TRACEFLOW has never received a span. Complete the steps below.</p>}
            {conn!.kind === "quiet" && <p className="m-0" data-testid="onboarding.status.quiet"><strong>Connected earlier, quiet now.</strong> First span was received {formatDateTime(conn!.firstAt)}; none were accepted in the last 15 minutes.</p>}
            {conn!.kind === "connected" && (
              <p className="m-0" data-testid="onboarding.status.connected"><strong>Connected.</strong> Received {formatCount(conn!.accepted)} spans in the last 15 minutes{conn!.at ? `, latest request ${formatDateTime(conn!.at)}` : ""}.
                {r.data.latest_trace_id && <> <Link href={`/app/traces/${r.data.latest_trace_id}`}>Open the latest trace</Link>.</>}</p>
            )}
            {failedRequests(r.data.requests).length > 0 && (
              <Notice kind="warn">Some ingest requests failed: {failedRequests(r.data.requests).map(([k, v]) => `HTTP ${k} × ${formatCount(v)}`).join(", ")}.</Notice>
            )}
            {Object.entries(r.data.reject_reasons).filter(([, v]) => v > 0).map(([k, v]) => (
              <Notice key={k} kind="warn" testId={`onboarding.reject.${k}`}>{formatCount(v)} spans rejected ({k}). {rejectAdvice(k)}</Notice>
            ))}
            <p className="mt-2 text-sm text-ink-3">If spans are dropped before reaching TRACEFLOW (Collector queue full, SDK sampling), they never appear here; these counts only cover what TRACEFLOW received.</p>
            <AutoRefresh seconds={3} active={conn!.kind === "waiting"} />
          </div>
        )}
      </Panel>
      </aside>
      <div className="min-w-0 space-y-4 lg:order-1">

      <Panel title="Quickstart" id="quick" testId="onboarding.quickstart">
        <ol className="m-0 list-decimal space-y-3 pl-6 marker:font-bold marker:text-ink">
          <li>Start TRACEFLOW: <code className="mono">make env &amp;&amp; make up</code> in the repository root.</li>
          <li>Point your application&apos;s OpenTelemetry SDK at an OpenTelemetry Collector (OTLP/HTTP, port 4318) using the configuration below.</li>
          <li>Send a request through your application. A trace should appear here within a few seconds.</li>
          <li>Open <Link href="/app/traces">Traces</Link> and select the newest trace.</li>
        </ol>
      </Panel>

      <Panel title="Collector configuration" id="cfg" testId="onboarding.collector-config">
        <p className="mt-0 text-sm text-ink-2">This is the exact Collector configuration the local stack runs (<code className="mono">infra/otel/collector.yaml</code>). If your Collector runs outside the TRACEFLOW Compose network, change the host in <code className="mono">traces_endpoint</code> (<code className="mono">http://trace-api:4318/v1/traces</code>) to an address where trace-api&apos;s port 4318 is reachable from that Collector. It sends binary Protobuf over OTLP/HTTP and removes common secret-bearing attributes before storage.</p>
        <pre tabIndex={0} className="max-h-96 overflow-auto rounded-control bg-bench p-3 text-[13px]" aria-label="Collector configuration YAML"><code className="mono">{COLLECTOR_YAML}</code></pre>
        <p className="mt-2"><CopyButton value={COLLECTOR_YAML} label="configuration" testId="onboarding.config.copy" /></p>
      </Panel>

      <Panel title="Troubleshooting" id="trouble" testId="onboarding.troubleshooting">
        <ul className="m-0 list-disc space-y-1 pl-5 text-sm">
          <li><strong>Still “No data yet”:</strong> check the Collector logs for export errors and that the exporter points at port 4318 of trace-api.</li>
          <li><strong>HTTP 4xx in the request counts:</strong> the payload was refused (size limit or malformed Protobuf). Limits are listed in <Link href="/app/settings">Settings</Link>.</li>
          <li><strong>Traces look incomplete:</strong> missing parent spans usually mean an uninstrumented hop or head-based sampling; TRACEFLOW does not reconstruct dropped spans.</li>
        </ul>
      </Panel>
      </div>
      </div>
      <SamplingCaveat />
    </div>
  );
}
