"use client";

import { useId, useState } from "react";
import { type ChartPoint, linearScale, niceTicks, segments } from "@/lib/chart";
import { endLabels } from "@/lib/chart-labels";
import { formatCount } from "@/lib/format";
import { formatDuration } from "@/lib/time/nanos";

export interface ChartSeries { id: string; label: string; color: string; dash?: string; points: ChartPoint[] }
export type Unit = "duration" | "percent" | "rate" | "count";

function fmt(unit: Unit, v: number | null): string {
  if (v === null) return "no data";
  switch (unit) {
    case "duration": return formatDuration(BigInt(Math.round(v)));
    case "percent": return `${(v * 100).toFixed(v >= 0.1 ? 1 : 2)} %`;
    case "rate": return `${v.toFixed(v >= 10 ? 1 : 2)} /s`;
    default: return formatCount(Math.round(v));
  }
}
const clock = (ms: number) => new Date(ms).toISOString().slice(11, 16);

/**
 * Time series (redesign spec §13, D-07): only the plot lines stretch (non-scaling strokes); every label is HTML at
 * 12 px or more at any width, in a reserved height so nothing shifts. Series differ by dash and a direct end label.
 * `cursor`/`onCursor` let aligned charts share one time cursor (overview small multiples).
 */
export function TimeSeriesChart({ name, title, caption, series, unit, bucketSeconds, cursor, onCursor, scaleControl }: {
  name: string; title: string; caption: string; series: ChartSeries[]; unit: Unit; bucketSeconds: number;
  cursor?: number | null; onCursor?: (i: number | null) => void;
  /** Offer a Linear / Log choice (spec §12.13); local state, default linear. */
  scaleControl?: boolean;
}) {
  const [log, setLog] = useState(false);
  const uid = useId();
  const [table, setTable] = useState(false);
  const [hidden, setHidden] = useState<Set<string>>(new Set());
  const [ownIdx, setOwnIdx] = useState<number | null>(null);
  const idx = cursor !== undefined ? cursor : ownIdx;
  const setIdx = (i: number | null) => { setOwnIdx(i); onCursor?.(i); };
  const [announce, setAnnounce] = useState("");
  const visible = series.filter((s) => !hidden.has(s.id));
  const base = series[0]?.points ?? [];
  const n = base.length;
  const times = base.map((p) => p.t);
  const t0 = times[0] ?? 0, t1 = (times[n - 1] ?? 0) + bucketSeconds * 1000;
  const vals = visible.flatMap((s) => s.points.map((p) => p.v).filter((v): v is number => v !== null));
  const max = Math.max(0, ...vals);
  const positive = vals.filter((v) => v > 0);
  const useLog = log && positive.length > 0;
  const lo = useLog ? Math.pow(10, Math.floor(Math.log10(Math.min(...positive)))) : 0;
  const hi = useLog ? Math.pow(10, Math.ceil(Math.log10(Math.max(...positive)))) : 0;
  const ticks = useLog ? Array.from({ length: Math.round(Math.log10(hi / lo)) + 1 }, (_, i) => lo * Math.pow(10, i)) : niceTicks(max);
  const x = linearScale(t0, t1, 0, 100); // percent of the plot box
  const yLin = linearScale(0, ticks[ticks.length - 1] ?? 1, 100, 0);
  const yLog = linearScale(Math.log10(lo || 1), Math.log10(hi || 10), 100, 0);
  const y = (v: number) => (useLog ? yLog(Math.log10(Math.max(v, lo))) : yLin(v)); // log: zero values sit on the floor line
  const last = base[n - 1];
  const hasData = vals.length > 0;

  const onKey = (e: React.KeyboardEvent) => {
    if (!n) return;
    const cur = idx ?? -1;
    const next = e.key === "ArrowRight" ? Math.min(n - 1, cur + 1) : e.key === "ArrowLeft" ? Math.max(0, cur < 0 ? 0 : cur - 1) : e.key === "Home" ? 0 : e.key === "End" ? n - 1 : null;
    if (next === null) return;
    e.preventDefault();
    setIdx(next);
    setAnnounce(text(next)); // announced on key use only, never on pointer moves
  };
  const text = (i: number) => `${clock(times[i]!)} UTC${base[i]?.partial ? " (still filling)" : ""}: ` + visible.map((s) => `${s.label} ${fmt(unit, s.points[i]?.v ?? null)}`).join(" · ");
  const onPointer = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!n) return;
    const r = e.currentTarget.getBoundingClientRect();
    const t = t0 + ((e.clientX - r.left) / r.width) * (t1 - t0);
    let best = 0;
    for (let i = 1; i < n; i++) if (Math.abs(times[i]! - t) < Math.abs(times[best]! - t)) best = i;
    setIdx(best);
  };
  const ends = endLabels(visible.map((s) => {
    const lastV = [...s.points].reverse().find((p) => p.v !== null)?.v ?? null;
    return { id: s.id, label: s.label, pct: lastV === null ? null : y(lastV) };
  }));
  const readout = idx === null ? "Use left and right arrow keys, or point, to read each bucket." : text(idx);

  return (
    <figure className="m-0" data-testid={`chart.${name}`}>
      <figcaption className="mb-2 flex flex-wrap items-baseline justify-between gap-2">
        <span className="font-medium">{title}</span>
        <span className="text-xs text-ink-3">{caption}</span>
      </figcaption>
      <div className="mb-2 flex flex-wrap items-center gap-2 text-sm">
        {series.map((s) => (
          <button key={s.id} type="button" className="btn" aria-pressed={!hidden.has(s.id)}
            onClick={() => setHidden((h) => { const c = new Set(h); if (c.has(s.id)) c.delete(s.id); else c.add(s.id); return c; })}>
            <svg width="22" height="8" aria-hidden="true" className="mr-1 inline"><line x1="0" y1="4" x2="22" y2="4" stroke={s.color} strokeWidth="2" strokeDasharray={s.dash} /></svg>
            {s.label}
          </button>
        ))}
        {scaleControl && (
          <fieldset className="m-0 ml-auto flex items-center gap-3 border-0 p-0 text-sm">
            <legend className="sr-only">Scale</legend>
            <label className="inline-flex items-center gap-1"><input type="radio" name={`${uid}-scale`} checked={!log} onChange={() => setLog(false)} />Linear</label>
            <label className="inline-flex items-center gap-1"><input type="radio" name={`${uid}-scale`} checked={log} onChange={() => setLog(true)} />Log</label>
          </fieldset>
        )}
        <button type="button" className={`btn ${scaleControl ? "" : "ml-auto"}`} aria-pressed={table} onClick={() => setTable((t) => !t)} data-testid={`chart.${name}.toggle`}>
          View as table
        </button>
      </div>
      {table ? (
        <div className="max-h-72 overflow-auto" tabIndex={0} role="region" aria-label={`${title} values`}>
          <table className="data" data-testid={`chart.${name}.table`}>
            <caption className="sr-only">{title}</caption>
            <thead><tr><th scope="col">Bucket start (UTC)</th>{visible.map((s) => <th key={s.id} scope="col" className="num">{s.label}</th>)}</tr></thead>
            <tbody>
              {base.map((p, i) => (
                <tr key={p.t}>
                  <th scope="row" className="font-normal">{clock(p.t)}{p.partial ? " (still filling)" : ""}</th>
                  {visible.map((s) => <td key={s.id} className="num">{fmt(unit, s.points[i]?.v ?? null)}</td>)}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : !hasData ? (
        <p className="rounded-control bg-bench p-4 text-sm text-ink-2" data-state="empty-window">No data points in this window for the selected series.</p>
      ) : (
        <div role="group" tabIndex={0} aria-label={`${title}. Chart; use arrow keys to step through buckets.`} aria-describedby={`${uid}-readout`} onKeyDown={onKey}
          onPointerMove={onPointer} onPointerLeave={() => setIdx(null)} className="relative h-[220px] select-none rounded-control pb-7 pl-16 pr-24 pt-2" data-testid={`chart.${name}.plot`}>
          <div className="relative h-full">
            {useLog && <span className="absolute -top-1 right-0 -translate-y-full text-xs text-ink-3">log scale</span>}
            {ticks.map((tv) => (
              <div key={tv} className="absolute inset-x-0 border-t border-rule" style={{ top: `${y(tv)}%` }} aria-hidden="true">
                <span className="absolute right-[calc(100%+6px)] -translate-y-1/2 whitespace-nowrap text-xs text-ink-3">{fmt(unit, tv)}</span>
              </div>
            ))}
            {[0, 1 / 3, 2 / 3, 1].map((f) => (
              <span key={f} aria-hidden="true" className={`absolute top-[calc(100%+6px)] whitespace-nowrap text-xs text-ink-3 ${f > 0 && f < 1 ? "max-md:hidden" : ""}`}
                style={{ left: `${f * 100}%`, transform: f === 0 ? undefined : f === 1 ? "translateX(-100%)" : "translateX(-50%)" }}>{clock(t0 + f * (t1 - t0))}</span>
            ))}
            {last?.partial && (
              <div data-testid={`chart.${name}.partial`} aria-hidden="true" className="absolute inset-y-0 opacity-60"
                style={{ left: `${x(last.t)}%`, width: `max(2px, ${x(last.t + bucketSeconds * 1000) - x(last.t)}%)`, backgroundImage: "repeating-linear-gradient(45deg, var(--tf-edge) 0 1.5px, transparent 1.5px 6px)" }} />
            )}
            <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-0 h-full w-full overflow-visible" aria-hidden="true">
              {visible.map((s) => (
                <g key={s.id} stroke={s.color} fill="none" strokeWidth="2" strokeDasharray={s.dash} vectorEffect="non-scaling-stroke">
                  {segments(s.points).map((seg) =>
                    seg.length === 1
                      ? <line key={seg[0]!.t} x1={x(seg[0]!.t)} x2={x(seg[0]!.t)} y1={y(seg[0]!.v!)} y2={y(seg[0]!.v!)} strokeWidth="6" strokeLinecap="round" strokeDasharray="none" vectorEffect="non-scaling-stroke" />
                      : <polyline key={seg[0]!.t} vectorEffect="non-scaling-stroke" points={seg.map((p) => `${x(p.t)},${y(p.v!)}`).join(" ")} />)}
                </g>
              ))}
            </svg>
            {ends.map((l) => (
              <span key={l.id} aria-hidden="true" className="absolute left-[calc(100%+8px)] -translate-y-1/2 whitespace-nowrap text-xs font-medium text-ink" style={{ top: `${l.pct}%` }}>{l.label.replace("(previous period)", "prev.") /* the gutter is 88 px; the legend has the full name */}</span>
            ))}
            {idx !== null && times[idx] !== undefined && (
              <div aria-hidden="true" className="tf-mark absolute inset-y-0 w-px bg-ink" style={{ left: `${x(times[idx]!)}%` }} />
            )}
          </div>
        </div>
      )}
      <p id={`${uid}-readout`} className="mt-2 min-h-5 text-sm text-ink-2" data-testid={`chart.${name}.readout`}>{table ? "" : readout}</p>
      <p aria-live="polite" className="sr-only">{table ? "" : announce}</p>
    </figure>
  );
}
