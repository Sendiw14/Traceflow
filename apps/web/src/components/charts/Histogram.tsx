"use client";

import { useId, useState } from "react";
import { formatCount } from "@/lib/format";
import { formatDuration } from "@/lib/time/nanos";

export interface Bin { lower: string; upper: string | null; count: number }

const label = (b: Bin) => (b.upper === null ? `≥ ${formatDuration(b.lower)}` : `${formatDuration(b.lower)} – ${formatDuration(b.upper)}`);

/** Latency distribution (spec §13, D-07): bars and labels are HTML, labels at 12 px at any width. */
export function Histogram({ bins, title, caption }: { bins: Bin[]; title: string; caption: string }) {
  const uid = useId();
  const [table, setTable] = useState(false);
  const [idx, setIdx] = useState<number | null>(null);
  const max = Math.max(1, ...bins.map((b) => b.count));
  const onKey = (e: React.KeyboardEvent) => {
    const cur = idx ?? -1;
    const next = e.key === "ArrowRight" ? Math.min(bins.length - 1, cur + 1) : e.key === "ArrowLeft" ? Math.max(0, cur < 0 ? 0 : cur - 1) : e.key === "Home" ? 0 : e.key === "End" ? bins.length - 1 : null;
    if (next === null) return;
    e.preventDefault();
    setIdx(next);
  };
  return (
    <figure className="m-0" data-testid="chart.histogram">
      <figcaption className="mb-2 flex flex-wrap items-baseline justify-between gap-2"><span className="font-medium">{title}</span><span className="text-xs text-ink-3">{caption}</span></figcaption>
      <p className="mb-2"><button type="button" className="btn" aria-pressed={table} onClick={() => setTable((t) => !t)} data-testid="chart.histogram.toggle">View as table</button></p>
      {table ? (
        <div className="max-h-72 overflow-auto" tabIndex={0} role="region" aria-label={`${title} values`}>
          <table className="data" data-testid="chart.histogram.table"><caption className="sr-only">{title}</caption>
            <thead><tr><th scope="col">Duration range</th><th scope="col" className="num">Count</th></tr></thead>
            <tbody>{bins.map((b) => <tr key={b.lower}><th scope="row" className="font-normal">{label(b)}</th><td className="num">{formatCount(b.count)}</td></tr>)}</tbody>
          </table>
        </div>
      ) : (
        <div role="group" tabIndex={0} aria-label={`${title}. Histogram; use arrow keys to step through duration ranges.`} aria-describedby={`${uid}-r`} onKeyDown={onKey} data-testid="chart.histogram.plot">
          <div className="relative h-[180px] pb-6" aria-hidden="true">
            <div className="flex h-full items-end gap-[2px] border-b border-edge">
              {bins.map((b, i) => (
                <div key={b.lower} className={`tf-mark min-w-0 flex-1 rounded-t-bar ${idx === i ? "bg-ink" : "bg-ink-2"}`} style={{ height: `${(b.count / max) * 100}%` }} />
              ))}
            </div>
            <span className="absolute bottom-0 left-0 text-xs text-ink-3">{formatDuration(bins[0]?.lower ?? "0")}</span>
            <span className="absolute bottom-0 right-0 text-xs text-ink-3">{bins.length ? `≥ ${formatDuration(bins[bins.length - 1]!.lower)}` : ""}</span>
          </div>
        </div>
      )}
      <p id={`${uid}-r`} aria-live="polite" className="mt-2 min-h-5 text-sm text-ink-2" data-testid="chart.histogram.readout">
        {table ? "" : idx === null ? "Use left and right arrow keys to read each range." : `${label(bins[idx]!)}: ${formatCount(bins[idx]!.count)} requests`}
      </p>
    </figure>
  );
}
