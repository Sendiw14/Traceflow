// Fixture API: a test-only stand-in for trace-api (redesign spec §19.2). Run: node e2e/fixture-api/server.ts
// Env: FIXTURE_PORT (default 18181), FIXTURE_TOKEN (required; the web app's TRACEFLOW_SERVICE_TOKEN).
// Scenario control (tests only): POST /__scenario {"name": "<scenario>"}; GET /__scenario lists them.
import { createServer, type IncomingMessage, type ServerResponse } from "node:http";
import { apiSpan, DIST_BOUNDS, edges, knownServices, MS, resources, SEC, serverSpans, serverStats, serviceSummary, summary, traceStart, type S, type World } from "./world.ts";
import { SCENARIO_NAMES, build, type Scenario } from "./scenarios.ts";

const PORT = Number(process.env.FIXTURE_PORT ?? 18181);
const TOKEN = process.env.FIXTURE_TOKEN;
if (!TOKEN) throw new Error("FIXTURE_TOKEN must be set (use the same value as the web app's TRACEFLOW_SERVICE_TOKEN)");

let scenario: Scenario = build("baseline", BigInt(Date.now()) * MS);

type Code = S["Problem"]["code"];
const STATUS: Record<Code, number> = { invalid_parameter: 400, window_too_large: 400, cursor_invalid: 400, cursor_filter_mismatch: 400, unauthorized: 401, forbidden: 403, not_found: 404, query_timeout: 503, storage_unavailable: 503, internal: 500 };
class Problem extends Error {
  code: Code; detail?: string; errors?: S["Problem"]["errors"];
  constructor(code: Code, detail?: string, errors?: S["Problem"]["errors"]) { super(code); this.code = code; this.detail = detail; this.errors = errors; }
}

function send(res: ServerResponse, status: number, body: unknown, headers: Record<string, string> = {}) {
  res.writeHead(status, { "content-type": status >= 400 ? "application/problem+json" : "application/json", "cache-control": "private, no-store", ...headers });
  res.end(JSON.stringify(body));
}
function problem(res: ServerResponse, p: Problem) {
  const status = STATUS[p.code];
  send(res, status, { type: `https://traceflow.dev/problems/${p.code}`, title: p.code.replace(/_/g, " "), status, code: p.code, ...(p.detail ? { detail: p.detail } : {}), ...(p.errors ? { errors: p.errors } : {}) },
    status === 503 ? { "retry-after": "5" } : {});
}

const NANOS = /^[0-9]{1,19}$/;
function window(q: URLSearchParams, now: bigint) {
  const f = q.get("from"), t = q.get("to");
  if (!f || !t || !NANOS.test(f) || !NANOS.test(t)) throw new Problem("invalid_parameter", "from and to are required", [{ field: !f || !NANOS.test(f) ? "from" : "to", code: "required", message: "Unix nanoseconds" }]);
  const from = BigInt(f), to = BigInt(t);
  if (from >= to) throw new Problem("invalid_parameter", "from must be before to", [{ field: "from", code: "out_of_range", message: "from must be before to" }]);
  if (to - from > 7n * 86400n * SEC + 60n * SEC) throw new Problem("window_too_large", "The longest query window is 7 days.");
  return { from, to, w: { from: f, to: t }, fresh: freshness(now) };
}
const freshness = (now: bigint): S["Freshness"] => ({ generated_at: String(now), last_span_received_at: scenario.world.lastSpanAt === null ? null : String(scenario.world.lastSpanAt) });
const involves = (t: World["traces"][number], service: string | null) => !service || t.spans.some((s) => s.service === service);

function traces(q: URLSearchParams, now: bigint): S["TraceList"] {
  const { from, to, w, fresh } = window(q, now);
  const service = q.get("service"), status = q.get("status") ?? "any", min = q.get("min_duration_nano");
  if (!["any", "error", "ok_or_unset"].includes(status)) throw new Problem("invalid_parameter", undefined, [{ field: "status", code: "invalid_format", message: "any, error or ok_or_unset" }]);
  if (min !== null && !NANOS.test(min)) throw new Problem("invalid_parameter", undefined, [{ field: "min_duration_nano", code: "invalid_format", message: "nanoseconds" }]);
  const limit = Number(q.get("limit") ?? 50);
  if (!Number.isInteger(limit) || limit < 1 || limit > 200) throw new Problem("invalid_parameter", undefined, [{ field: "limit", code: "out_of_range", message: "1 to 200" }]);
  const key = JSON.stringify([w.from, w.to, service, status, min]);
  let offset = 0;
  const cur = q.get("cursor");
  if (cur) {
    let parsed: { o: number; k: string };
    try { parsed = JSON.parse(Buffer.from(cur, "base64url").toString()); } catch { throw new Problem("cursor_invalid"); }
    if (typeof parsed.o !== "number") throw new Problem("cursor_invalid");
    if (parsed.k !== key) throw new Problem("cursor_filter_mismatch");
    offset = parsed.o;
  }
  const all = scenario.world.traces.filter((t) => { const s = traceStart(t); return s >= from && s < to; })
    .map((t) => ({ t, sum: summary(t) }))
    .filter(({ t, sum }) => involves(t, service) && (status === "any" || (status === "error" ? sum.error_span_count > 0 : sum.error_span_count === 0)) && (min === null || BigInt(sum.duration.value_nano) >= BigInt(min)));
  const page = all.slice(offset, offset + limit);
  const next = offset + limit < all.length ? Buffer.from(JSON.stringify({ o: offset + limit, k: key })).toString("base64url") : null;
  return { window: w, freshness: fresh, items: page.map((x) => x.sum), next_cursor: next };
}

function route(req: IncomingMessage, url: URL, now: bigint, body: string): unknown {
  const q = url.searchParams, p = url.pathname, w = scenario.world;
  const fail = scenario.fail(p);
  if (fail) throw new Problem(fail);
  if (req.method === "GET" && p === "/v1/overview") {
    const { from, to, w: win, fresh } = window(q, now);
    const service = q.get("service");
    const names = knownServices(w).filter((n) => !service || n === service);
    const inWin = w.traces.filter((t) => { const s = traceStart(t); return s >= from && s < to && involves(t, service); });
    const tops = names.map((n) => serviceSummary(w, n, from, to)).filter((s) => s.observed_in_window)
      .sort((a, b) => b.server.request_count - a.server.request_count || a.service_name.localeCompare(b.service_name)).slice(0, 20);
    return { window: win, freshness: fresh, totals: serverStats(serverSpans(w, from, to, (s) => !service || s.service === service)), trace_count: inWin.length, top_services: tops, recent_traces: inWin.slice(0, 20).map(summary) };
  }
  if (req.method === "GET" && p === "/v1/traces") return traces(q, now);
  let m = /^\/v1\/traces\/([^/]+)$/.exec(p);
  if (req.method === "GET" && m) {
    if (!/^[0-9a-f]{32}$/.test(m[1]!)) throw new Problem("invalid_parameter", undefined, [{ field: "traceId", code: "invalid_format", message: "32 lowercase hex" }]);
    const t = w.traces.find((x) => x.id === m![1]);
    if (!t) throw new Problem("not_found", "Trace not found.");
    const lite = q.get("detail") === "lite";
    const services = resources(t).map((r) => r.service_name);
    const spans = [...t.spans].sort((a, b) => (a.start < b.start ? -1 : a.start > b.start ? 1 : a.id.localeCompare(b.id)));
    return { summary: summary(t), detail: lite ? "lite" : "full", spans: spans.map((s) => apiSpan(t, s, lite, services)), resources: resources(t), scopes: [{ name: "traceflow-fixture", version: "1.0.0" }],
      truncation: t.truncatedTo ? { spans_total: t.truncatedTo, spans_returned: t.spans.length } : null, freshness: freshness(now) } satisfies S["TraceDetail"];
  }
  m = /^\/v1\/traces\/([^/]+)\/spans\/([^/]+)$/.exec(p);
  if (req.method === "GET" && m) {
    const t = w.traces.find((x) => x.id === m![1]);
    const s = t?.spans.find((x) => x.id === m![2]);
    if (!t || !s) throw new Problem("not_found");
    const rs = resources(t);
    return { trace_id: t.id, span: apiSpan(t, s, false, rs.map((r) => r.service_name)) as S["SpanDetail"]["span"], resource: rs.find((r) => r.service_name === s.service)!, scope: { name: "traceflow-fixture", version: "1.0.0" }, freshness: freshness(now) } satisfies S["SpanDetail"];
  }
  if (req.method === "GET" && p === "/v1/services") {
    const { from, to, w: win, fresh } = window(q, now);
    return { window: win, freshness: fresh, services: knownServices(w).map((n) => serviceSummary(w, n, from, to)).filter((s) => s.observed_in_window) };
  }
  m = /^\/v1\/services\/([^/]+)$/.exec(p);
  if (req.method === "GET" && m) {
    const name = decodeURIComponent(m[1]!);
    const { from, to, w: win, fresh } = window(q, now);
    if (!knownServices(w).includes(name)) throw new Problem("not_found", "No such service.");
    const ops = [...new Set(serverSpans(w, from, to, (s) => s.service === name).map((r) => r.s.name))].sort();
    return {
      window: win, freshness: fresh, service: serviceSummary(w, name, from, to),
      operations: ops.map((op) => { const rows = serverSpans(w, from, to, (s) => s.service === name && s.name === op); return { name: op, server: serverStats(rows), sample_error_trace_ids: [...new Set(rows.filter((r) => r.s.status === "error").map((r) => r.t.id))].slice(0, 3) }; }),
      downstream: edges(w, from, to, (e) => e.source === name), upstream: edges(w, from, to, (e) => e.target === name),
      recent_traces: w.traces.filter((t) => { const s = traceStart(t); return s >= from && s < to && involves(t, name); }).slice(0, 20).map(summary),
    } satisfies S["ServiceDetail"];
  }
  if (req.method === "GET" && p === "/v1/dependencies") {
    const { from, to, w: win, fresh } = window(q, now);
    const es = edges(w, from, to);
    const names = [...new Set([...knownServices(w).filter((n) => serviceSummary(w, n, from, to).observed_in_window), ...es.flatMap((e) => [e.source, e.target])])].sort();
    return { window: win, nodes: names.map((n) => serviceSummary(w, n, from, to)), edges: es, freshness: fresh } satisfies S["DependencyGraph"];
  }
  if (req.method === "GET" && p === "/v1/analytics/server-latency") {
    const { from, to, w: win, fresh } = window(q, now);
    const service = q.get("service"), op = q.get("operation");
    const bucket = BigInt(q.get("bucket_seconds") ?? "60");
    const pick = (s: Parameters<NonNullable<Parameters<typeof serverSpans>[3]>>[0]) => (!service || s.service === service) && (!op || s.name === op);
    const rows = serverSpans(w, from, to, pick);
    const points: S["LatencyPoint"][] = [];
    for (let b = from - (from % (bucket * SEC)); b < to; b += bucket * SEC) {
      const inB = rows.filter((r) => r.s.start >= b && r.s.start < b + bucket * SEC);
      const st = serverStats(inB);
      points.push({ bucket_start_unix_nano: String(b), partial: b + bucket * SEC > now, stats: inB.length ? { sample_count: inB.length, request_count: st.request_count, error_count: st.error_count, error_fraction: st.error_fraction, latency: st.latency } : null });
    }
    return { window: win, freshness: fresh, bucket_seconds: Number(bucket), ...(service ? { service } : {}), ...(op ? { operation: op } : {}), points, overall: serverStats(rows) } satisfies S["LatencySeries"];
  }
  if (req.method === "GET" && p === "/v1/analytics/latency-distribution") {
    const { from, to, w: win, fresh } = window(q, now);
    const service = q.get("service"), op = q.get("operation");
    const rows = serverSpans(w, from, to, (s) => (!service || s.service === service) && (!op || s.name === op));
    const ok = rows.filter((r) => r.s.dur >= 0n);
    const buckets = DIST_BOUNDS.map((lo, i) => { const hi = DIST_BOUNDS[i + 1] ?? null; return { lower_nano: String(lo), upper_nano: hi === null ? null : String(hi), count: ok.filter((r) => r.s.dur >= lo && (hi === null || r.s.dur < hi)).length }; });
    return { window: win, freshness: fresh, ...(service ? { service } : {}), ...(op ? { operation: op } : {}), population: serverStats(rows).population, buckets, excluded_negative_duration: rows.length - ok.length } satisfies S["LatencyDistribution"];
  }
  if (req.method === "GET" && p === "/v1/ingestion/status") {
    const { from, to, w: win, fresh } = window(q, now);
    const inWin = w.traces.filter((t) => t.receivedAt >= from && t.receivedAt < to);
    const accepted = inWin.reduce((n, t) => n + t.spans.length, 0);
    const rejected = Object.values(w.ingestion.rejects).reduce((a, b) => a + (b ?? 0), 0);
    const latest = inWin.reduce<(typeof inWin)[number] | null>((m, t) => (!m || t.receivedAt > m.receivedAt ? t : m), null);
    return { window: win, freshness: fresh, latest_trace_id: latest?.id ?? null, first_span_received_at: w.firstSpanAt === null ? null : String(w.firstSpanAt),
      requests: inWin.length || rejected ? w.ingestion.requests : {}, spans_received: accepted + rejected + w.ingestion.duplicate, spans_accepted: accepted, spans_duplicate: w.ingestion.duplicate,
      spans_rejected: rejected, spans_conflict: w.ingestion.conflict, reject_reasons: w.ingestion.rejects as S["IngestionStatus"]["reject_reasons"], last_request_at: latest ? String(latest.receivedAt) : null } satisfies S["IngestionStatus"];
  }
  if (p === "/v1/settings" && (req.method === "GET" || req.method === "PATCH")) {
    if (req.method === "PATCH") {
      if (w.settings.readOnly) throw new Problem("forbidden", "Settings are read-only in this deployment.");
      if (!/^[0-9]{1,20}$/.test(req.headers["x-traceflow-actor"]?.toString() ?? "")) throw new Problem("invalid_parameter", undefined, [{ field: "X-Traceflow-Actor", code: "required", message: "numeric actor" }]);
      let patch: { retention_days?: unknown };
      try { patch = JSON.parse(body); } catch { throw new Problem("invalid_parameter", "body must be JSON"); }
      const d = patch.retention_days;
      if (typeof d !== "number" || !Number.isInteger(d) || d < 1 || d > 90 || Object.keys(patch).length !== 1) throw new Problem("invalid_parameter", undefined, [{ field: "/retention_days", code: "out_of_range", message: "Whole days from 1 to 90." }]);
      w.settings.retentionDays = d;
    }
    return { generated_at: String(now), profile: "local-dev", read_only: w.settings.readOnly, retention_days: w.settings.retentionDays, next_retention_run: String(now + 40n * 60n * SEC), last_retention_run: w.settings.lastRun,
      limits: { max_request_bytes_compressed: 4_194_304, max_request_bytes_raw: 16_777_216, max_spans_per_request: 10_000, max_spans_per_trace: 50_000, max_query_window_seconds: 604_800 } } satisfies S["Settings"];
  }
  throw new Problem("not_found", "No such operation.");
}

createServer((req, res) => {
  let body = "";
  req.on("data", (c) => (body += c));
  req.on("end", () => {
    const url = new URL(req.url ?? "/", "http://fixture");
    const now = BigInt(Date.now()) * MS;
    if (url.pathname === "/__scenario") {
      if (req.method === "POST") {
        const name = (JSON.parse(body || "{}") as { name?: string }).name ?? "";
        if (!(SCENARIO_NAMES as readonly string[]).includes(name)) return send(res, 400, { error: `unknown scenario ${name}`, known: SCENARIO_NAMES });
        scenario = build(name as (typeof SCENARIO_NAMES)[number], now);
        return send(res, 200, { scenario: name, traces: scenario.world.traces.length, focus: scenario.focus ?? null });
      }
      return send(res, 200, { scenario: scenario.name, focus: scenario.focus ?? null, known: SCENARIO_NAMES });
    }
    if (url.pathname === "/healthz") return send(res, 200, { status: "ok" });
    if (req.headers.authorization !== `Bearer ${TOKEN}`) return problem(res, new Problem("unauthorized"));
    try { send(res, 200, route(req, url, now, body)); } catch (e) {
      if (e instanceof Problem) return problem(res, e);
      console.error(e);
      problem(res, new Problem("internal"));
    }
  });
}).listen(PORT, "127.0.0.1", () => console.log(`fixture api on http://127.0.0.1:${PORT} (scenario ${scenario.name})`));
