import { serviceColorVar } from "@/lib/service-color";
import { formatDuration } from "@/lib/time/nanos";
import type { Box, Face, Layout, Projection, Vec2 } from "./geometry";

/**
 * The Turn as SVG (L0/L1, redesign spec §8.5). Three candidate treatments for gate R2 (spec §8.6):
 *   A "studio"  — matte solids in service colours, hairline ink edges, contact shadow, translucent tape cross-section
 *   B "drafted" — white solids with ink outlines, service colour on the front face, dimension lines, dotted ground
 *   C "planes"  — one opaque offset plane per service, spans raised on it, hand-offs drawn as struts
 * Every treatment draws real parent-to-child connectors, layer labels and the root dimension line. Colours are tokens.
 */
export type Treatment = "studio" | "drafted" | "planes";

const pts = (p: Vec2[]) => p.map((q) => `${q.u.toFixed(2)},${q.v.toFixed(2)}`).join(" ");
const MIN_W = 2; // law 1: a bar narrower than 2 px is drawn at 2 px; its duration text carries the truth

function faceFill(t: Treatment, f: Face, b: Box): { fill: string; shade?: { fill: string; opacity: number } } {
  const svc = serviceColorVar(b.service);
  if (b.span.status.code === "error" && f.kind === "front") return { fill: "var(--tf-fault)" };
  if (t === "drafted") return { fill: f.kind === "front" ? svc : "var(--tf-paper)" };
  if (f.kind === "front") return { fill: svc };
  // Opaque base plus a light or dark veil: reads as form, nothing shows through, the hue stays the service's.
  return { fill: svc, shade: f.kind === "top" ? { fill: "var(--tf-paper)", opacity: 0.45 } : { fill: "var(--tf-ink)", opacity: 0.28 } };
}

function widen(f: Face): Vec2[] {
  if (f.kind !== "front") return f.points;
  const [a, b, , d] = f.points as [Vec2, Vec2, Vec2, Vec2];
  if (Math.hypot(b.u - a.u, b.v - a.v) >= MIN_W) return f.points;
  return [a, { u: a.u + MIN_W, v: a.v }, { u: d.u + MIN_W, v: d.v }, d];
}

export function TurnFigure({ L, p, treatment, width, height, timeMs, labels = true, title }: {
  L: Layout; p: Projection; treatment: Treatment; width: number; height: number; timeMs?: number; labels?: boolean; title: string;
}) {
  const byId = new Map(p.boxes.map((b) => [b.id, b]));
  const connectors = p.boxes.flatMap((b) => {
    const parent = b.span.parent_span_id ? byId.get(b.span.parent_span_id) : undefined;
    if (!parent) return [];
    const from = parent.faces.find((f) => f.kind === "front")!.points[3]!; // parent's lower-left corner
    return [{ id: b.id, from: { u: from.u + 4, v: from.v }, to: b.label, cross: parent.layer !== b.layer }];
  });
  const shadow = treatment === "studio" && p.boxes.length
    ? (() => { const all = p.boxes.flatMap((b) => b.faces.flatMap((f) => f.points)); const minU = Math.min(...all.map((q) => q.u)), maxU = Math.max(...all.map((q) => q.u)), maxV = Math.max(...all.map((q) => q.v));
      return { cx: (minU + maxU) / 2, cy: maxV + 6, rx: (maxU - minU) / 2, ry: 7 }; })()
    : null;
  const planes = treatment === "planes" ? p.layerPlanes : [];
  const cut = timeMs !== undefined ? p.crossSection(timeMs) : null;
  return (
    <svg viewBox={`0 0 ${width} ${height}`} width="100%" role="img" aria-label={title} style={{ overflow: "visible", display: "block" }}>
      <defs>
        <filter id="tf-contact" x="-20%" y="-200%" width="140%" height="500%"><feGaussianBlur stdDeviation="6" /></filter>
        <pattern id="tf-dots" width="12" height="12" patternUnits="userSpaceOnUse"><circle cx="1" cy="1" r="0.8" fill="var(--tf-edge)" /></pattern>
      </defs>
      {shadow && <ellipse cx={shadow.cx} cy={shadow.cy} rx={shadow.rx} ry={shadow.ry} fill="var(--tf-ink)" opacity="0.16" filter="url(#tf-contact)" />}
      {treatment === "drafted" && <rect x="0" y={height - 22} width={width} height="22" fill="url(#tf-dots)" opacity="0.6" />}
      {[...planes].reverse().map((pl) => <polygon key={pl.service} points={pts(pl.points)} fill="var(--tf-bench)" stroke={serviceColorVar(pl.service)} strokeWidth="1.5" />)}
      {p.boxes.map((b) => (
        <g key={b.id} className="bar" data-span={b.id}>
          {b.faces.map((f) => { const ff = faceFill(treatment, f, b); const q = pts(widen(f)); return (
            <g key={f.kind}>
              <polygon points={q} fill={ff.fill} />
              {ff.shade && <polygon points={q} fill={ff.shade.fill} fillOpacity={ff.shade.opacity} />}
              <polygon points={q} fill="none" stroke="var(--tf-ink)" strokeOpacity={treatment === "drafted" ? 1 : 0.35} strokeWidth={treatment === "drafted" ? 1 : 0.75} strokeLinejoin="round" />
            </g>); })}
        </g>
      ))}
      {connectors.map((c) => (
        <path key={c.id} d={`M${c.from.u},${c.from.v} L${c.from.u},${c.to.v} L${c.to.u},${c.to.v}`} fill="none" stroke="var(--tf-ink)"
          strokeWidth={treatment === "planes" && c.cross ? 1.5 : 1} opacity={0.7} />
      ))}
      {p.orphanRows.map((o) => (
        <g key={o.row}>
          <path d={`M${o.label.u},${o.label.v + 4} l8,-8 l6,12 l6,-12 l8,8`} fill="none" stroke="var(--tf-ink)" strokeWidth="1.5" />
          {labels && <text x={o.label.u + 34} y={o.label.v + 4} fontSize="13" fill="var(--tf-ink)">Parent span not received</text>}
        </g>
      ))}
      {cut && <polygon points={pts(cut)} fill="var(--tf-tape)" fillOpacity={treatment === "studio" ? 0.35 : 0.22} stroke="var(--tf-ink)" strokeWidth="1" />}
      {p.rootDimension && (() => {
        const { from, to, ms, tick } = p.rootDimension, o = 14; // dimension line offset below the object, ticks along projected Y
        const a = { u: from.u + tick.u * o, v: from.v + tick.v * o }, b = { u: to.u + tick.u * o, v: to.v + tick.v * o };
        const tk = (q: Vec2) => `M${q.u - tick.u * 6},${q.v - tick.v * 6} L${q.u + tick.u * 6},${q.v + tick.v * 6}`;
        return (
          <g>
            <path d={`${tk(a)} ${tk(b)} M${a.u},${a.v} L${b.u},${b.v}`} stroke="var(--tf-ink)" strokeWidth="1" fill="none" />
            <text x={(a.u + b.u) / 2} y={(a.v + b.v) / 2 + 20} fontSize="13" textAnchor="middle" fill="var(--tf-ink)">{formatDuration(String(Math.round(ms * 1e6)))}</text>
          </g>
        ); })()}
      {labels && p.layerLabels.map((l) => <text key={l.service} x={l.at.u - 8} y={l.at.v + 10} fontSize="13" fontWeight="600" textAnchor="end" fill={serviceColorVar(l.service)}>{l.service}</text>)}
    </svg>
  );
}
