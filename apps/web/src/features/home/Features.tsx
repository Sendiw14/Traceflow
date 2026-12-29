import type { ReactNode } from "react";
import { insufficientReason } from "@/lib/format";
import { rejectAdvice } from "@/lib/onboarding";
import { serviceColorVar } from "@/lib/service-color";
import { formatMs } from "@/lib/time/nanos";
import { WRAP } from "./chapters";
import { nearestRank, pairsText, PARALLEL_EDGES, serverDurations } from "./data";
import { EdgeFacts } from "./EdgeFacts";
import { TraceSpecimen } from "./TraceSpecimen";

const SERVICES = ["gateway", "orders", "inventory"] as const;
const ORDERS = serverDurations("orders");
const REASONS = ["invalid_id", "invalid_timestamp", "invalid_span", "conflicting_replay", "trace_span_limit"];
const PARTS = [["PostgreSQL", "the only datastore"], ["One Go service", "receiver and query API"], ["One Next.js app", "site, docs and dashboard"], ["An OpenTelemetry Collector", "in front of the receiver"]];

const Words = ({ title, children, className = "" }: { title: string; children: ReactNode; className?: string }) => (
  <div className={className}><h3 className="m-0 text-2xl font-bold leading-tight [font-stretch:112%]">{title}</h3><p className="m-0 mt-2 max-w-[60ch] text-ink-2">{children}</p></div>
);

/** Chapter 4: six facts, each a working specimen on the captured demo traces, at deliberately unequal sizes. */
export function Features() {
  return (
    <section id="features" aria-labelledby="features-h" data-testid="home.features">
      <div className={`${WRAP} pt-16 lg:pt-24`}>
        <h2 id="features-h" className="display-l m-0">What you get today</h2>
        <Words title="Trace waterfall, tree and table" className="mt-10">Follow one request across services. Select a span to see its attributes, events, links, status and timing. Everything is reachable from the keyboard.</Words>
        <TraceSpecimen scenario="parallel" />
      </div>

      <div className="mt-16 bg-bench py-14 lg:mt-24 lg:py-20">
        <svg viewBox="0 0 1440 190" className="block h-auto w-full" aria-hidden="true">
          <path d="M0 95H560L610 18L700 172L765 95H1440" fill="none" stroke="var(--tf-ink)" strokeWidth="5" strokeLinejoin="miter" vectorEffect="non-scaling-stroke" />
        </svg>
        <div className={`${WRAP} mt-8 grid gap-x-16 gap-y-6 lg:grid-cols-[minmax(0,4fr)_minmax(0,8fr)]`}>
          <Words title="Honest about gaps">A span whose parent never arrived is labelled “parent span not received”. Estimated durations, clock skew and truncated traces are flagged, not hidden.</Words>
          <TraceSpecimen scenario="missing-parent" compact />
        </div>
      </div>

      <div className={`${WRAP} grid gap-x-16 gap-y-16 py-16 lg:grid-cols-[minmax(0,8fr)_minmax(0,5fr)] lg:py-24`}>
        <div data-testid="home.features.latency">
          <Words title="Services and latency">Per-service request counts, error rates and p50/p95/p99 from observed SERVER spans, shown with how many samples back each number.</Words>
          <div className="mt-6 grid border-y-2 border-ink sm:grid-cols-[auto_minmax(0,1fr)]">
            <p className="m-0 self-end py-4 pr-10"><span className="block text-sm text-ink-2">orders p50, {ORDERS.length} samples</span>
              <span className="block whitespace-nowrap text-[clamp(3rem,6vw,5.5rem)] font-bold leading-none [font-stretch:118%]">{formatMs(nearestRank(ORDERS, 50)!)}</span></p>
            <div className="grid sm:border-l sm:border-ink">
              {([95, 99] as const).map((p) => (
                <p key={p} className="tf-hatch m-0 flex min-h-16 items-center sm:min-h-28 border-t border-ink px-4 sm:first:border-t-0"><span className="bg-paper px-2 py-1 font-medium">{insufficientReason(`p${p}`, ORDERS.length)}</span></p>
              ))}
            </div>
          </div>
          <p className="m-0 mt-3 text-sm text-ink-3">SERVER spans in the five captured demo traces: {SERVICES.map((s, i) => <span key={s}>{i > 0 && ", "}<b style={{ color: serviceColorVar(s) }}>{s}</b> {serverDurations(s).length}</span>)}.</p>
        </div>

        <div data-testid="home.features.map">
          <Words title="Dependency map">Edges come only from spans where one service is the direct parent of another. A table lists every edge with the traces that prove it.</Words>
          <div className="mt-6 flex flex-col items-start" aria-hidden="true">
            {SERVICES.map((s, i) => (
              <div key={s} className="contents">
                <span className="rounded-[2px] px-5 py-2.5 text-lg font-bold text-paper" style={{ background: serviceColorVar(s), marginLeft: `${i * 26}%` }}>{s}</span>
                {PARALLEL_EDGES[i] && (
                  <span className="flex h-12 items-end border-b-2 border-l-2 border-ink pb-1 pl-3 text-sm font-medium" style={{ marginLeft: `calc(${i * 26}% + 24px)`, width: "26%", marginBottom: "-22px" }}>{pairsText(PARALLEL_EDGES[i].pairs)}</span>
                )}
              </div>
            ))}
          </div>
          <EdgeFacts className="mt-10" />
        </div>
      </div>

      <div className="border-y border-rule bg-bench py-14 lg:py-16">
        <div className={WRAP}>
          <Words title="Ingestion visibility">See whether spans are arriving, how many were rejected and why, before you wonder why a trace is missing.</Words>
          <dl className="m-0 mt-6 border-t border-edge" data-testid="home.features.reasons">
            {REASONS.map((r) => (
              <div key={r} className="grid gap-x-8 border-b border-rule py-2.5 sm:grid-cols-[13rem_minmax(0,1fr)]"><dt className="mono self-center">{r}</dt><dd className="m-0 text-[15px]">{rejectAdvice(r)}</dd></div>
            ))}
          </dl>
        </div>
      </div>

      <div className={`${WRAP} py-14 lg:py-20`}>
        <Words title="Self-hostable">PostgreSQL, one Go service, one Next.js app and an OpenTelemetry Collector, started with Docker Compose.</Words>
        <ul className="m-0 mt-6 flex list-none flex-wrap gap-x-10 gap-y-4 p-0">
          {PARTS.map(([what, role]) => <li key={what} className="border-l-4 border-ink pl-3"><span className="block text-lg font-bold">{what}</span><span className="block text-sm text-ink-2">{role}</span></li>)}
        </ul>
      </div>
    </section>
  );
}
