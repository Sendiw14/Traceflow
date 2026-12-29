"use client";

import Link from "next/link";
import { useEffect, useRef, useState, useTransition } from "react";
import { loadMoreTraces, type TraceQuery } from "@/app/app/traces/actions";
import { loginUrl } from "@/lib/login";
import { formatCount, formatDateTime, shortId } from "@/lib/format";
import { parseNanos } from "@/lib/time/nanos";
import type { Schemas } from "@/lib/server/data";
import { Badge } from "./ui";
import { Icon } from "./icons/Icon";
import { traceDuration } from "./traceDuration";
import { Column, SortableTable } from "./SortableTable";

type T = Schemas["TraceSummary"];

function completeness(t: T) {
  const c = t.completeness;
  const items: string[] = [];
  if (c.orphan_count > 0) items.push(`${c.orphan_count} parent span${c.orphan_count === 1 ? "" : "s"} not received`);
  if (c.root_count > 1) items.push(`${c.root_count} roots`);
  if (c.has_clock_skew) items.push("clock skew");
  return items.length === 0 ? <span className="max-md:sr-only"><Badge tone="neutral">No gaps detected</Badge></span> : <Badge tone="warn">{items.join(" · ")}</Badge>;
}

export function TraceTable({ initial, nextCursor, query, caption, rangeQuery = "", traceBase = "/app/traces" }: {
  traceBase?: string; initial: T[]; nextCursor?: string | null; query?: TraceQuery; caption: string; rangeQuery?: string;
}) {
  const [rows, setRows] = useState(initial);
  const [cursor, setCursor] = useState(nextCursor ?? null);
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [announce, setAnnounce] = useState("");
  const focusId = useRef<string | null>(null);
  const wrap = useRef<HTMLDivElement>(null);

  // A server re-render (filters, refresh) delivers new `initial`. After an automatic refresh, new rows wait behind
  // "N new traces" until the user asks (motion-spec M-10); any other re-render replaces the rows at once.
  const [automatic, setAutomatic] = useState(false);
  useEffect(() => {
    const on = (e: Event) => setAutomatic((e as CustomEvent<{ automatic: boolean }>).detail.automatic);
    window.addEventListener("tf:refresh", on);
    return () => window.removeEventListener("tf:refresh", on);
  }, []);
  const [prev, setPrev] = useState(initial);
  const [held, setHeld] = useState<{ rows: T[]; cursor: string | null; added: number } | null>(null);
  if (prev !== initial) {
    setPrev(initial);
    const seen = new Set(rows.map((x) => x.trace_id));
    const added = initial.filter((x) => !seen.has(x.trace_id)).length;
    if (automatic && added > 0) setHeld({ rows: initial, cursor: nextCursor ?? null, added });
    else { setRows(initial); setCursor(nextCursor ?? null); setHeld(null); }
    setError(null);
  }
  const showHeld = () => { if (!held) return; setRows(held.rows); setCursor(held.cursor); setHeld(null); setAnnounce(`${held.added} new traces shown`); };
  useEffect(() => {
    if (!focusId.current) return;
    wrap.current?.querySelector<HTMLElement>(`a[data-trace="${focusId.current}"]`)?.focus();
    focusId.current = null;
  }, [rows]);

  const more = () => {
    if (!query || !cursor) return;
    start(async () => {
      const r = await loadMoreTraces(query, cursor);
      if (!r.ok) {
        if (r.unauthorized) { window.location.assign(loginUrl(window.location.pathname, "expired")); return; }
        setError(r.message);
        return;
      }
      setError(null);
      const seen = new Set(rows.map((x) => x.trace_id));
      const fresh = r.items.filter((x) => !seen.has(x.trace_id));
      focusId.current = fresh[0]?.trace_id ?? null;
      setRows([...rows, ...fresh]);
      setCursor(r.next);
      setAnnounce(`${fresh.length} more traces loaded`);
    });
  };

  // Duration bars are relative to the longest loaded trace (said in the header); clock skew gets no bar.
  const longest = rows.reduce((m, t) => { const v = parseNanos(t.duration.value_nano, { signed: true }); return v > m ? v : m; }, 0n);
  const PH = "max-md:sr-only"; // phone: kept for assistive technology, not shown
  const cols: Column<T>[] = [
    { id: "start", header: "Start (UTC)", className: "max-md:order-3", sort: (t) => parseNanos(t.start_unix_nano), cell: (t) => (
      <Link data-trace={t.trace_id} href={`${traceBase}/${t.trace_id}${rangeQuery}`} aria-label={`Trace ${t.trace_id}, started ${formatDateTime(t.start_unix_nano)}`}><span className="whitespace-nowrap max-md:hidden max-lg:hidden">{formatDateTime(t.start_unix_nano)}</span><span className="whitespace-nowrap max-md:hidden lg:hidden">{formatDateTime(t.start_unix_nano).slice(11, 19)}</span><span className="md:hidden">{formatDateTime(t.start_unix_nano).slice(11, 19)}</span></Link>) },
    { id: "id", header: "Trace ID", className: PH, hideBelowLg: true, cell: (t) => <span className="mono">{shortId(t.trace_id)}</span> },
    { id: "root", header: "Root operation", className: "max-md:order-1 max-md:basis-full max-md:font-medium", sort: (t) => t.root?.name ?? "", cell: (t) => (
      <span className="inline-flex min-w-0 items-center gap-1.5">
        {t.error_span_count > 0 && <Icon name="error" size={16} className="shrink-0 text-fault md:hidden" />}
        {t.root ? <span className="min-w-0 [overflow-wrap:anywhere]"><bdi>{t.root.service_name}</bdi> <span className="text-ink-3">·</span> <bdi>{t.root.name}</bdi></span> : <Badge tone="warn">root not received</Badge>}
      </span>) },
    { id: "svc", header: "Services", className: "max-md:order-5", sort: (t) => t.service_count, cell: (t) => (
      <span className="flex flex-wrap gap-1">
        {t.service_names.slice(0, 4).map((s) => <span key={s} className="rounded-bar bg-bench px-1.5 text-xs max-md:bg-transparent max-md:px-0 max-md:text-ink-3"><bdi>{s}</bdi></span>)}
        {t.service_count > Math.min(4, t.service_names.length) && <span className="text-xs text-ink-3">+{t.service_count - Math.min(4, t.service_names.length)}</span>}
      </span>) },
    { id: "dur", header: "Duration (bar: vs longest loaded)", align: "num", className: "max-md:order-2 max-md:basis-full", sort: (t) => parseNanos(t.duration.value_nano, { signed: true }), cell: (t) => {
      const v = parseNanos(t.duration.value_nano, { signed: true });
      const est = t.duration.basis === "observed_range_estimate";
      return (
        <span className="flex items-center justify-end gap-2 max-md:justify-start">
          {v >= 0n && longest > 0n && (
            <span className="relative h-2 w-24 shrink-0 max-md:flex-1 md:w-20" aria-hidden="true">
              <span className={`absolute inset-y-0 left-0 rounded-bar ${est ? "border border-dashed border-ink-2" : t.error_span_count > 0 ? "tf-mark bg-fault" : "tf-mark bg-ink-2"}`}
                style={{ width: `max(2px, ${(Number(v) / Number(longest)) * 100}%)` }} />
            </span>
          )}
          <span className="whitespace-nowrap">{traceDuration(t)}</span>
        </span>
      ); } },
    { id: "spans", header: "Spans", align: "num", className: "max-md:order-4 max-md:after:content-['_spans']", sort: (t) => t.span_count, cell: (t) => formatCount(t.span_count) },
    { id: "err", header: "Errors", align: "num", className: PH, sort: (t) => t.error_span_count, cell: (t) => (t.error_span_count > 0 ? <span className="inline-flex items-center gap-1 font-medium text-fault"><Icon name="error" size={16} />{t.error_span_count}</span> : "0") },
    { id: "status", header: "Status", className: PH, hideBelowLg: true, sort: (t) => t.error_span_count, cell: (t) => (t.error_span_count > 0 ? <Badge tone="error">Error</Badge> : <Badge tone="neutral">No error spans</Badge>) },
    { id: "complete", header: "Completeness", className: "max-md:order-6", cell: completeness },
  ];

  return (
    <div ref={wrap}>
      {held && <p className="m-0 mb-2"><button type="button" className="btn btn-primary" onClick={showHeld} data-testid="traces.new">{held.added} new trace{held.added === 1 ? "" : "s"}</button></p>}
      <SortableTable caption={caption} columns={cols} rows={rows} rowKey={(t) => t.trace_id} testId="traces.list" rowTestId="traces.list.row" layout="custom"
        theadClassName="max-md:hidden" rowClassName="max-md:flex max-md:flex-wrap max-md:items-center max-md:gap-x-3 max-md:gap-y-1 max-md:border-b max-md:border-rule max-md:py-2 max-md:[&>td]:border-0 max-md:[&>td]:p-0" />
      {query && (
        <div className="mt-4 flex flex-wrap items-center gap-3" data-testid="traces.pager">
          {cursor ? (
            <button type="button" className="btn" onClick={more} disabled={pending} data-testid="traces.pager.more">{pending ? "Loading…" : "Load more"}</button>
          ) : (
            <p className="text-sm text-ink-3" data-testid="traces.pager.end">No more traces in this window.</p>
          )}
          {error && <p role="alert" className="text-sm text-fault">{error}</p>}
          <p role="status" className="sr-only">{announce}</p>
        </div>
      )}
    </div>
  );
}
