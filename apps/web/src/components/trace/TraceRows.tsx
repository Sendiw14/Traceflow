"use client";

import { forwardRef } from "react";
import { Icon } from "@/components/icons/Icon";
import { formatCount } from "@/lib/format";
import { serviceColorVar } from "@/lib/service-color";
import type { Row } from "@/lib/trace-tree";
import { formatDuration } from "@/lib/time/nanos";
import { placeBar, ticks } from "@/lib/trace-zoom";

type Props = {
  maxTicks: number;
  rows: Row[]; view: "waterfall" | "tree"; traceId: string; traceStart: bigint; win: { start: bigint; end: bigint };
  selected: string | null; tabStop: string | null; onKey: (e: React.KeyboardEvent, i: number) => void; onRow: (i: number) => void;
};
const COLS = "md:grid-cols-[minmax(180px,34%)_minmax(0,1fr)]";
const dur = (ns: string) => (BigInt(ns) < 0n ? "clock skew" : formatDuration(ns));

/** Waterfall and tree rows: an ARIA tree with roving focus (keyboard contract in contract-inventory B-09). */
export const TraceRows = forwardRef<HTMLDivElement, Props>(function TraceRows({ maxTicks, rows, view, traceId, traceStart, win, selected, tabStop, onKey, onRow }, ref) {
  const wf = view === "waterfall";
  const sel = selected ? rows.find((r) => r.node.id === selected)?.node.span ?? null : null;
  const range = Number(win.end - win.start) || 1;
  const pct = (t: bigint) => (Number(t - win.start) / range) * 100;
  const playhead = sel && BigInt(sel.duration_nano) >= 0n ? BigInt(sel.start_unix_nano) : null;
  const headPct = playhead !== null && playhead >= win.start && playhead <= win.end ? pct(playhead) : null;
  return (
    <div className="relative">
      {wf && (
        <div className={`sticky top-0 z-[var(--tf-z-sticky)] grid gap-x-2 border-b border-edge bg-paper px-1 py-1 text-xs text-ink-3 ${COLS}`} aria-hidden="true">
          <span className="max-md:hidden">Span</span>
          <span className="relative h-6">
            {ticks(traceStart, win.start, win.end, maxTicks).filter((o) => pct(traceStart + o) <= 90).map((o) => ( // no label crammed against the right edge
              <span key={String(o)} className="absolute top-0 whitespace-nowrap border-l border-edge pl-1" style={{ left: `${pct(traceStart + o)}%` }}>{formatDuration(o)}</span>
            ))}
            {headPct !== null && (
              <span className="absolute top-0 whitespace-nowrap rounded-bar border border-ink bg-tape px-1 font-semibold text-ink" data-testid="trace.playhead"
                style={{ left: `${headPct}%`, transform: headPct > 70 ? "translateX(-100%)" : undefined }}>+{formatDuration(playhead! - traceStart)}</span>
            )}
          </span>
        </div>
      )}
      <div ref={ref} role="tree" aria-label={`Spans of trace ${traceId}`} data-testid={wf ? "trace.waterfall" : "trace.tree"}>
        {rows.map((r, i) => {
          const n = r.node, s = n.span, isSel = selected === n.id, err = s?.status.code === "error";
          const bar = wf && s && BigInt(s.duration_nano) >= 0n ? placeBar(BigInt(s.start_unix_nano), BigInt(s.end_unix_nano), win) : null;
          const name = s ? s.name : "Parent span not received";
          const took = s ? dur(s.duration_nano) : "", colour = s ? serviceColorVar(s.service_name) : ""; // once per row: 5,000 rows render together
          return (
            <div key={n.id} role="treeitem" aria-level={r.depth} aria-selected={isSel} aria-expanded={r.hasChildren ? r.expanded : undefined}
              tabIndex={tabStop === n.id ? 0 : -1} data-id={n.id} data-testid={wf ? "trace.waterfall.row" : "trace.tree.node"} data-error={err ? "true" : undefined}
              onKeyDown={(e) => onKey(e, i)} onClick={() => onRow(i)}
              className={`grid cursor-pointer items-center gap-x-2 rounded-bar px-1 py-1 ${wf ? COLS : "grid-cols-[minmax(0,1fr)_auto]"} ${isSel ? "bg-wash outline outline-2 -outline-offset-2 outline-ink" : "hover:bg-bench"}`}>
              <span className="flex min-w-0 items-center gap-1.5" style={{ paddingLeft: `${(r.depth - 1) * 14}px` }}>
                <span className="w-4 shrink-0 text-ink-3">{r.hasChildren && <Icon name="chevron" size={16} style={{ transform: r.expanded ? "rotate(90deg)" : undefined }} />}</span>
                {s ? <span className="tf-mark h-4 w-1 shrink-0 rounded-bar" style={{ background: colour }} aria-hidden="true" />
                  : <Icon name="break" size={16} className="shrink-0" />}
                {err && <><Icon name="error" size={16} className="shrink-0 text-fault" /><span className="sr-only">error</span></>}
                <span className={`min-w-0 truncate text-sm ${s ? "" : "italic"}`}><bdi>{name}</bdi>{!s && ` (${n.children.length})`}</span>
                {s && <span className="min-w-0 max-w-[45%] shrink-[2] truncate text-xs text-ink-3"><bdi>{s.service_name}</bdi></span>}
                {s && wf && <span className="ml-auto shrink-0 text-xs md:sr-only">{took}</span>}
              </span>
              {wf ? (
                <span className="relative h-5 max-md:mt-1 max-md:h-3" aria-hidden="true">
                  {s && BigInt(s.duration_nano) < 0n && <span className="absolute left-0 top-0.5 text-xs text-ink-2">clock skew: not on the time axis</span>}
                  {bar?.outside && <span className="absolute left-0 top-0.5 text-xs text-ink-3">outside the shown window</span>}
                  {bar && !bar.outside && s && (
                    <>
                      <span data-testid="trace.waterfall.bar" className={`tf-mark absolute top-0.5 h-4 rounded-bar max-md:top-0 max-md:h-3 ${err ? "bg-fault" : ""} ${bar.clipStart ? "rounded-l-none border-l-2 border-dashed border-ink" : ""} ${bar.clipEnd ? "rounded-r-none border-r-2 border-dashed border-ink" : ""}`}
                        style={{ left: `${bar.leftPct}%`, width: `max(2px, ${bar.widthPct}%)`, background: err ? undefined : colour, boxShadow: err ? `inset 4px 0 0 ${colour}` : undefined }} />
                      <span className={`absolute top-0.5 whitespace-nowrap text-xs leading-4 max-md:hidden ${bar.label === "inside" ? "font-medium text-paper" : "text-ink-2"}`}
                        style={bar.label === "inside" ? { left: `calc(${bar.leftPct}% + 8px)` } : bar.label === "after" ? { left: `calc(${bar.leftPct + bar.widthPct}% + 6px)` } : { right: `calc(${100 - bar.leftPct}% + 6px)` }}>{took}</span>
                    </>
                  )}
                </span>
              ) : (
                <span className="text-xs text-ink-3">{s ? `${took} · ${formatCount(s.event_count)} events` : ""}</span>
              )}
            </div>
          );
        })}
      </div>
      {wf && headPct !== null && (
        <div className={`pointer-events-none absolute inset-0 grid gap-x-2 px-1 max-md:hidden ${COLS}`} aria-hidden="true">
          <span />
          <span className="relative"><span className="tf-mark absolute inset-y-0 w-px bg-ink" style={{ left: `${headPct}%` }} /></span>
        </div>
      )}
    </div>
  );
});
