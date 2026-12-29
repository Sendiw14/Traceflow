// Test-only fixture data for the fixture API (redesign spec §19.2). Never shipped: outside src/, absent from the image.
// Spans come from the five captured demo traces (src/content/demo-traces.ts); every aggregate is computed from them
// with the same rules as trace-api (SERVER spans only, nearest-rank percentiles with floors 1/20/100, edges only from
// direct cross-service parent/child pairs). It supplements the real stack; it never replaces real OTLP journeys.
import { createHash } from "node:crypto";
import type { components } from "../../src/lib/api/generated/schema";
import { DEMO_TRACES, SCENARIOS, type DemoSpan } from "../../src/content/demo-traces.ts";

export type S = components["schemas"];
type Attr = S["Attribute"];
export type SpanRec = {
  id: string; parent: string | null; parentPresent: boolean; name: string; kind: S["SpanKind"]; service: string;
  start: bigint; dur: bigint; status: S["StatusCode"]; message?: string; attributes: Attr[]; events: S["SpanEvent"][];
};
export type TraceRec = { id: string; spans: SpanRec[]; receivedAt: bigint; truncatedTo?: number };
export type World = {
  traces: TraceRec[]; firstSpanAt: bigint | null; lastSpanAt: bigint | null;
  ingestion: { requests: Record<string, number>; rejects: Partial<Record<S["RejectReason"], number>>; duplicate: number; conflict: number };
  settings: { readOnly: boolean; retentionDays: number; lastRun: S["Settings"]["last_retention_run"] };
};

export const MS = 1_000_000n;
export const SEC = 1_000_000_000n;
export const hex = (seed: string, len: number) => createHash("sha256").update(seed).digest("hex").slice(0, len);
const str = (key: string, value: string): Attr => ({ key, value: { type: "string", value }, truncated: false });

/** Build one trace from a demo template, starting at `start` (ns). */
export function fromTemplate(tpl: DemoSpan[], seed: string, start: bigint, rename: (s: string) => string = (s) => s): TraceRec {
  const id = hex(`trace:${seed}`, 32);
  const sid = (short: string) => hex(`span:${seed}:${short}`, 16);
  const spans = tpl.map((d): SpanRec => ({
    id: sid(d.id),
    parent: d.parent ? sid(d.parent) : null,
    parentPresent: d.parentPresent,
    name: d.name, kind: d.kind, service: rename(d.service),
    start: start + BigInt(Math.round(d.startMs * 1000)) * 1000n,
    dur: BigInt(Math.round(d.durMs * 1000)) * 1000n,
    status: d.status,
    message: d.status === "error" ? "upstream returned 502" : undefined,
    attributes: [str("http.route", d.name), str("demo.template", seed.split(":")[0] ?? "")],
    events: d.status === "error" ? [{ time_unix_nano: String(start + MS), name: "exception", attributes: [str("exception.type", "UpstreamError")] }] : [],
  }));
  const end = spans.reduce((m, s) => (s.start + s.dur > m ? s.start + s.dur : m), start);
  return { id, spans, receivedAt: end + 50n * MS };
}

/** Baseline: one demo trace per minute over the last `minutes`, cycling through the five scenarios. */
export function baseline(now: bigint, minutes = 180): World {
  const traces: TraceRec[] = [];
  for (let k = 0; k < minutes; k++) {
    const scenario = SCENARIOS[k % SCENARIOS.length]!;
    traces.push(fromTemplate(DEMO_TRACES[scenario], `${scenario}:${k}`, now - BigInt(k * 60 + 20) * SEC));
  }
  return finish({
    traces, firstSpanAt: null, lastSpanAt: null,
    ingestion: { requests: { "200": minutes * 3 }, rejects: {}, duplicate: 0, conflict: 0 },
    settings: { readOnly: false, retentionDays: 7, lastRun: { finished_at: String(now - 20n * 60n * SEC), traces_deleted: 12, spans_deleted: 74, status: "ok" } },
  });
}

export function finish(w: World): World {
  const starts = w.traces.flatMap((t) => t.spans.map((s) => s.start));
  w.firstSpanAt = starts.length ? starts.reduce((a, b) => (a < b ? a : b)) : null;
  w.lastSpanAt = w.traces.length ? w.traces.map((t) => t.receivedAt).reduce((a, b) => (a > b ? a : b)) : null;
  w.traces.sort((a, b) => (traceStart(b) > traceStart(a) ? 1 : traceStart(b) < traceStart(a) ? -1 : a.id.localeCompare(b.id)));
  return w;
}

export const traceStart = (t: TraceRec) => t.spans.reduce((m, s) => (s.start < m ? s.start : m), t.spans[0]!.start);

// ---------------- derived views ----------------

export function summary(t: TraceRec): S["TraceSummary"] {
  const ids = new Set(t.spans.map((s) => s.id));
  const roots = t.spans.filter((s) => s.parent === null);
  const orphans = t.spans.filter((s) => s.parent !== null && !ids.has(s.parent));
  const start = traceStart(t);
  const end = t.spans.reduce((m, s) => (s.start + s.dur > m ? s.start + s.dur : m), start);
  const root = roots.length === 1 ? roots[0]! : null;
  const order: string[] = [];
  for (const s of [...t.spans].sort((a, b) => (a.start < b.start ? -1 : a.start > b.start ? 1 : 0))) if (!order.includes(s.service)) order.push(s.service);
  return {
    trace_id: t.id,
    start_unix_nano: String(start),
    duration: root ? { value_nano: String(root.dur), basis: "root_span" } : { value_nano: String(end - start), basis: "observed_range_estimate" },
    root: root ? { span_id: root.id, service_name: root.service, name: root.name } : null,
    span_count: t.truncatedTo ? Math.max(t.spans.length, t.truncatedTo) : t.spans.length,
    error_span_count: t.spans.filter((s) => s.status === "error").length,
    service_names: order.slice(0, 50),
    service_count: order.length,
    completeness: { root_count: roots.length, orphan_count: orphans.length, has_clock_skew: t.spans.some((s) => s.dur < 0n), last_received_at: String(t.receivedAt) },
  };
}

export function apiSpan(t: TraceRec, s: SpanRec, lite: boolean, services: string[]): S["Span"] {
  const ids = new Set(t.spans.map((x) => x.id));
  const base: S["Span"] = {
    span_id: s.id, parent_span_id: s.parent, parent_present: s.parent === null ? true : ids.has(s.parent) && s.parentPresent,
    name: s.name, kind: s.kind, start_unix_nano: String(s.start < 0n ? 0n : s.start), end_unix_nano: String(s.start + (s.dur < 0n ? 0n : s.dur)),
    duration_nano: String(s.dur), status: s.message ? { code: s.status, message: s.message } : { code: s.status },
    service_name: s.service, resource_ref: services.indexOf(s.service), scope_ref: 0,
    attribute_count: s.attributes.length, event_count: s.events.length, link_count: 0,
    quality: { negative_duration: s.dur < 0n, zero_duration: s.dur === 0n, truncated: false },
  };
  return lite ? base : { ...base, attributes: s.attributes, events: s.events, links: [] };
}

export function resources(t: TraceRec): S["Resource"][] {
  const names = [...new Set(t.spans.map((s) => s.service))];
  return names.map((n) => ({ service_name: n, attributes: [str("service.name", n), str("deployment.environment.name", "fixture")] }));
}

const NOTE = "Observed SERVER spans only; sampling is not reconstructed.";
const FLOORS = { p50: 1, p95: 20, p99: 100 } as const;

export function percentiles(durs: bigint[]): S["Percentiles"] {
  const v = durs.filter((d) => d >= 0n).sort((a, b) => (a < b ? -1 : a > b ? 1 : 0));
  const at = (p: number) => String(v[Math.max(0, Math.ceil(p * v.length) - 1)]!);
  return { p50: v.length >= FLOORS.p50 ? at(0.5) : null, p95: v.length >= FLOORS.p95 ? at(0.95) : null, p99: v.length >= FLOORS.p99 ? at(0.99) : null };
}

type Pick = (s: SpanRec) => boolean;
export function serverSpans(w: World, from: bigint, to: bigint, pick: Pick = () => true) {
  return w.traces.flatMap((t) => t.spans.filter((s) => s.kind === "server" && s.start >= from && s.start < to && pick(s)).map((s) => ({ t, s })));
}

export function serverStats(rows: { t: TraceRec; s: SpanRec }[]): S["ServerStats"] {
  const errors = rows.filter((r) => r.s.status === "error");
  const slowest = rows.reduce<(typeof rows)[number] | null>((m, r) => (!m || r.s.dur > m.s.dur ? r : m), null);
  const latestErr = errors.reduce<(typeof rows)[number] | null>((m, r) => (!m || r.s.start > m.s.start ? r : m), null);
  return {
    population: { span_kind: "server", sample_count: rows.length, note: NOTE },
    request_count: rows.length, error_count: errors.length, unset_status_count: rows.filter((r) => r.s.status === "unset").length,
    error_fraction: rows.length ? errors.length / rows.length : null,
    latency: percentiles(rows.map((r) => r.s.dur)),
    exemplars: { slowest_trace_id: slowest?.t.id ?? null, slowest_span_id: slowest?.s.id ?? null, latest_error_trace_id: latestErr?.t.id ?? null, latest_error_span_id: latestErr?.s.id ?? null },
  };
}

export function serviceSummary(w: World, name: string, from: bigint, to: bigint): S["ServiceSummary"] {
  const all = w.traces.flatMap((t) => t.spans.filter((s) => s.service === name).map((s) => ({ t, s })));
  const inWin = all.filter((r) => r.s.start >= from && r.s.start < to);
  const rows = inWin.filter((r) => r.s.kind === "server");
  const last = all.reduce((m, r) => (r.s.start > m ? r.s.start : m), 0n);
  const errTraces = [...new Set(rows.filter((r) => r.s.status === "error").sort((a, b) => (b.s.start > a.s.start ? 1 : -1)).map((r) => r.t.id))].slice(0, 3);
  return { service_name: name, last_observed_unix_nano: String(last), observed_in_window: inWin.length > 0, server: serverStats(rows), sample_error_trace_ids: errTraces };
}

export const knownServices = (w: World) => [...new Set(w.traces.flatMap((t) => t.spans.map((s) => s.service)))].sort();

export function edges(w: World, from: bigint, to: bigint, only?: (e: { source: string; target: string }) => boolean): S["DependencyEdge"][] {
  const map = new Map<string, { source: string; target: string; pairs: number; errors: number; traces: Set<string>; first: bigint; last: bigint; cs: boolean }>();
  for (const t of w.traces) {
    const byId = new Map(t.spans.map((s) => [s.id, s]));
    for (const c of t.spans) {
      const p = c.parent ? byId.get(c.parent) : undefined;
      if (!p || p.service === c.service || c.start < from || c.start >= to) continue;
      const k = `${p.service}\u0000${c.service}`;
      const e = map.get(k) ?? { source: p.service, target: c.service, pairs: 0, errors: 0, traces: new Set(), first: c.start, last: c.start, cs: true };
      e.pairs++; if (c.status === "error") e.errors++;
      e.traces.add(t.id); e.first = c.start < e.first ? c.start : e.first; e.last = c.start > e.last ? c.start : e.last;
      e.cs &&= (p.kind === "client" || p.kind === "producer") && (c.kind === "server" || c.kind === "consumer");
      map.set(k, e);
    }
  }
  return [...map.values()].filter((e) => !only || only(e)).map((e) => ({
    source: e.source, target: e.target,
    evidence: { basis: e.cs ? "client_server_parent_child" : "other_parent_child", parent_child_pairs: e.pairs, error_pairs: e.errors, trace_count: e.traces.size,
      sample_trace_ids: [...e.traces].slice(0, 5), first_seen_unix_nano: String(e.first), last_seen_unix_nano: String(e.last) },
  }));
}

/** Log-spaced bucket boundaries from 0 to 60 s plus an open-ended bucket. */
export const DIST_BOUNDS: bigint[] = [0n, ...Array.from({ length: 23 }, (_, i) => BigInt(Math.round(100_000 * Math.pow(10, i / 4.6)))).filter((v, i, a) => a.indexOf(v) === i && v <= 60n * SEC)];
