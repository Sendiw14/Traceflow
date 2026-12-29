import { useId } from "react";
import { serviceColorVar } from "@/lib/service-color";
import { formatMs } from "@/lib/time/nanos";
import { PORTRAIT_POSE, project, STUDIO_POSE, type Box, type Face, type Layout, type Pose, type Vec2 } from "./geometry";

/**
 * The Turn as SVG, treatment A "studio model" (ADR-0008): matte solids in service colours, hairline ink edges, a
 * contact shadow, a translucent tape cross-section, real parent-to-child connectors and the root dimension line.
 * Text is HTML positioned in percent over the drawing, so it keeps its size at every width (AC-08).
 */
export type Frame = {
  w: number; h: number; pose: Pose;
  /** Margins in frame units. `left` holds the service labels of the object pose and closes to `leftFlat` as it turns. */
  left: number; leftFlat: number; right: number; top: number; bottom: number;
};
export const WIDE: Frame = { w: 1000, h: 640, pose: STUDIO_POSE, left: 96, leftFlat: 2, right: 10, top: 34, bottom: 46 };
export const TALL: Frame = { w: 340, h: 380, pose: PORTRAIT_POSE, left: 74, leftFlat: 2, right: 10, top: 30, bottom: 44 };

const pts = (p: Vec2[]) => p.map((q) => `${q.u.toFixed(2)},${q.v.toFixed(2)}`).join(" ");
const MIN_W = 2; // law 1: a bar narrower than 2 px is drawn at 2 px; its duration text carries the truth
const NAMES_FROM = 0.8; // turn value from which the front faces are flat enough to carry span names

function faceFill(f: Face, b: Box): { fill: string; shade?: { fill: string; opacity: number } } {
  const svc = serviceColorVar(b.service);
  if (b.span.status.code === "error" && f.kind === "front") return { fill: "var(--tf-fault)" };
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

export function TurnFigure({ layout, t, frame, timeMs, title, hover, onHover, className }: {
  layout: Layout; t: number; frame: Frame; timeMs?: number;
  /** Accessible name; empty when a neighbouring table or text already says it. */
  title: string;
  hover?: string | null; onHover?: (id: string | null) => void; className?: string;
}) {
  const shadowId = useId();
  const left = frame.left + (frame.leftFlat - frame.left) * t;
  const p = project(layout, t, { width: frame.w - left - frame.right, height: frame.h - frame.top - frame.bottom }, frame.pose);
  const at = (q: Vec2) => ({ left: `${(((q.u + left) / frame.w) * 100).toFixed(3)}%`, top: `${(((q.v + frame.top) / frame.h) * 100).toFixed(3)}%` });

  const byId = new Map(p.boxes.map((b) => [b.id, b]));
  const connectors = p.boxes.flatMap((b) => {
    const parent = b.span.parent_span_id ? byId.get(b.span.parent_span_id) : undefined;
    if (!parent) return [];
    const from = parent.faces.find((f) => f.kind === "front")!.points[3]!; // parent's lower-left corner
    return [{ id: b.id, from: { u: from.u + 4, v: from.v }, to: b.label }];
  });
  const all = p.boxes.flatMap((b) => b.faces.flatMap((f) => f.points));
  const [minU, maxU, maxV] = [Math.min(...all.map((q) => q.u)), Math.max(...all.map((q) => q.u)), Math.max(...all.map((q) => q.v))];
  const cut = timeMs === undefined ? null : p.crossSection(timeMs);
  const cutTop = cut?.reduce((m, q) => (q.v < m.v ? q : m));
  const dim = p.rootDimension;
  const hovered = hover ? byId.get(hover) : undefined;
  const order = [...p.boxes].sort((a, b) => a.startMs - b.startMs || a.row - b.row).map((b) => b.id); // MO-01 arrival order
  // Spans arrive along the projected time axis, so the offset is that axis' direction.
  const edge = p.boxes[0]?.xEdge, len = edge ? Math.hypot(edge[1].u - edge[0].u, edge[1].v - edge[0].v) || 1 : 1;
  const axis = edge ? { u: (edge[1].u - edge[0].u) / len, v: (edge[1].v - edge[0].v) / len } : { u: 1, v: 0 };

  return (
    <div className={`relative ${className ?? ""}`} style={{ aspectRatio: `${frame.w} / ${frame.h}`, ["--axis-u" as string]: axis.u.toFixed(4), ["--axis-v" as string]: axis.v.toFixed(4) }}>
      <svg viewBox={`0 0 ${frame.w} ${frame.h}`} className="absolute inset-0 h-full w-full overflow-visible" role={title ? "img" : undefined} aria-label={title || undefined} aria-hidden={title ? undefined : true}>
        <defs><filter id={shadowId} x="-20%" y="-200%" width="140%" height="500%"><feGaussianBlur stdDeviation="6" /></filter></defs>
        <g transform={`translate(${left} ${frame.top})`}>
          {t < 1 && p.boxes.length > 0 && <ellipse cx={(minU + maxU) / 2} cy={maxV + 6} rx={(maxU - minU) / 2} ry={7} fill="var(--tf-ink)" opacity={0.16 * (1 - t)} filter={`url(#${shadowId})`} />}
          {p.boxes.map((b) => (
            <g key={b.id} className="bar" data-span={b.id} style={{ ["--i" as string]: order.indexOf(b.id) }}
              onPointerEnter={onHover && (() => onHover(b.id))} onPointerLeave={onHover && (() => onHover(null))} onClick={onHover && (() => onHover(b.id))}>
              {b.faces.map((f) => { const ff = faceFill(f, b); const q = pts(widen(f)); return (
                <g key={f.kind}>
                  <polygon points={q} fill={ff.fill} />
                  {ff.shade && <polygon points={q} fill={ff.shade.fill} fillOpacity={ff.shade.opacity} />}
                  <polygon points={q} fill="none" stroke="var(--tf-ink)" strokeOpacity={hover === b.id ? 1 : 0.35} strokeWidth={hover === b.id ? 2 : 0.75} strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
                </g>); })}
            </g>
          ))}
          {t < 1 && connectors.map((c) => (
            <path key={c.id} d={`M${c.from.u},${c.from.v} L${c.from.u},${c.to.v} L${c.to.u},${c.to.v}`} fill="none" stroke="var(--tf-ink)" strokeWidth="1" vectorEffect="non-scaling-stroke" opacity={0.7 * (1 - t)} />
          ))}
          {p.orphanRows.map((o) => (
            <path key={o.row} d={`M${o.label.u},${o.label.v + 4} l8,-8 l6,12 l6,-12 l8,8`} fill="none" stroke="var(--tf-ink)" strokeWidth="1.5" vectorEffect="non-scaling-stroke" />
          ))}
          {cut && <polygon points={pts(cut)} fill="var(--tf-tape)" fillOpacity="0.35" stroke="var(--tf-ink)" strokeWidth="1" vectorEffect="non-scaling-stroke" pointerEvents="none" />}
          {dim && (() => {
            const o = 14, { from, to, tick } = dim; // dimension line offset below the object, ticks along projected Y
            const a = { u: from.u + tick.u * o, v: from.v + tick.v * o }, b = { u: to.u + tick.u * o, v: to.v + tick.v * o };
            const tk = (q: Vec2) => `M${q.u - tick.u * 6},${q.v - tick.v * 6} L${q.u + tick.u * 6},${q.v + tick.v * 6}`;
            return <path d={`${tk(a)} ${tk(b)} M${a.u},${a.v} L${b.u},${b.v}`} stroke="var(--tf-ink)" strokeWidth="1" fill="none" vectorEffect="non-scaling-stroke" />;
          })()}
        </g>
      </svg>
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 text-[13px] leading-none">
        {t < NAMES_FROM && p.layerLabels.map((l) => (
          <span key={l.service} className="absolute -translate-x-full pr-2 font-bold" style={{ ...at({ u: l.at.u, v: l.at.v }), color: serviceColorVar(l.service), opacity: 1 - t / NAMES_FROM }}>{l.service}</span>
        ))}
        {t > NAMES_FROM && p.boxes.map((b) => {
          const front = b.faces.find((f) => f.kind === "front")!.points, end = at(front[1]!);
          return (
            <span key={b.id} className="absolute flex -translate-y-1/2 justify-between gap-2 overflow-hidden whitespace-nowrap px-1.5 font-medium text-paper [font-stretch:87.5%]"
              style={{ ...at(b.label), width: `calc(${end.left} - ${at(b.label).left})`, opacity: (t - NAMES_FROM) / (1 - NAMES_FROM) }}>
              <span className="truncate leading-tight"><b>{b.service}</b> {b.span.name}</span><span className="leading-tight">{formatMs(b.durMs)}</span>
            </span>
          );
        })}
        {dim && <span className="absolute -translate-x-1/2 whitespace-nowrap bg-paper px-1 font-semibold" style={at({ u: (dim.from.u + dim.to.u) / 2 + dim.tick.u * 14, v: (dim.from.v + dim.to.v) / 2 + dim.tick.v * 14 + 8 })}>{formatMs(dim.ms)}</span>}
        {cutTop && timeMs !== undefined && (
          <span className="absolute whitespace-nowrap rounded-[2px] border border-ink bg-tape px-1 py-0.5 font-semibold text-ink"
            style={{ ...at(cutTop), transform: `translate(${-100 * Math.min(1, Math.max(0, timeMs / layout.spanMs))}%, -100%)` }}>{timeMs.toFixed(1)} ms</span>
        )}
        {hovered && (
          <span className="absolute z-10 whitespace-nowrap rounded-[2px] border border-ink bg-paper px-2 py-1.5 text-ink" style={{ ...at(hovered.label), transform: "translate(12px, -130%)" }}>
            <b>{hovered.service}</b> {hovered.span.name} {formatMs(hovered.durMs)}
          </span>
        )}
      </div>
    </div>
  );
}
