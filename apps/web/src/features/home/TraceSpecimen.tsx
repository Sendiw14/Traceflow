"use client";

import { useLayoutEffect, useRef, useState } from "react";
import { TraceRows } from "@/components/trace/TraceRows";
import { Notice } from "@/components/ui";
import { DEMO_TRACES, type Scenario } from "@/content/demo-traces";
import { demoSpans } from "@/features/solid-time/demo";
import { buildTree, computeAxis, flatten, parentIds, treeKey } from "@/lib/trace-tree";
import { formatDuration } from "@/lib/time/nanos";
import { useMedia } from "@/lib/use-media";

const VIEWS = ["waterfall", "tree", "table"] as const;

/** The product's own trace rows on a captured trace. Local state only: no URL writes, no server calls, no app links. */
export function TraceSpecimen({ scenario, compact = false }: { scenario: Scenario; compact?: boolean }) {
  const [spans] = useState(() => demoSpans(DEMO_TRACES[scenario]));
  const roots = buildTree(spans), axis = computeAxis(spans);
  const [expanded, setExpanded] = useState(() => parentIds(roots));
  const [view, setView] = useState<(typeof VIEWS)[number]>("waterfall");
  const [selected, setSelected] = useState<string | null>(null);
  const [focus, setFocus] = useState<string | null>(null);
  const moved = useRef(false), list = useRef<HTMLDivElement>(null);
  const phone = useMedia("(max-width: 767px)");
  const rows = flatten(roots, expanded), sel = spans.find((s) => s.span_id === selected);
  const starts = (s: { start_unix_nano: string }) => formatDuration(BigInt(s.start_unix_nano) - axis.start);

  useLayoutEffect(() => { // roving focus follows the keyboard
    if (moved.current) list.current?.querySelector<HTMLElement>(`[data-id="${focus}"]`)?.focus();
    moved.current = false;
  });
  const toggle = (id: string, open: boolean) => setExpanded((x) => { const n = new Set(x); if (open) n.add(id); else n.delete(id); return n; });
  const activate = (i: number) => {
    const r = rows[i]!;
    setFocus(r.node.id);
    if (r.node.span) setSelected(selected === r.node.id ? null : r.node.id); else toggle(r.node.id, !r.expanded);
  };
  const onKey = (e: React.KeyboardEvent, i: number) => {
    const a = treeKey(e.key, rows, i);
    if (!a || (a.clear && !selected)) return;
    e.preventDefault();
    if (a.focus) { moved.current = true; setFocus(a.focus); }
    if (a.toggle) toggle(a.toggle.id, a.toggle.open);
    if (a.activate) activate(i);
    if (a.clear) setSelected(null);
  };

  return (
    <div className={`min-w-0 [&_.sticky]:static ${compact ? "[&_.sticky]:bg-transparent" : "mt-6 border-t-2 border-ink pt-4"}`} data-testid={`home.specimen.${scenario}`}>
      {!compact && (
        <div role="group" aria-label="View of this trace" className="mb-3 flex gap-2 noscript:hidden">
          {VIEWS.map((v) => <button key={v} type="button" className="btn capitalize" aria-pressed={view === v} onClick={() => setView(v)}>{v}</button>)}
        </div>
      )}
      {compact && <Notice>1 span points to a parent that was not received. No parent is drawn or inferred.</Notice>}
      {view === "table" ? (
        <div className="overflow-x-auto">
          <table className="data">
            <caption>Spans of the captured {scenario} trace</caption>
            <thead><tr><th scope="col">Span</th><th scope="col">Service</th><th scope="col">Kind</th><th scope="col">Status</th><th scope="col" className="num">Starts at</th><th scope="col" className="num">Duration</th></tr></thead>
            <tbody>{spans.map((s) => <tr key={s.span_id}><th scope="row">{s.name}</th><td>{s.service_name}</td><td>{s.kind}</td><td>{s.status.code}</td><td className="num">{starts(s)}</td><td className="num">{formatDuration(s.duration_nano)}</td></tr>)}</tbody>
          </table>
        </div>
      ) : (
        <TraceRows ref={list} maxTicks={phone ? 3 : 6} rows={rows} view={view} traceId={`${scenario} (demo)`} traceStart={axis.start} win={axis} selected={selected}
          tabStop={rows.some((r) => r.node.id === focus) ? focus : rows[0]!.node.id} onKey={onKey} onRow={activate} />
      )}
      {!compact && (
        <p role="status" className="m-0 mt-3 min-h-12 text-sm text-ink-2 sm:min-h-6">
          {sel ? <><b>{sel.service_name}</b> {sel.name}: {sel.kind} span, starts at {starts(sel)}, lasts {formatDuration(sel.duration_nano)}, status {sel.status.code}.</> : "Select a span to read its kind, timing and status."}
        </p>
      )}
    </div>
  );
}
