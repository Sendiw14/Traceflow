// Everything the home page states about the captured demo traces is computed here (redesign spec §12.1), so no number is typed by hand.
import { DEMO_TRACES, SCENARIOS, type DemoSpan, type Scenario } from "@/content/demo-traces";
import { demoSpans } from "@/features/solid-time/demo";
import { layout } from "@/features/solid-time/geometry";

export const PARALLEL = layout(demoSpans(DEMO_TRACES.parallel));

/** Observed extent of a captured trace in ms; `estimated` when the root span is not among the spans received. */
export function extent(s: Scenario): { ms: number; estimated: boolean } {
  const spans = DEMO_TRACES[s];
  return { ms: Math.max(...spans.map((x) => x.startMs + x.durMs)), estimated: !spans.some((x) => x.parent === "") };
}
export const LONGEST_MS = Math.max(...SCENARIOS.map((s) => extent(s).ms));
export const SLOW_RATIO = Math.round(extent("slow").ms / extent("normal").ms);

/** Time covered by the parallel trace's SELECT stock calls, taken together. */
export function selectWindow(): { from: number; to: number; count: number } {
  const calls = DEMO_TRACES.parallel.filter((s) => s.name === "SELECT stock");
  return { from: Math.min(...calls.map((s) => s.startMs)), to: Math.max(...calls.map((s) => s.startMs + s.durMs)), count: calls.length };
}

/** Nearest-rank percentile (the method trace-api uses); null below the sample floor, never an estimate. */
export function nearestRank(values: number[], p: 50 | 95 | 99): number | null {
  if (values.length < { 50: 1, 95: 20, 99: 100 }[p]) return null;
  return [...values].sort((a, b) => a - b)[Math.ceil((p / 100) * values.length) - 1]!;
}

/** SERVER spans of one service across all five captured traces. */
export function serverDurations(service: DemoSpan["service"]): number[] {
  return SCENARIOS.flatMap((s) => DEMO_TRACES[s].filter((x) => x.kind === "server" && x.service === service).map((x) => x.durMs));
}

export type HomeEdge = { source: string; target: string; pairs: number };
/** Cross-service edges: only where a span's direct parent, itself received, belongs to another service. */
export function edgesOf(spans: DemoSpan[]): HomeEdge[] {
  const byId = new Map(spans.map((s) => [s.id, s]));
  const out = new Map<string, HomeEdge>();
  for (const s of spans) {
    const parent = byId.get(s.parent);
    if (!parent || parent.service === s.service) continue;
    const key = `${parent.service} ${s.service}`;
    out.set(key, { source: parent.service, target: s.service, pairs: (out.get(key)?.pairs ?? 0) + 1 });
  }
  return [...out.values()];
}
export const PARALLEL_EDGES = edgesOf(DEMO_TRACES.parallel);
export const pairsText = (n: number) => `${n} pair${n === 1 ? "" : "s"}`;

/** Concurrent sibling branches: the flattened rows they cover and the time during which both are open. Null when nothing overlaps. */
export function overlap(s: Scenario): { fromRow: number; toRow: number; from: number; to: number } | null {
  const rows = layout(demoSpans(DEMO_TRACES[s])).rows, spans = DEMO_TRACES[s];
  const end = (x: DemoSpan) => x.startMs + x.durMs;
  for (const a of spans) for (const b of spans) {
    if (a === b || !a.parent || a.parent !== b.parent || b.startMs < a.startMs || b.startMs >= end(a)) continue;
    const under = (id: string): string[] => [id, ...spans.filter((x) => x.parent === id).flatMap((x) => under(x.id))];
    const ids = new Set([...under(a.id), ...under(b.id)].map((x) => x.padStart(16, "0")));
    const at = rows.filter((r) => ids.has(r.id)).map((r) => r.index);
    return { fromRow: Math.min(...at), toRow: Math.max(...at), from: b.startMs, to: Math.min(end(a), end(b)) };
  }
  return null;
}
