"use client";

import Link from "next/link";
import { useState } from "react";
import { formatClock, formatCount, formatFraction, formatPercentile } from "@/lib/format";
import { parseNanos } from "@/lib/time/nanos";
import type { Schemas } from "@/lib/server/data";
import { Column, SortableTable } from "./SortableTable";

type S = Schemas["ServiceSummary"];
const pv = (s: string | null) => (s === null ? -1n : parseNanos(s));

export function ServicesTable({ services, caption, searchable, rangeQuery, testId = "services.table", serviceBase = "/app/services", serviceMode = "path" }: {
  serviceBase?: string; serviceMode?: "path" | "query"; services: S[]; caption: string; searchable?: boolean; rangeQuery: string; testId?: string;
}) {
  const [q, setQ] = useState("");
  const rows = q ? services.filter((s) => s.service_name.toLowerCase().includes(q.toLowerCase())) : services;
  // One zero-based scale for every row's range plot: the largest available percentile among loaded services.
  const scale = services.reduce((m, sv) => { const v = sv.server.latency.p99 ?? sv.server.latency.p95 ?? sv.server.latency.p50; return v !== null && parseNanos(v) > m ? parseNanos(v) : m; }, 0n);
  const cols: Column<S>[] = [
    { id: "name", header: "Service", className: "md:min-w-32 [overflow-wrap:anywhere]", sort: (s) => s.service_name,
      cell: (s) => (
        <>
          <Link href={serviceMode === "path" ? `${serviceBase}/${encodeURIComponent(s.service_name)}${rangeQuery}` : `${serviceBase}?${rangeQuery ? `${rangeQuery.slice(1)}&` : ""}service=${encodeURIComponent(s.service_name)}#service`}>{s.service_name}</Link>
          {!s.observed_in_window && <span className="ml-2 text-xs text-ink-3">idle in window</span>}
        </>
      ) },
    { id: "req", header: "Requests", align: "num", sort: (s) => s.server.request_count,
      cell: (s) => (s.server.population.sample_count === 0 ? <span className="text-ink-3">no server spans</span> : formatCount(s.server.request_count)) },
    { id: "err", header: "Error rate", align: "num", sort: (s) => s.server.error_fraction ?? -1,
      cell: (s) => (s.server.population.sample_count === 0 ? "—" : `${formatFraction(s.server.error_fraction)} (${formatCount(s.server.error_count)})`) },
    { id: "p50", header: "p50", align: "num", sort: (s) => pv(s.server.latency.p50), cell: (s) => pctCell(s, "p50") },
    { id: "p95", header: "p95", align: "num", sort: (s) => pv(s.server.latency.p95), cell: (s) => pctCell(s, "p95") },
    { id: "p99", header: "p99", align: "num", sort: (s) => pv(s.server.latency.p99), cell: (s) => pctCell(s, "p99") },
    { id: "range", header: "p50 · p95 · p99 (shared scale)", className: "max-md:flex-wrap", cell: (s) => <RangePlot s={s} scale={scale} /> },
    { id: "n", header: "Samples", align: "num", sort: (s) => s.server.population.sample_count, cell: (s) => formatCount(s.server.population.sample_count) },
    { id: "last", header: "Last observed", sort: (s) => parseNanos(s.last_observed_unix_nano), cell: (s) => `${formatClock(s.last_observed_unix_nano)} UTC` },
  ];
  return (
    <div>
      {searchable && (
        <div className="mb-3">
          <label className="mr-2 text-sm" htmlFor="svc-search">Filter services</label>
          <input id="svc-search" type="search" className="field" value={q} onChange={(e) => setQ(e.target.value)} data-testid="services.search" />
        </div>
      )}
      {rows.length === 0 ? (
        <p role="status" className="rounded-control border border-dashed border-edge p-6 text-center" data-state="empty-nomatch" data-testid="state.empty-nomatch">
          No services match “{q}”. <button type="button" className="btn ml-2" onClick={() => setQ("")}>Clear filter</button>
        </p>
      ) : (
        <>
          <SortableTable caption={caption} columns={cols} rows={rows} rowKey={(s) => s.service_name} testId={testId} rowTestId={`${testId}.row`} initial={{ id: "req", dir: "desc" }} />
          <p className="m-0 mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-ink-3">
            <span>Range plot:</span>
            <span className="inline-flex items-center gap-1.5"><span className="tf-mark size-2.5 rounded-full bg-ink" aria-hidden="true" />p50</span>
            <span className="inline-flex items-center gap-1.5"><span className="tf-mark size-2.5 bg-ink-2" aria-hidden="true" />p95</span>
            <span className="inline-flex items-center gap-1.5"><span className="size-2.5 rotate-45 border border-ink bg-paper" aria-hidden="true" />p99</span>
            <span className="inline-flex items-center gap-1.5"><span className="h-2.5 w-3" style={{ backgroundImage: "repeating-linear-gradient(45deg, var(--tf-edge) 0 1.5px, transparent 1.5px 4px)" }} aria-hidden="true" />withheld (too few samples)</span>
          </p>
        </>
      )}
    </div>
  );
}

function pctCell(s: S, key: "p50" | "p95" | "p99") {
  const v = s.server.latency[key];
  if (s.server.population.sample_count === 0) return "—";
  if (v === null) return <span title={`insufficient samples (n=${s.server.population.sample_count})`}>n&lt;{key === "p50" ? 1 : key === "p95" ? 20 : 100}</span>;
  return formatPercentile(v);
}

/** Percentile range plot (spec §13): shared zero-based scale, distinct shapes, always beside the numbers; withheld values are a hatched end. */
function RangePlot({ s, scale }: { s: S; scale: bigint }) {
  if (s.server.population.sample_count === 0 || scale === 0n) return <span className="text-ink-3">—</span>;
  const at = (v: string | null) => (v === null ? null : (Number(parseNanos(v)) / Number(scale)) * 100);
  const [p50, p95, p99] = [at(s.server.latency.p50), at(s.server.latency.p95), at(s.server.latency.p99)];
  const hi = p99 ?? p95 ?? p50 ?? 0;
  const withheld = p99 === null || p95 === null;
  return (
    <span className="relative block h-4 w-32 min-w-24" aria-hidden="true">
      <span className="absolute inset-x-0 top-1/2 border-t border-rule" />
      {p50 !== null && <span className="tf-mark absolute top-1/2 h-0.5 -translate-y-1/2 bg-ink-2" style={{ left: `${p50}%`, width: `${Math.max(0, hi - p50)}%` }} />}
      {withheld && <span className="absolute inset-y-0.5 w-3" style={{ left: `calc(${hi}% + 2px)`, backgroundImage: "repeating-linear-gradient(45deg, var(--tf-edge) 0 1.5px, transparent 1.5px 4px)" }} />}
      {p50 !== null && <span className="absolute top-1/2 size-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-ink tf-mark" style={{ left: `${p50}%` }} />}
      {p95 !== null && <span className="tf-mark absolute top-1/2 size-2.5 -translate-x-1/2 -translate-y-1/2 bg-ink-2" style={{ left: `${p95}%` }} />}
      {p99 !== null && <span className="absolute top-1/2 size-2.5 -translate-x-1/2 -translate-y-1/2 rotate-45 border border-ink bg-paper" style={{ left: `${p99}%` }} />}
    </span>
  );
}
