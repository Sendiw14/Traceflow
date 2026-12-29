"use client";

import { useRef, useState, type RefObject } from "react";
import { serviceColorVar } from "@/lib/service-color";
import { WRAP } from "./chapters";
import { pairsText, PARALLEL, PARALLEL_EDGES } from "./data";
import { EdgeFacts } from "./EdgeFacts";
import { FigureBoundary } from "./FigureBoundary";
import { gather } from "./gather";
import { useStage } from "./use-stage";

const STEPS = [
  ["One time axis", "Nine spans from three services, one row each. The length of a bar is the time that span took."],
  ["Gathered by service", "The same bars move into the service that recorded them. Every bar keeps its proportion."],
  ["Edges from parents", `An edge appears where a span’s direct parent belongs to another service. This trace proves two: ${PARALLEL_EDGES.map((e) => `${e.source} to ${e.target} (${pairsText(e.pairs)})`).join(" and ")}.`],
] as const;
const WIDE = { w: 760, h: 440, vertical: false }, NARROW = { w: 340, h: 470, vertical: true };
const NAMES = ["Waterfall of nine spans on one time axis", "Map of three services with two observed edges"];

/** The waterfall's bars and the map's nodes are the same marks (MO-07). `p` runs from waterfall (0) to map (1). */
function Figure({ p, frame, className = "", title }: { p: number; frame: typeof WIDE; className?: string; title: string }) {
  const g = gather(PARALLEL, PARALLEL_EDGES, p, frame);
  const x = (v: number) => `${((v / frame.w) * 100).toFixed(3)}%`, y = (v: number) => `${((v / frame.h) * 100).toFixed(3)}%`;
  return (
    <div role="img" aria-label={title} className={`relative ${className}`} style={{ aspectRatio: `${frame.w} / ${frame.h}` }}>
      <svg viewBox={`0 0 ${frame.w} ${frame.h}`} className="absolute inset-0 h-full w-full overflow-visible" aria-hidden="true">
        {g.nodes.map((n) => <rect key={n.service} x={n.x} y={n.y} width={n.w} height={n.h} rx="2" fill="var(--tf-paper)" stroke={serviceColorVar(n.service)} strokeWidth="3" vectorEffect="non-scaling-stroke" opacity={g.gathered} />)}
        {g.edges.map((e) => <path key={e.target} d={`M${e.from.join(",")} L${e.from[0] + (e.to[0] - e.from[0]) * g.drawn},${e.from[1] + (e.to[1] - e.from[1]) * g.drawn}`} fill="none" stroke="var(--tf-ink)" strokeWidth={1.5 + e.pairs * 1.5} vectorEffect="non-scaling-stroke" />)}
        {g.bars.map((b) => <rect key={b.id} x={b.x} y={b.y} width={b.w} height={b.h} rx="2" fill={serviceColorVar(b.service)} />)}
      </svg>
      <div aria-hidden="true" className="absolute inset-0 text-[13px] leading-none">
        {g.gathered < 0.3 && g.bars.map((b) => <span key={b.id} className="absolute -translate-y-1/2 truncate px-2 leading-tight text-paper [font-stretch:87.5%]" style={{ left: x(b.x), top: y(b.y + b.h / 2), maxWidth: x(b.w), opacity: 1 - g.gathered / 0.3 }}><b>{b.service}</b> {b.name}</span>)}
        {g.gathered > 0.85 && g.nodes.map((n) => <span key={n.service} className="absolute px-3.5 pt-2.5 text-base font-bold" style={{ left: x(n.x), top: y(n.y), color: serviceColorVar(n.service), opacity: (g.gathered - 0.85) / 0.15 }}>{n.service}</span>)}
        {g.drawn > 0.5 && g.edges.map((e) => <span key={e.target} className={`absolute whitespace-nowrap font-semibold ${frame.vertical ? "-translate-y-1/2 pl-3" : "-translate-x-1/2 -translate-y-full pb-2"}`} style={{ left: x((e.from[0] + e.to[0]) / 2), top: y((e.from[1] + e.to[1]) / 2), opacity: (g.drawn - 0.5) * 2 }}>{pairsText(e.pairs)}</span>)}
      </div>
    </div>
  );
}

/** Chapter 5, scroll stage 2. Where stages are not pinned, two still figures carry the same content. */
export function Walkthrough() {
  return <FigureBoundary fallback={<Chapter />}><Live /></FigureBoundary>;
}

function Live() {
  const stage = useRef<HTMLDivElement>(null);
  const [p, setP] = useState(0);
  useStage(stage, (v) => setP(Math.round(v * 500) / 500));
  return <Chapter stage={stage} p={p} />;
}

/** Without `stage` it is the still version at every size. */
function Chapter({ stage, p = 1 }: { stage?: RefObject<HTMLDivElement | null>; p?: number }) {
  const pinned = (classes: string) => (stage ? classes : "");
  const now = p < 0.15 ? 0 : p < 0.6 ? 1 : 2;
  return (
    <section id="walkthrough" aria-labelledby="walk-h" className="bg-bench" data-testid="home.walkthrough">
      <div ref={stage} className={pinned("stage:h-[230vh]")}>
        <div className={pinned("stage:sticky stage:top-16 stage:flex stage:h-[calc(100dvh-4rem)] stage:items-center")}>
          <div className={`${WRAP} grid gap-x-16 gap-y-10 pt-16 lg:grid-cols-[minmax(0,4fr)_minmax(0,8fr)] ${pinned("stage:items-center stage:pt-0")}`}>
            <div>
              <h2 id="walk-h" className="display-l m-0">Waterfall and map</h2>
              <ul className="m-0 mt-8 list-none space-y-4 p-0">
                {STEPS.map(([title, text], i) => (
                  <li key={title} className={`border-l-4 py-0.5 pl-4 ${i === now ? "" : pinned("stage:border-edge")} border-ink`}>
                    <b className="block">{title}</b><span className="text-ink-2">{text}</span>
                  </li>
                ))}
              </ul>
              <a href="#architecture" className="mt-6 hidden py-2 text-sm stage:inline-block">Skip to next section</a>
            </div>
            {stage && <div className="hidden stage:block" data-testid="home.walkthrough.stage" data-progress={p}><Figure p={p} frame={WIDE} title={NAMES[p < 0.6 ? 0 : 1]!} /></div>}
            <div className={`grid gap-10 md:max-lg:grid-cols-2 ${pinned("stage:hidden")}`} data-testid="home.walkthrough.still">
              {[0, 1].map((v) => <div key={v}><Figure p={v} frame={WIDE} title={NAMES[v]!} className="hidden lg:block" /><Figure p={v} frame={NARROW} title={NAMES[v]!} className="lg:hidden" /></div>)}
            </div>
          </div>
        </div>
      </div>
      <div className={`${WRAP} grid gap-x-16 gap-y-6 pb-16 pt-10 lg:grid-cols-[minmax(0,4fr)_minmax(0,8fr)] lg:pb-20`}>
        <p className="m-0 max-w-[60ch]">A missing edge does not prove there is no dependency. It means no span received so far shows one.</p>
        <EdgeFacts />
      </div>
    </section>
  );
}
