"use client";

import { useRef, useState } from "react";
import { Icon } from "@/components/icons/Icon";
import type { Row } from "@/lib/trace-tree";
import { formatDuration } from "@/lib/time/nanos";
import { fromDrag, isFull, panBy, zoomIn, zoomOut, type Win } from "@/lib/trace-zoom";
import { serviceColorVar } from "@/lib/service-color";

const MAX_BANDS = 240; // above this many rows the strip aggregates rows into bands and says so

/** The whole trace in miniature with a selectable time window (spec §12.9). Pointer drag plus equal buttons; local state only. */
export function OverviewStrip({ rows, axis, win, onWin }: { rows: Row[]; axis: { start: bigint; end: bigint }; win: Win; onWin: (w: Win) => void }) {
  const range = Number(axis.end - axis.start) || 1;
  const spans = rows.flatMap((r) => (r.node.span && BigInt(r.node.span.duration_nano) >= 0n ? [r.node.span] : []));
  const per = Math.max(1, Math.ceil(spans.length / MAX_BANDS));
  const bands: { a: number; b: number; svc: string; err: boolean }[] = [];
  for (let i = 0; i < spans.length; i += per) {
    const g = spans.slice(i, i + per);
    const a = Math.min(...g.map((s) => Number(BigInt(s.start_unix_nano) - axis.start))) / range;
    const b = Math.max(...g.map((s) => Number(BigInt(s.end_unix_nano) - axis.start))) / range;
    bands.push({ a, b, svc: g[0]!.service_name, err: g.some((s) => s.status.code === "error") });
  }
  const svg = useRef<SVGSVGElement>(null);
  const [drag, setDrag] = useState<{ a: number; b: number } | null>(null);
  const at = (x: number) => { const r = svg.current!.getBoundingClientRect(); return Math.min(1, Math.max(0, (x - r.left) / r.width)); };
  const shown = drag ? fromDrag(drag.a, drag.b) : win;
  const h = 40, bh = Math.max(1, Math.min(4, h / Math.max(bands.length, 1)));
  const full = isFull(win);
  const span = (w: Win) => `${formatDuration(BigInt(Math.round(range * w.from)))} to ${formatDuration(BigInt(Math.round(range * w.to)))}`;
  return (
    <div className="mb-2" data-testid="trace.overview">
      <svg ref={svg} viewBox={`0 0 1000 ${h}`} preserveAspectRatio="none" className="block h-10 w-full cursor-crosshair touch-none rounded-bar bg-bench" aria-hidden="true"
        onPointerDown={(e) => { (e.target as Element).setPointerCapture?.(e.pointerId); const x = at(e.clientX); setDrag({ a: x, b: x }); }}
        onPointerMove={(e) => drag && setDrag({ a: drag.a, b: at(e.clientX) })}
        onPointerUp={() => { if (drag) { if (Math.abs(drag.b - drag.a) > 0.005) onWin(fromDrag(drag.a, drag.b)); setDrag(null); } }}>
        {bands.map((b, i) => (
          <rect key={i} x={b.a * 1000} y={(i / Math.max(bands.length, 1)) * h} width={Math.max(1, (b.b - b.a) * 1000)} height={bh}
            fill={b.err ? "var(--tf-fault)" : serviceColorVar(b.svc)} />
        ))}
        {!isFull(shown) && <>
          <rect x="0" y="0" width={shown.from * 1000} height={h} fill="var(--tf-paper)" opacity="0.7" />
          <rect x={shown.to * 1000} y="0" width={(1 - shown.to) * 1000} height={h} fill="var(--tf-paper)" opacity="0.7" />
          <rect x={shown.from * 1000} y="0.5" width={(shown.to - shown.from) * 1000} height={h - 1} fill="none" stroke="var(--tf-ink)" strokeWidth="1.5" vectorEffect="non-scaling-stroke" />
        </>}
      </svg>
      <div className="mt-1 flex flex-wrap items-center gap-1 text-sm">
        <span className="mr-2 text-ink-2 max-md:basis-full" aria-live="polite" data-testid="trace.window">{full ? "Showing the whole trace" : `Showing ${span(win)} of ${formatDuration(BigInt(range))}`}{per > 1 ? ` · overview aggregates ${per} spans per line` : ""}</span>
        <button type="button" className="btn inline-flex items-center gap-1" onClick={() => onWin(zoomIn(win))}><Icon name="zoom-in" size={16} /><span className="max-md:sr-only">Zoom in</span></button>
        <button type="button" className="btn inline-flex items-center gap-1" onClick={() => onWin(zoomOut(win))} disabled={full}><Icon name="zoom-out" size={16} /><span className="max-md:sr-only">Zoom out</span></button>
        <button type="button" className="btn inline-flex items-center gap-1" onClick={() => onWin(panBy(win, -1))} disabled={win.from <= 0}><Icon name="previous" size={16} /><span className="max-md:sr-only">Earlier</span></button>
        <button type="button" className="btn inline-flex items-center gap-1" onClick={() => onWin(panBy(win, 1))} disabled={win.to >= 1}><span className="max-md:sr-only">Later</span><Icon name="next" size={16} /></button>
        <button type="button" className="btn" onClick={() => onWin({ from: 0, to: 1 })} disabled={full}>Reset</button>
      </div>
    </div>
  );
}
