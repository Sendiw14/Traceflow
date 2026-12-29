"use client";

import Link from "next/link";
import { useMemo, useRef, useState } from "react";
import { EdgeTable } from "@/components/EdgeTable";
import { Icon } from "@/components/icons/Icon";
import { edgeEvidenceText, edgeKey, edgesOf } from "@/lib/edges";
import { formatCount, formatFraction, shortId } from "@/lib/format";
import { edgeWidth, layoutGraph, nearest, NODE_H, NODE_W, volumeBucket, type Dir } from "@/lib/graph-layout";
import type { Schemas } from "@/lib/server/data";
import { serviceColorVar } from "@/lib/service-color";

type S = Schemas["ServiceSummary"];
type E = Schemas["DependencyEdge"];
const LARGE = 50;
const PAD = 24;
const VIEW_H = 420;

/**
 * Service map (redesign spec §12.12, D-10). Plates are HTML (text stays 13 px at every zoom; real listbox options);
 * edges are an SVG underneath. Width follows trace count on a log scale; errors are a thin dashed fault overlay with
 * the count in the legend and details. The edge table is always present and is the primary alternative.
 */
export function MapView({ nodes, edges }: { nodes: S[]; edges: E[] }) {
  const layout = useMemo(() => layoutGraph(nodes.map((n) => n.service_name), edges), [nodes, edges]);
  const byName = useMemo(() => new Map(nodes.map((n) => [n.service_name, n])), [nodes]);
  const [selNode, setSelNode] = useState<string | null>(null);
  const [selEdge, setSelEdge] = useState<string | null>(null);
  const [focus, setFocus] = useState<string | null>(layout.nodes[0]?.id ?? null);
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [showGraph, setShowGraph] = useState(nodes.length <= LARGE);
  const [mobileGraph, setMobileGraph] = useState(false);
  const view = useRef<HTMLDivElement>(null);
  const detailsH = useRef<HTMLHeadingElement>(null);
  const origin = useRef<HTMLElement | null>(null);

  const reset = () => { setZoom(1); setPan({ x: 0, y: 0 }); };
  const fit = () => {
    const w = view.current?.clientWidth ?? 800;
    const z = Math.min(4, Math.max(0.25, Math.min((w - PAD * 2) / Math.max(layout.width, 1), (VIEW_H - PAD * 2) / Math.max(layout.height, 1))));
    setZoom(+z.toFixed(3)); setPan({ x: 0, y: 0 });
  };
  const zoomBy = (f: number) => setZoom((z) => Math.min(4, Math.max(0.25, +(z * f).toFixed(3))));
  const panBy = (dx: number, dy: number) => setPan((p) => ({ x: p.x + dx, y: p.y + dy }));
  const selectNode = (id: string | null) => { setSelNode(id); setSelEdge(null); };
  const clear = () => {
    setSelNode(null); setSelEdge(null);
    origin.current?.focus(); origin.current = null; // focus returns to the row or graph the selection came from
  };
  const fromTable = (key: string) => {
    origin.current = document.activeElement as HTMLElement | null;
    setSelEdge(key); setSelNode(null);
    requestAnimationFrame(() => detailsH.current?.focus()); // evidence links are next, not 18 Shift+Tabs away (D-10)
  };

  // Screen position of a node's centre. Plates scale with zoom; below 70 % they become compact tabs whose names stay
  // in the accessible text (and show beside the focused plate), so no text ever renders under 12 px.
  const compact = zoom < 0.7;
  const pw = NODE_W * zoom, ph = Math.max(14, NODE_H * zoom);
  const pos = (id: string) => { const n = layout.byId.get(id)!; return { x: PAD + pan.x + (n.x + NODE_W / 2) * zoom, y: PAD + pan.y + (n.y + NODE_H / 2) * zoom }; };

  const onKey = (e: React.KeyboardEvent) => {
    const dirs: Record<string, Dir> = { ArrowRight: "right", ArrowLeft: "left", ArrowUp: "up", ArrowDown: "down" };
    const cur = focus ? layout.byId.get(focus) : undefined;
    if (dirs[e.key] && cur) {
      const n = nearest(layout.nodes, cur, dirs[e.key]!);
      if (n) {
        setFocus(n.id);
        // Keep the focused plate in view (focus is never off screen): shift the view just enough.
        const vw = view.current?.clientWidth ?? 800, p = pos(n.id), m = pw / 2 + PAD;
        const dx = p.x < m ? m - p.x : p.x > vw - m ? vw - m - p.x : 0;
        const dy = p.y < ph / 2 + PAD ? ph / 2 + PAD - p.y : p.y > VIEW_H - ph / 2 - PAD ? VIEW_H - ph / 2 - PAD - p.y : 0;
        if (dx || dy) panBy(dx, dy);
      }
    }
    else if (e.key === "Enter" && focus) { origin.current = e.currentTarget as HTMLElement; selectNode(focus); }
    else if (e.key === "Escape") { setSelNode(null); setSelEdge(null); }
    else if (e.key === "+" || e.key === "=") zoomBy(1.25);
    else if (e.key === "-") zoomBy(0.8);
    else if (e.key === "0") reset();
    else return;
    e.preventDefault();
  };

  const edge = selEdge ? edges.find((x) => edgeKey(x) === selEdge) ?? null : null;
  const node = selNode ? byName.get(selNode) ?? null : null;
  const hit = node ? edgesOf(node.service_name, edges) : null;
  const idx = (id: string) => `map-node-${layout.nodes.findIndex((n) => n.id === id)}`;
  const errorEdges = edges.filter((e) => (e.evidence.error_pairs ?? 0) > 0).length;

  return (
    <div data-testid="map.body" id="results" tabIndex={-1}>
      {!showGraph && (
        <p role="status" className="mb-3 border-l-4 border-ink bg-bench px-3 py-2 text-sm" data-testid="map.large">
          {nodes.length} services: showing the table first. <button type="button" className="btn ml-2" onClick={() => setShowGraph(true)}>Show graph anyway</button>
        </p>
      )}
      {showGraph && (
        <>
          <p className="mb-2 md:hidden"><button type="button" className="btn" aria-pressed={mobileGraph} onClick={() => setMobileGraph((v) => !v)}>{mobileGraph ? "Hide graph" : "Show graph"}</button> <span className="text-sm text-ink-3">The edge table below is the full alternative.</span></p>
          <div className={`${mobileGraph ? "block" : "hidden"} md:block`} data-testid="map.graph-wrap">
            <div className="mb-2 flex flex-wrap items-center gap-1" role="group" aria-label="Graph controls">
              <button type="button" className="btn" onClick={() => zoomBy(0.8)} aria-label="Zoom out" title="Zoom out"><Icon name="zoom-out" size={20} /></button>
              <button type="button" className="btn" onClick={() => zoomBy(1.25)} aria-label="Zoom in" title="Zoom in"><Icon name="zoom-in" size={20} /></button>
              <button type="button" className="btn" onClick={fit}><Icon name="fit" size={16} />Fit</button>
              <button type="button" className="btn" popoverTarget="map-pan"><Icon name="pan" size={16} />Move view</button>
              <div id="map-pan" popover="auto" className="m-0 rounded-overlay border border-rule bg-paper p-2 shadow-[var(--tf-shadow-overlay)] [position-area:bottom]">
                <div className="grid grid-cols-3 gap-1" role="group" aria-label="Move view">
                  <span /><button type="button" className="btn" onClick={() => panBy(0, 60)} aria-label="Move view up" title="Up"><Icon name="chevron" size={16} style={{ transform: "rotate(-90deg)" }} /></button><span />
                  <button type="button" className="btn" onClick={() => panBy(60, 0)} aria-label="Move view left" title="Left"><Icon name="previous" size={16} /></button><span />
                  <button type="button" className="btn" onClick={() => panBy(-60, 0)} aria-label="Move view right" title="Right"><Icon name="next" size={16} /></button>
                  <span /><button type="button" className="btn" onClick={() => panBy(0, -60)} aria-label="Move view down" title="Down"><Icon name="chevron" size={16} style={{ transform: "rotate(90deg)" }} /></button><span />
                </div>
              </div>
              <span className="ml-2 text-sm text-ink-3">Zoom {Math.round(zoom * 100)} %</span>
            </div>
            <div ref={view} role="listbox" tabIndex={0} aria-label="Service dependency graph. Arrow keys move between services, Enter selects, Escape clears, plus and minus zoom, 0 resets."
              aria-activedescendant={focus ? idx(focus) : undefined} onKeyDown={onKey}
              className="relative overflow-hidden rounded-control border border-edge bg-bench" style={{ height: VIEW_H }} data-testid="map.graph">
              <svg aria-hidden="true" className="absolute inset-0 h-full w-full">
                <defs>
                  <marker id="map-arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="8" markerHeight="8" markerUnits="userSpaceOnUse" orient="auto"><path d="M0 0 L10 5 L0 10 z" fill="var(--tf-ink-2)" /></marker>
                </defs>
                {edges.map((e) => {
                  if (!layout.byId.has(e.source) || !layout.byId.has(e.target)) return null;
                  const a = pos(e.source), b = pos(e.target);
                  const x1 = a.x + pw / 2, x2 = b.x - pw / 2 - 2, dx = Math.max(16, Math.abs(x2 - x1) / 2);
                  const d = `M${x1},${a.y} C${x1 + dx},${a.y} ${x2 - dx},${b.y} ${x2},${b.y}`;
                  const key = edgeKey(e), on = selEdge === key, err = (e.evidence.error_pairs ?? 0) > 0;
                  return (
                    <g key={key} data-testid="map.edge" onClick={() => { origin.current = view.current; setSelEdge(key); setSelNode(null); }} className="cursor-pointer" style={{ pointerEvents: "stroke" }}>
                      <path d={d} fill="none" stroke="transparent" strokeWidth={14} />
                      <path d={d} fill="none" stroke={on ? "var(--tf-ink)" : "var(--tf-ink-3)"} strokeWidth={edgeWidth(e.evidence.trace_count) + (on ? 1 : 0)}
                        strokeDasharray={e.evidence.basis === "other_parent_child" ? "6 4" : undefined} markerEnd="url(#map-arrow)" />
                      {err && <path d={d} fill="none" stroke="var(--tf-fault)" strokeWidth={1.5} strokeDasharray="3 4" />}
                    </g>
                  );
                })}
              </svg>
              {layout.nodes.map((n) => {
                const s = byName.get(n.id)!, p = pos(n.id);
                const noServer = s.server.population.sample_count === 0;
                const err = (s.server.error_fraction ?? 0) > 0;
                return (
                  <div key={n.id} id={idx(n.id)} role="option" aria-selected={selNode === n.id} data-testid="map.node"
                    onClick={() => { origin.current = view.current; setFocus(n.id); selectNode(n.id); }}
                    title={compact ? n.id : undefined}
                    className={`absolute flex cursor-pointer flex-col justify-center rounded-control border bg-paper text-[13px] leading-tight ${compact ? "overflow-visible p-0" : "py-1.5 pl-4 pr-3"} ${noServer ? "border-dashed border-edge" : "border-edge"} ${selNode === n.id ? "bg-wash outline outline-2 outline-ink" : ""} ${focus === n.id ? "ring-2 ring-ink ring-offset-2 ring-offset-bench" : ""}`}
                    style={{ left: p.x - pw / 2, top: p.y - ph / 2, width: pw, height: ph, borderWidth: volumeBucket(s.server.request_count), boxShadow: `inset 4px 0 0 ${serviceColorVar(n.id)}` }}>
                    {compact && focus === n.id && <span aria-hidden="true" className="absolute bottom-full left-0 z-[var(--tf-z-popover)] mb-1 whitespace-nowrap rounded-control border border-rule bg-paper px-2 py-0.5 shadow-[var(--tf-shadow-overlay)]"><bdi>{n.id}</bdi></span>}
                    <span className={`flex items-center gap-1 font-semibold ${compact ? "sr-only" : ""}`}><span className="min-w-0 truncate"><bdi>{n.id}</bdi></span>{err && <><Icon name="error" size={16} className="shrink-0 text-fault" /><span className="sr-only">has errors</span></>}</span>
                    <span className={`text-ink-3 ${compact ? "sr-only" : ""}`}>{noServer ? "no server spans" : `${formatCount(s.server.request_count)} req · ${formatFraction(s.server.error_fraction)}`}</span>
                  </div>
                );
              })}
            </div>
            <ul className="m-0 mt-2 flex list-none flex-wrap gap-x-5 gap-y-1 p-0 text-sm text-ink-3" aria-label="Legend" data-testid="map.legend">
              <li>Plate: coloured edge = service; border thickness = requests (1 px &lt;10, 2 px &lt;100, 3 px &lt;1000, 4 px ≥1000); dashed border = no server spans; <Icon name="error" size={16} className="inline-block align-[-3px] text-fault" /> = error rate above 0</li>
              <li>Edge: arrow = caller → callee; width = trace count (log scale); dashed = not a client/server pair; red dashes = error pairs ({errorEdges} edge{errorEdges === 1 ? "" : "s"})</li>
            </ul>
          </div>
        </>
      )}

      <section className="mt-4 border-t-2 border-ink pt-3" aria-live="polite" aria-labelledby="map-details-h" data-testid="map.details"
        onKeyDown={(e) => { if (e.key === "Escape" && (edge || node)) { e.preventDefault(); clear(); } }}>
        <h2 id="map-details-h" ref={detailsH} tabIndex={-1} className="m-0 mb-2 text-lg font-bold [font-stretch:108%]">Details</h2>
        {edge ? (
          <div data-testid="map.details.edge">
            <p className="m-0 flex flex-wrap gap-2 text-sm">Supporting traces: {edge.evidence.sample_trace_ids.length === 0 ? "none sampled" : edge.evidence.sample_trace_ids.map((t) => <Link key={t} href={`/app/traces/${t}`} className="mono" aria-label={`Supporting trace ${shortId(t)}`}>{shortId(t)}</Link>)}</p>
            <p className="m-0 mt-2 font-medium"><bdi>{edge.source}</bdi> → <bdi>{edge.target}</bdi></p>
            <p className="m-0 mt-1 text-sm text-ink-2">{edgeEvidenceText(edge)}</p>
            <p className="m-0 mt-1 text-sm text-ink-3">{formatCount(edge.evidence.trace_count)} traces · {formatCount(edge.evidence.parent_child_pairs)} parent→child pairs · {formatCount(edge.evidence.error_pairs ?? 0)} with errors</p>
          </div>
        ) : node ? (
          <div data-testid="map.details.node">
            <p className="m-0 font-medium"><Link href={`/app/services/${encodeURIComponent(node.service_name)}`}><bdi>{node.service_name}</bdi></Link></p>
            <p className="m-0 mt-1 text-sm text-ink-3">{node.server.population.sample_count === 0 ? "No server spans in this window." : `${formatCount(node.server.request_count)} requests · error rate ${formatFraction(node.server.error_fraction)}`}{!node.observed_in_window ? " · idle in window (shown as a caller)" : ""}</p>
            <p className="m-0 mt-1 text-sm text-ink-3">Calls {hit?.downstream.length ?? 0} service(s) · called by {hit?.upstream.length ?? 0} service(s) (observed only).</p>
          </div>
        ) : <p className="m-0 text-sm text-ink-3">Select a service or an edge. The edge table below lists every edge with its evidence.</p>}
        {(edge || node) && <p className="m-0 mt-3"><button type="button" className="btn" onClick={clear}><Icon name="previous" size={16} />Back</button></p>}
      </section>

      <section className="mt-6" aria-labelledby="map-edges-h" data-testid="map.edges-panel">
        <h2 id="map-edges-h" className="m-0 mb-2 text-lg font-bold [font-stretch:108%]">Edges</h2>
        <EdgeTable edges={edges} caption="Observed cross-service parent→child edges" selected={selEdge} onSelect={fromTable} filterable />
      </section>
    </div>
  );
}
