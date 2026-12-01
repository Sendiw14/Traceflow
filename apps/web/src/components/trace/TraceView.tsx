"use client";

import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState, useTransition } from "react";
import { Icon } from "@/components/icons/Icon";
import { SortableTable, type Column } from "@/components/SortableTable";
import { Badge, Notice } from "@/components/ui";
import { formatCount } from "@/lib/format";
import type { Schemas } from "@/lib/server/data";
import { buildTree, computeAxis, errorSpanIds, flatten, ORPHAN_GROUP, parentIds, type Axis, type SpanT } from "@/lib/trace-tree";
import { formatDuration } from "@/lib/time/nanos";
import { FULL, windowNs, type Win } from "@/lib/trace-zoom";
import { useMedia } from "@/lib/use-media";
import { OverviewStrip } from "./OverviewStrip";
import { SpanInspector } from "./SpanInspector";
import { TraceRows } from "./TraceRows";

type View = "waterfall" | "tree" | "table";
const LARGE = 5000;

/**
 * Trace views (redesign spec §12.9): waterfall, tree and table of the same spans; overview strip with a local
 * time window; playhead at the selected span. Selecting a visible row never moves the axis, scroll or row order;
 * explicit jumps ("Next error span", `span=` links) may bring their row into view. Inspector: side column from
 * 1320 px, below the views from 768 px, a bottom sheet under 768 px.
 */
export function TraceView({ traceBase, traceId, spans, resources, scopes, detail, initialSpan, generatedAt, lastReceivedAt }: {
  traceBase: string; traceId: string; spans: SpanT[]; resources: Schemas["Resource"][]; scopes: Schemas["InstrumentationScope"][];
  detail: "full" | "lite"; initialSpan: string | null; generatedAt: string; lastReceivedAt: string | null;
}) {
  const router = useRouter();
  const [, startRefresh] = useTransition();
  const roots = useMemo(() => buildTree(spans), [spans]);
  const byId = useMemo(() => new Map(spans.map((s) => [s.span_id, s])), [spans]);
  const large = spans.length > LARGE;
  const phone = useMedia("(max-width: 767px)");
  const wide = useMedia("(min-width: 1320px)");

  const [view, setView] = useState<View>(large ? "tree" : "waterfall");
  const [expanded, setExpanded] = useState<Set<string>>(() => {
    const base = large ? new Set<string>() : parentIds(roots);
    let cur = initialSpan ? byId.get(initialSpan) : undefined; // deep link: make the selected span visible
    while (cur?.parent_span_id) { base.add(cur.parent_span_id); cur = byId.get(cur.parent_span_id); }
    if (initialSpan && byId.get(initialSpan) && !byId.get(initialSpan)!.parent_present) base.add(ORPHAN_GROUP);
    return base;
  });
  const [selected, setSelected] = useState<string | null>(initialSpan && byId.has(initialSpan) ? initialSpan : null);
  const [focusId, setFocusId] = useState<string | null>(selected);
  const [frozen, setFrozen] = useState<Axis | null>(null);
  const [win, setWin] = useState<Win>(FULL);
  const [sheet, setSheet] = useState(false);
  const pendingFocus = useRef<string | null>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const sheetRef = useRef<HTMLDialogElement>(null);

  const rows = useMemo(() => flatten(roots, expanded), [roots, expanded]);
  const axis = frozen ?? computeAxis(spans);
  const winNs = windowNs(axis, win);
  const errors = useMemo(() => errorSpanIds(spans), [spans]);
  const tabStop = rows.some((r) => r.node.id === focusId) ? focusId : rows[0]?.node.id ?? null;

  // Late arrivals: say how many spans arrived since the previous render of this trace.
  const [prevCount, setPrevCount] = useState(spans.length);
  const [added, setAdded] = useState(0);
  if (prevCount !== spans.length) { setAdded(spans.length - prevCount); setPrevCount(spans.length); }

  const recent = lastReceivedAt !== null && BigInt(generatedAt) - BigInt(lastReceivedAt) < 60_000_000_000n;
  useEffect(() => {
    if (!recent) return;
    const id = setInterval(() => { if (!document.hidden) startRefresh(() => router.refresh()); }, 10_000);
    return () => clearInterval(id);
  }, [recent, router]);

  useEffect(() => {
    const id = pendingFocus.current;
    if (!id) return;
    pendingFocus.current = null;
    listRef.current?.querySelector<HTMLElement>(`[data-id="${CSS.escape(id)}"]`)?.focus();
  });

  useEffect(() => {
    const d = sheetRef.current;
    if (!d) return;
    if (sheet && phone && selected && !d.open) d.showModal();
    if ((!sheet || !phone || !selected) && d.open) d.close();
  }, [sheet, phone, selected]);

  const select = useCallback((id: string | null) => {
    setSelected(id);
    setFrozen(id === null ? null : (a) => a ?? computeAxis(spans)); // the axis never rescales while a span is selected
    const u = new URL(window.location.href);
    if (id && id !== ORPHAN_GROUP) u.searchParams.set("span", id); else u.searchParams.delete("span");
    window.history.replaceState(null, "", u);
  }, [spans]);

  const moveFocus = (id: string | null) => { if (id) { pendingFocus.current = id; setFocusId(id); } };
  const toggle = (id: string, open: boolean) => setExpanded((e) => { const c = new Set(e); if (open) c.add(id); else c.delete(id); return c; });

  const onKey = (e: React.KeyboardEvent, idx: number) => {
    const row = rows[idx]!;
    const id = row.node.id;
    switch (e.key) {
      case "ArrowDown": moveFocus(rows[Math.min(rows.length - 1, idx + 1)]?.node.id ?? null); break;
      case "ArrowUp": moveFocus(rows[Math.max(0, idx - 1)]?.node.id ?? null); break;
      case "Home": moveFocus(rows[0]?.node.id ?? null); break;
      case "End": moveFocus(rows[rows.length - 1]?.node.id ?? null); break;
      case "ArrowRight":
        if (row.hasChildren && !row.expanded) toggle(id, true);
        else if (row.hasChildren) moveFocus(rows[idx + 1]?.node.id ?? null);
        break;
      case "ArrowLeft":
        if (row.hasChildren && row.expanded) toggle(id, false);
        else if (row.parentId) moveFocus(row.parentId);
        break;
      case "Enter": case " ":
        if (row.node.span) select(id); else toggle(id, !row.expanded);
        break;
      case "Escape": if (selected) { const s = selected; select(null); moveFocus(s); } else return; break;
      default: return;
    }
    e.preventDefault();
  };

  const onRow = (i: number) => {
    const r = rows[i]!;
    moveFocus(r.node.id);
    if (r.node.span) { select(r.node.id); if (phone) setSheet(true); } else toggle(r.node.id, !r.expanded);
  };

  const jumpError = () => {
    if (errors.length === 0) return;
    const i = selected ? errors.indexOf(selected) : -1;
    const next = errors[(i + 1) % errors.length]!;
    const open = new Set(expanded);
    let cur = byId.get(next);
    while (cur?.parent_span_id) { open.add(cur.parent_span_id); cur = byId.get(cur.parent_span_id); }
    if (!byId.get(next)!.parent_present) open.add(ORPHAN_GROUP);
    setExpanded(open);
    select(next); // on phones the sheet stays closed so repeated use is not interrupted
    if (view === "table") return;
    moveFocus(next);
  };

  const closeSheet = () => { setSheet(false); if (selected) moveFocus(selected); };
  const selSpan = selected ? byId.get(selected) ?? null : null;
  const fullSpan = detail === "full" ? selSpan : null;
  const outside = selSpan && BigInt(selSpan.duration_nano) >= 0n && (BigInt(selSpan.end_unix_nano) < winNs.start || BigInt(selSpan.start_unix_nano) > winNs.end);
  const showSpan = () => {
    if (!selSpan) return;
    const range = Number(axis.end - axis.start) || 1, w = win.to - win.from;
    const c = (Number(BigInt(selSpan.start_unix_nano) - axis.start) + Number(BigInt(selSpan.duration_nano)) / 2) / range;
    setWin({ from: Math.max(0, Math.min(1 - w, c - w / 2)), to: Math.max(w, Math.min(1, c + w / 2)) });
  };

  const tableCols: Column<SpanT>[] = [
    { id: "name", header: "Span", sort: (s) => s.name, cell: (s) => <button type="button" className="cursor-pointer border-0 bg-transparent p-0 text-left text-ink underline" onClick={() => { select(s.span_id); if (phone) setSheet(true); }} aria-label={`Inspect span ${s.name}`}>{s.name}</button> },
    { id: "svc", header: "Service", sort: (s) => s.service_name, cell: (s) => s.service_name },
    { id: "kind", header: "Kind", sort: (s) => s.kind, cell: (s) => s.kind },
    { id: "start", header: "Start offset", align: "num", sort: (s) => BigInt(s.start_unix_nano), cell: (s) => formatDuration(BigInt(s.start_unix_nano) - axis.start) },
    { id: "dur", header: "Duration", align: "num", sort: (s) => BigInt(s.duration_nano), cell: (s) => (BigInt(s.duration_nano) < 0n ? <Badge tone="warn">clock skew</Badge> : formatDuration(s.duration_nano)) },
    { id: "status", header: "Status", sort: (s) => s.status.code, cell: (s) => (s.status.code === "error" ? <Badge tone="error">error</Badge> : s.status.code) },
  ];

  const inspector = (
    <SpanInspector traceBase={traceBase} traceId={traceId} selected={selected} liteSpan={selSpan} fullSpan={fullSpan} resources={resources} scopes={scopes}
      onClose={() => { if (phone && sheet) { closeSheet(); return; } const s = selected; select(null); moveFocus(s); }} />
  );

  return (
    <div data-testid="trace.body">
      {added > 0 && <p role="status" className="mb-2 text-sm text-ink-2" data-testid="trace.updated">Trace updated · +{added} span{added === 1 ? "" : "s"}</p>}
      {detail === "lite" && <p className="mb-2 text-sm text-ink-3" data-testid="trace.lite-note">Large trace ({formatCount(spans.length)} spans): span details load when you select a span.</p>}
      {large && <Notice testId="trace.large">Large trace ({formatCount(spans.length)} spans). The tree opens collapsed; expand nodes to explore.</Notice>}

      {view !== "table" && <OverviewStrip rows={rows} axis={axis} win={win} onWin={setWin} />}

      <div className="mb-3 flex flex-wrap items-center gap-2">
        <div role="group" aria-label="Trace view" className="flex gap-1">
          {(["waterfall", "tree", "table"] as const).map((v) => (
            <button key={v} type="button" className="btn" aria-pressed={view === v} onClick={() => setView(v)} data-testid={`trace.view.${v}`}>{v[0]!.toUpperCase() + v.slice(1)}</button>
          ))}
        </div>
        <button type="button" className="btn inline-flex items-center gap-1" onClick={jumpError} disabled={errors.length === 0} data-testid="trace.next-error">
          {errors.length > 0 && <Icon name="error" size={16} className="text-fault" />}{errors.length === 0 ? "No error spans" : `Next error span (${errors.length})`}
        </button>
        {view !== "table" && (
          <>
            <button type="button" className="btn inline-flex items-center gap-1" onClick={() => setExpanded(parentIds(roots))}><Icon name="expand-all" size={16} />Expand all</button>
            <button type="button" className="btn inline-flex items-center gap-1" onClick={() => setExpanded(new Set())}><Icon name="collapse-all" size={16} />Collapse all</button>
          </>
        )}
        {outside && <button type="button" className="btn" onClick={showSpan} data-testid="trace.show-span">Show this span</button>}
        {selected && !phone && !wide && <button type="button" className="btn" onClick={() => document.getElementById("inspector-h")?.focus()}>Go to span details</button>}
        {selected && phone && <button type="button" className="btn btn-primary" onClick={() => setSheet(true)}>Details</button>}
      </div>

      <div className="grid gap-4 min-[1320px]:grid-cols-[minmax(0,1fr)_380px]">
        <div className="min-w-0">
          {view === "table" ? (
            <SortableTable caption="Spans" columns={tableCols} rows={spans} rowKey={(s) => s.span_id} testId="trace.table" rowTestId="trace.table.row" />
          ) : (
            <TraceRows ref={listRef} maxTicks={phone ? 3 : wide ? 6 : 4} rows={rows} view={view} traceId={traceId} traceStart={axis.start} win={winNs} selected={selected} tabStop={tabStop} onKey={onKey} onRow={onRow} />
          )}
        </div>
        {!phone && inspector}
      </div>
      {phone && (
        <dialog ref={sheetRef} aria-label="Span details" onCancel={(e) => { e.preventDefault(); closeSheet(); }} onClose={() => sheet && closeSheet()}
          className="fixed inset-x-0 bottom-0 top-auto m-0 max-h-[85dvh] w-full max-w-none overflow-y-auto rounded-t-[10px] border border-rule bg-paper p-0 pb-[env(safe-area-inset-bottom)] shadow-[var(--tf-shadow-overlay)] backdrop:bg-ink/30">
          {inspector}
        </dialog>
      )}
    </div>
  );
}
