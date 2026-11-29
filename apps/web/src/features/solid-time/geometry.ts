/**
 * The Turn geometry (redesign spec §8.2): one pure module used by every renderer, the labels and hit testing.
 * X is time, Y is waterfall row order (the product's buildTree + flatten), Z is the service layer in order of first
 * appearance, first service at the back: rows and layers then both step down toward the viewer as one cascade. Orthographic projection at every turn value t: t = 0 is the three-quarter studio pose, t = 1 the
 * straight front view, where depth collapses and the result equals the product waterfall. A parallel projection
 * scales every length along X by one factor, so duration ratios are exact at every angle.
 */
import { buildTree, flatten, parentIds, type SpanT } from "@/lib/trace-tree";

export type Vec2 = { u: number; v: number };
export type Viewport = { width: number; height: number };
export type Pose = { yaw: number; pitch: number }; // radians at t = 0
export const STUDIO_POSE: Pose = { yaw: 0.3, pitch: 0.62 };
export const PORTRAIT_POSE: Pose = { yaw: 0.22, pitch: 0.7 }; // camera changes for tall frames; data does not

export type Row = { id: string; span: SpanT | null; depth: number; index: number };
export type Layout = { rows: Row[]; layers: string[]; t0: bigint; spanMs: number };
export type FaceKind = "front" | "back" | "top" | "bottom" | "start" | "end";
export type Face = { kind: FaceKind; points: Vec2[] };
export type Box = {
  id: string; row: number; layer: number; service: string; span: SpanT;
  startMs: number; durMs: number; skew: boolean;
  faces: Face[]; depth: number; label: Vec2; xEdge: [Vec2, Vec2];
};
export type Projection = {
  boxes: Box[]; // back to front (paint in this order)
  orphanRows: { row: number; label: Vec2 }[]; // "Parent span not received" groups: a break symbol, never a box
  layerLabels: { service: string; at: Vec2 }[];
  layerPlanes: { service: string; layer: number; points: Vec2[] }[]; // the floor each service's spans stand on (back of its layer)
  rootDimension: { from: Vec2; to: Vec2; ms: number; tick: Vec2 } | null; // tick: unit vector along projected Y
  pxPerMs: number; // projected length of 1 ms along X (same for every span)
  crossSection: (ms: number) => Vec2[];
};

const ns = (v: string) => BigInt(v);
const msBetween = (a: bigint, b: bigint) => Number(b - a) / 1e6;

export function layout(spans: SpanT[]): Layout {
  const roots = buildTree(spans);
  const flat = flatten(roots, parentIds(roots));
  const rows: Row[] = flat.map((r, index) => ({ id: r.node.id, span: r.node.span, depth: r.depth, index }));
  const sorted = [...spans].sort((a, b) => (ns(a.start_unix_nano) < ns(b.start_unix_nano) ? -1 : ns(a.start_unix_nano) > ns(b.start_unix_nano) ? 1 : a.span_id.localeCompare(b.span_id)));
  const layers: string[] = [];
  for (const s of sorted) if (!layers.includes(s.service_name)) layers.push(s.service_name);
  const t0 = sorted.length ? ns(sorted[0]!.start_unix_nano) : 0n;
  const end = spans.reduce((m, s) => { const e = ns(s.start_unix_nano) + (ns(s.duration_nano) > 0n ? ns(s.duration_nano) : 0n); return e > m ? e : m; }, t0);
  return { rows, layers, t0, spanMs: Math.max(msBetween(t0, end), 1e-6) };
}

type P3 = [number, number, number];

/** Project the layout at turn value t into the viewport. Deterministic: same input, same output. */
export function project(L: Layout, t: number, view: Viewport, pose: Pose = STUDIO_POSE): Projection {
  const k = Math.min(1, Math.max(0, t));
  const yaw = (1 - k) * pose.yaw, pitch = (1 - k) * pose.pitch;
  const [cy, sy, cp, sp] = [Math.cos(yaw), Math.sin(yaw), Math.cos(pitch), Math.sin(pitch)];
  // World units fixed by the front view: at t = 1 the object fills the viewport exactly.
  const rowsN = Math.max(L.rows.length, 1);
  const ax = view.width / L.spanMs, ay = view.height / rowsN, bar = 0.62 * ay, az = (1.1 * view.height) / Math.max(L.layers.length, 1), depth = Math.min(az * 0.45, ay * 1.4);
  const rot = ([x, y, z]: P3): P3 => {
    const x1 = x * cy + z * sy, z1 = -x * sy + z * cy;
    return [x1, y * cp - z1 * sp, y * sp + z1 * cp];
  };
  const back = Math.max(L.layers.length - 1, 0);
  const world = (ms: number, row: number, layer: number): P3 => [ms * ax, row * ay + (ay - bar) / 2, (back - layer) * az];
  // Fit: uniform scale and offset over every corner (uniform, so ratios along X are untouched).
  const corners: P3[] = [];
  for (const r of L.rows) {
    if (!r.span) continue;
    const s0 = msBetween(L.t0, ns(r.span.start_unix_nano)), d = Math.max(0, Number(ns(r.span.duration_nano)) / 1e6);
    const li = L.layers.indexOf(r.span.service_name);
    for (const dx of [0, d]) for (const dy of [0, bar]) for (const dz of [0, depth]) { const [x, y, z] = world(s0 + dx, r.index, li); corners.push(rot([x, y + dy, z + dz])); }
  }
  if (!corners.length) corners.push([0, 0, 0], [view.width, view.height, 0]);
  const minU = Math.min(...corners.map((c) => c[0])), maxU = Math.max(...corners.map((c) => c[0]));
  const minV = Math.min(...corners.map((c) => c[1])), maxV = Math.max(...corners.map((c) => c[1]));
  const fit = k >= 1 ? 1 : Math.min(view.width / Math.max(maxU - minU, 1e-9), view.height / Math.max(maxV - minV, 1e-9));
  const offU = k >= 1 ? 0 : (view.width - (maxU - minU) * fit) / 2 - minU * fit;
  const offV = k >= 1 ? 0 : (view.height - (maxV - minV) * fit) / 2 - minV * fit;
  const scr = (p: P3): Vec2 => { const [u, v] = rot(p); return { u: u * fit + offU, v: v * fit + offV }; };
  const depthOf = (p: P3) => rot(p)[2];

  const boxes: Box[] = [];
  const orphanRows: Projection["orphanRows"] = [];
  for (const r of L.rows) {
    if (!r.span) { orphanRows.push({ row: r.index, label: scr(world(0, r.index, 0)) }); continue; }
    const s = r.span, li = L.layers.indexOf(s.service_name);
    const startMs = msBetween(L.t0, ns(s.start_unix_nano)), rawDur = Number(ns(s.duration_nano)) / 1e6;
    const skew = rawDur < 0, durMs = Math.max(0, rawDur);
    const [x0, y0, z0] = world(startMs, r.index, li);
    const x1 = x0 + durMs * ax, y1 = y0 + bar, z1 = z0 + depth;
    const c = (x: number, y: number, z: number) => scr([x, y, z]);
    const quads: Record<FaceKind, { n: P3; pts: Vec2[] }> = {
      front: { n: [0, 0, -1], pts: [c(x0, y0, z0), c(x1, y0, z0), c(x1, y1, z0), c(x0, y1, z0)] },
      back: { n: [0, 0, 1], pts: [c(x0, y0, z1), c(x1, y0, z1), c(x1, y1, z1), c(x0, y1, z1)] },
      top: { n: [0, -1, 0], pts: [c(x0, y0, z0), c(x1, y0, z0), c(x1, y0, z1), c(x0, y0, z1)] },
      bottom: { n: [0, 1, 0], pts: [c(x0, y1, z0), c(x1, y1, z0), c(x1, y1, z1), c(x0, y1, z1)] },
      start: { n: [-1, 0, 0], pts: [c(x0, y0, z0), c(x0, y0, z1), c(x0, y1, z1), c(x0, y1, z0)] },
      end: { n: [1, 0, 0], pts: [c(x1, y0, z0), c(x1, y0, z1), c(x1, y1, z1), c(x1, y1, z0)] },
    };
    const faces = (Object.keys(quads) as FaceKind[]).filter((f) => f === "front" || rot(quads[f].n)[2] < -1e-9).map((f) => ({ kind: f, points: quads[f].pts }));
    boxes.push({ id: r.id, row: r.index, layer: li, service: s.service_name, span: s, startMs, durMs, skew, faces,
      depth: depthOf([(x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2]), label: c(x0, (y0 + y1) / 2, z0), xEdge: [c(x0, y1, z0), c(x1, y1, z0)] });
  }
  boxes.sort((a, b) => b.depth - a.depth || a.row - b.row);

  const layerLabels = L.layers.map((service, li) => {
    const first = L.rows.find((r) => r.span?.service_name === service)!;
    return { service, at: scr(world(0, first.index, li)) };
  });
  const layerPlanes = L.layers.map((service, li) => {
    const idx = L.rows.filter((r) => r.span?.service_name === service).map((r) => r.index);
    const top = Math.min(...idx) * ay, bottom = (Math.max(...idx) + 1) * ay, z = (back - li) * az + depth, x1 = L.spanMs * ax;
    return { service, layer: li, points: [scr([0, top, z]), scr([x1, top, z]), scr([x1, bottom, z]), scr([0, bottom, z])] };
  });
  const root = L.rows.find((r) => r.span && r.span.parent_span_id === null && r.depth === 1)?.span ?? null;
  const rootDimension = root
    ? (() => {
        const st = msBetween(L.t0, ns(root.start_unix_nano)), d = Math.max(0, Number(ns(root.duration_nano)) / 1e6), y = rowsN * ay;
        const a = scr([st * ax, y, 0]), b = scr([st * ax, y + ay, 0]), n = Math.hypot(b.u - a.u, b.v - a.v) || 1;
        return { from: a, to: scr([(st + d) * ax, y, 0]), ms: d, tick: { u: (b.u - a.u) / n, v: (b.v - a.v) / n } };
      })()
    : null;
  const unit = [scr([0, 0, 0]), scr([ax, 0, 0])] as const;
  const pxPerMs = Math.hypot(unit[1].u - unit[0].u, unit[1].v - unit[0].v);
  const crossSection = (ms: number) => { const x = ms * ax, zEnd = (L.layers.length - 1) * az + az * 0.5; return [scr([x, 0, 0]), scr([x, rowsN * ay, 0]), scr([x, rowsN * ay, zEnd]), scr([x, 0, zEnd])]; };
  return { boxes, orphanRows, layerLabels, layerPlanes, rootDimension, pxPerMs, crossSection };
}

/** Spans open at time T (ms from trace start): start <= T < end (spec §8.4). */
export function openAt(L: Layout, ms: number): SpanT[] {
  return L.rows.flatMap((r) => {
    if (!r.span) return [];
    const s = msBetween(L.t0, ns(r.span.start_unix_nano)), d = Number(ns(r.span.duration_nano)) / 1e6;
    return s <= ms && ms < s + d ? [r.span] : [];
  });
}
