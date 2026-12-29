// Walkthrough geometry (redesign spec §12.1 chapter 5, MO-07): the waterfall's bars gather into service nodes. Pure.
import type { Layout } from "@/features/solid-time/geometry";
import type { HomeEdge } from "./data";

export type Rect = { x: number; y: number; w: number; h: number };
export type Gather = {
  bars: (Rect & { id: string; service: string; name: string })[];
  nodes: (Rect & { service: string })[];
  edges: (HomeEdge & { from: [number, number]; to: [number, number] })[];
  /** 0 to 1: how far bars have gathered, and how far edges are drawn. */
  gathered: number; drawn: number;
};
const HEAD = 34, PAD = 14;
const ramp = (p: number, from: number, to: number) => Math.min(1, Math.max(0, (p - from) / (to - from)));
const mix = (a: number, b: number, k: number) => a + (b - a) * k;

/**
 * At p = 0 the plain waterfall; at p = 1 one node per service holding its own spans, with the observed edges. Every
 * bar is scaled by the same factor at every p, so a length stays proportional to time throughout (law 1).
 */
export function gather(L: Layout, edges: HomeEdge[], p: number, frame: { w: number; h: number; vertical: boolean }): Gather {
  const gathered = ramp(p, 0.15, 0.55), drawn = ramp(p, 0.6, 0.85);
  const n = L.layers.length, spans = L.rows.flatMap((r) => (r.span ? [{ ...r, span: r.span }] : []));
  const gap = frame.vertical ? 52 : 110;
  const most = Math.max(...L.layers.map((s) => spans.filter((r) => r.span.service_name === s).length));
  const nw = frame.vertical ? frame.w * 0.72 : (frame.w - gap * (n - 1)) / n;
  const nh = frame.vertical ? (frame.h - gap * (n - 1)) / n : Math.min(frame.h, HEAD + PAD + most * 26);
  const nodes = L.layers.map((service, i) => (frame.vertical
    ? { service, x: (frame.w - nw) / 2, y: i * (nh + gap), w: nw, h: nh }
    : { service, x: i * (nw + gap), y: (frame.h - nh) / 2, w: nw, h: nh }));
  const rowH = frame.h / L.rows.length, k0 = frame.w / L.spanMs, k1 = (nw - 2 * PAD) / L.spanMs, k = mix(k0, k1, gathered);
  const slotH = (nh - HEAD - PAD) / most;
  const bars = spans.map((r) => {
    const node = nodes.find((x) => x.service === r.span.service_name)!;
    const slot = spans.filter((x) => x.span.service_name === node.service).indexOf(r);
    const start = Number(BigInt(r.span.start_unix_nano) - L.t0) / 1e6, dur = Number(r.span.duration_nano) / 1e6;
    return {
      id: r.id, service: node.service, name: r.span.name,
      x: mix(0, node.x + PAD, gathered) + start * k, y: mix(r.index * rowH + rowH * 0.15, node.y + HEAD + slot * slotH, gathered),
      w: dur * k, h: mix(rowH * 0.7, slotH * 0.72, gathered),
    };
  });
  return {
    bars, nodes, gathered, drawn,
    edges: edges.map((e) => {
      const a = nodes.find((x) => x.service === e.source)!, b = nodes.find((x) => x.service === e.target)!;
      return frame.vertical
        ? { ...e, from: [a.x + a.w / 2, a.y + a.h], to: [b.x + b.w / 2, b.y] }
        : { ...e, from: [a.x + a.w, a.y + a.h / 2], to: [b.x, b.y + b.h / 2] };
    }),
  };
}
