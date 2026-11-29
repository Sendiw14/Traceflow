// Named fixture scenarios (redesign spec §19.2). Each builds a World from the baseline or from scratch.
import { DEMO_TRACES } from "../../src/content/demo-traces.ts";
import { baseline, finish, fromTemplate, hex, MS, SEC, type S, type SpanRec, type TraceRec, type World } from "./world.ts";

type Code = S["Problem"]["code"];
const CODES: Code[] = ["invalid_parameter", "window_too_large", "cursor_invalid", "cursor_filter_mismatch", "unauthorized", "forbidden", "not_found", "query_timeout", "storage_unavailable", "internal"];

export const SCENARIO_NAMES = [
  "baseline", "never-ingested", "empty-window", "few-samples", "partial", "truncated", "lite", "spans-1000", "spans-5000", "spans-5001",
  "clock-skew", "many-roots", "services-50", "services-51", "hostile", "read-only", "retention-failed", "rejected", "late-spans",
  ...CODES.map((c) => `error-${c}` as const),
] as const;
export type ScenarioName = (typeof SCENARIO_NAMES)[number];
export type Scenario = { name: ScenarioName; world: World; fail: (path: string) => Code | null; focus?: string };

const empty = (): World => ({ traces: [], firstSpanAt: null, lastSpanAt: null, ingestion: { requests: {}, rejects: {}, duplicate: 0, conflict: 0 }, settings: { readOnly: false, retentionDays: 7, lastRun: null } });

/** One wide trace with `n` spans across three services (4-ary tree), starting at `start`. */
function wide(n: number, seed: string, start: bigint): TraceRec {
  const services = ["gateway", "orders", "inventory"];
  const spans: SpanRec[] = [];
  for (let i = 0; i < n; i++) {
    const depth = i === 0 ? 0 : Math.floor(Math.log(3 * i + 1) / Math.log(4));
    const parent = i === 0 ? null : spans[Math.floor((i - 1) / 4)]!;
    const s = parent ? parent.start + BigInt(1 + (i % 4)) * 100_000n : start;
    spans.push({ id: hex(`${seed}:${i}`, 16), parent: parent?.id ?? null, parentPresent: true, name: i === 0 ? "GET /batch" : `step ${i}`,
      kind: i === 0 ? "server" : i % 4 === 1 ? "client" : "internal", service: services[depth % 3]!, start: s,
      dur: BigInt(Math.max(1, 400 - depth * 60)) * MS / 10n, status: i % 97 === 0 && i > 0 ? "error" : "unset", attributes: [], events: [] });
  }
  return { id: hex(`trace:${seed}`, 32), spans, receivedAt: start + 2n * SEC };
}

function withExtra(now: bigint, extra: TraceRec[], tweak?: (w: World) => void): World {
  const w = baseline(now);
  w.traces.push(...extra);
  tweak?.(w);
  return finish(w);
}

const HOSTILE_NAME = "<script>alert(1)</script> \"quotes\" 'single' ‮evil‬\nnewline";
const LONG = "x".repeat(300);

export function build(name: ScenarioName, now: bigint): Scenario {
  const none = () => null;
  const recent = now - 30n * SEC;
  switch (name) {
    case "baseline": return { name, world: baseline(now), fail: none };
    case "never-ingested": return { name, world: empty(), fail: none };
    case "empty-window": return { name, world: baseline(now - 2n * 86400n * SEC, 30), fail: none };
    case "few-samples": return { name, world: baseline(now, 5), fail: none };
    case "partial": return { name, world: baseline(now), fail: (p) => (p.startsWith("/v1/analytics/") ? "storage_unavailable" : null) };
    case "truncated": { const t = { ...fromTemplate(DEMO_TRACES.normal, "truncated:0", recent), truncatedTo: 50_600 }; return { name, world: withExtra(now, [t]), fail: none, focus: t.id }; }
    case "lite": { const t = wide(1_200, "lite", recent); return { name, world: withExtra(now, [t]), fail: none, focus: t.id }; }
    case "spans-1000": { const t = wide(1_000, "spans-1000", recent); return { name, world: withExtra(now, [t]), fail: none, focus: t.id }; }
    case "spans-5000": { const t = wide(5_000, "spans-5000", recent); return { name, world: withExtra(now, [t]), fail: none, focus: t.id }; }
    case "spans-5001": { const t = wide(5_001, "spans-5001", recent); return { name, world: withExtra(now, [t]), fail: none, focus: t.id }; }
    case "clock-skew": {
      const t = fromTemplate(DEMO_TRACES.normal, "skew:0", recent);
      t.spans[3]!.dur = -2n * MS; // child clock behind its parent
      return { name, world: withExtra(now, [t]), fail: none, focus: t.id };
    }
    case "many-roots": {
      const t = fromTemplate(DEMO_TRACES.parallel, "roots:0", recent);
      t.spans.filter((s) => s.kind === "server").forEach((s) => (s.parent = null)); // three roots, no parents
      return { name, world: withExtra(now, [t]), fail: none, focus: t.id };
    }
    case "services-50": case "services-51": {
      const count = name === "services-50" ? 50 : 51;
      const svc = (i: number) => `svc-${String((i % count) + 1).padStart(2, "0")}`;
      const traces = Array.from({ length: count }, (_, k) => fromTemplate(DEMO_TRACES.normal, `${name}:${k}`, now - BigInt(k * 50 + 10) * SEC,
        (s) => svc(k + ["gateway", "orders", "inventory"].indexOf(s))));
      const w = empty(); w.traces = traces; w.ingestion.requests = { "200": count };
      return { name, world: finish(w), fail: none };
    }
    case "hostile": {
      const t = fromTemplate(DEMO_TRACES.error, "hostile:0", recent, (s) => (s === "orders" ? HOSTILE_NAME : s === "inventory" ? `inventory-${LONG}` : "注文サービス"));
      t.spans[0]!.name = HOSTILE_NAME;
      t.spans[2]!.message = `${HOSTILE_NAME} ${LONG}`;
      let deep: S["AnyValue"] = { type: "string", value: "<img src=x onerror=alert(1)>" };
      for (let i = 0; i < 6; i++) deep = { type: "kvlist", value: [{ key: `level${i}`, value: deep, truncated: false }] };
      t.spans[2]!.attributes.push({ key: "deep.nested", value: deep, truncated: false }, { key: "url.full", value: { type: "string", value: "javascript:alert(1)" }, truncated: false },
        { key: LONG, value: { type: "string", value: LONG }, truncated: true }, { key: "bidi", value: { type: "string", value: "‮redro‬" }, truncated: false });
      return { name, world: withExtra(now, [t]), fail: none, focus: t.id };
    }
    case "read-only": return { name, world: withExtra(now, [], (w) => { w.settings.readOnly = true; }), fail: none };
    case "retention-failed": return { name, world: withExtra(now, [], (w) => { w.settings.lastRun = { finished_at: String(now - 600n * SEC), traces_deleted: 0, spans_deleted: 0, status: "failed" }; }), fail: none };
    case "rejected": return { name, world: withExtra(now, [], (w) => {
      w.ingestion.requests = { "200": 540, "400": 3, "413": 1, "429": 2 };
      w.ingestion.rejects = { invalid_id: 4, invalid_timestamp: 2, invalid_span: 1, conflicting_replay: 3, trace_span_limit: 5 };
      w.ingestion.conflict = 3; w.ingestion.duplicate = 12;
    }), fail: none };
    case "late-spans": {
      const t = fromTemplate(DEMO_TRACES.normal, "late:0", now - 120n * SEC);
      t.receivedAt = now - 5n * SEC; // last span arrived seconds ago, long after the trace started
      return { name, world: withExtra(now, [t]), fail: none, focus: t.id };
    }
    default: {
      const code = name.slice("error-".length) as Code;
      return { name, world: baseline(now), fail: (p) => (p.startsWith("/v1/") ? code : null) };
    }
  }
}
