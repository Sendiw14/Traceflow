"use client";

import Link from "next/link";
import { useId, useRef, useState } from "react";
import { Icon } from "@/components/icons/Icon";
import { DEMO_TRACES, SCENARIOS, type Scenario } from "@/content/demo-traces";
import { demoSpans } from "@/features/solid-time/demo";
import { layout } from "@/features/solid-time/geometry";
import { serviceColorVar } from "@/lib/service-color";
import { formatMs } from "@/lib/time/nanos";
import { ticks } from "@/lib/trace-zoom";
import { extent, LONGEST_MS, overlap, SLOW_RATIO } from "./data";
import { MOVE, RESCALE, useFlip } from "./use-flip";

const COPY: Record<Scenario, { title: string; text: string }> = {
  normal: { title: "Normal", text: "One request goes from gateway to orders to inventory. Each hop is a CLIENT span in the caller and a SERVER span in the callee, linked by W3C trace context." },
  slow: { title: "Slow", text: "Same path, but the whole chain takes about 0.8 s. Every span on the path is about as long as the deepest one, SELECT stock in inventory, so the waterfall shows where the time sits." },
  error: { title: "Error", text: "The gateway returns 502. The spans from the inventory server span up to the gateway are marked error; the database client span below is not, and TRACEFLOW shows the status exactly as recorded." },
  parallel: { title: "Parallel", text: "Orders calls inventory twice at the same time. The two branches overlap in the waterfall instead of running one after the other." },
  "missing-parent": { title: "Missing parent", text: "One span is dropped before export. The gateway client span points to a parent that never arrived, so TRACEFLOW lists it as “parent span not received” and does not invent a parent." },
};
const lasts = (s: Scenario) => { const e = extent(s); return `${e.estimated ? "≈ " : ""}${formatMs(e.ms)}`; };
const LAYOUTS = Object.fromEntries(SCENARIOS.map((s) => [s, layout(demoSpans(DEMO_TRACES[s]))])) as Record<Scenario, ReturnType<typeof layout>>;

/** Five tabs over one chart (MO-05), on the trace's own axis or on the longest trace's (MO-06). Never plays by itself. */
export function RequestChart({ demo }: { demo: boolean }) {
  const [active, setActive] = useState<Scenario>("normal");
  const [same, setSame] = useState(false);
  const uid = useId();
  const tabs = useRef<Partial<Record<Scenario, HTMLButtonElement | null>>>({});
  const chart = useRef<HTMLDivElement>(null);
  const beforeMove = useFlip(chart);
  const pick = (s: Scenario) => { if (s === active) return; beforeMove(MOVE); setActive(s); };
  const rescale = (v: boolean) => { beforeMove(RESCALE); setSame(v); };
  const onKey = (e: React.KeyboardEvent) => {
    const i = SCENARIOS.indexOf(active), n = SCENARIOS.length;
    const to = { ArrowRight: (i + 1) % n, ArrowLeft: (i + n - 1) % n, Home: 0, End: n - 1 }[e.key];
    if (to === undefined) return;
    e.preventDefault();
    pick(SCENARIOS[to]!);
    tabs.current[SCENARIOS[to]!]?.focus();
  };

  const L = LAYOUTS[active], total = same ? LONGEST_MS : L.spanMs;
  const pct = (ms: number) => (ms / total) * 100;
  const both = overlap(active);
  return (
    <div data-testid="home.journey" className="mt-10">
      <div role="tablist" aria-label="Demo request scenarios" onKeyDown={onKey}
        className="-mx-4 flex snap-x scroll-px-4 overflow-x-auto px-4 pb-1 md:mx-0 md:grid md:grid-cols-5 md:px-0">
        {SCENARIOS.map((s) => (
          <button key={s} ref={(el) => { tabs.current[s] = el; }} role="tab" type="button" id={`${uid}-${s}`} aria-controls={`${uid}-panel`} aria-selected={active === s} tabIndex={active === s ? 0 : -1}
            onClick={() => pick(s)} data-testid="home.journey.step"
            className={`w-[9.5rem] shrink-0 cursor-pointer snap-start border-0 border-t-4 px-3 pb-3 pt-2 text-left text-ink md:w-auto ${active === s ? "border-ink bg-wash" : "border-rule bg-paper hover:bg-bench"}`}>
            <span className={`block ${active === s ? "font-bold" : "font-medium"}`}>{COPY[s].title}</span>
            <span className="mt-1 block text-2xl font-bold [font-stretch:112%]">{lasts(s)}</span>
            <span aria-hidden="true" className="tf-mark mt-2 block h-2 rounded-bar bg-ink" style={{ width: `max(2px, ${(extent(s).ms / LONGEST_MS) * 100}%)` }} />
          </button>
        ))}
      </div>

      <div role="tabpanel" id={`${uid}-panel`} aria-labelledby={`${uid}-${active}`} tabIndex={0} className="mt-6">
        <div className="grid gap-x-16 gap-y-4 lg:grid-cols-[minmax(0,1fr)_auto]">
          <div className="min-h-[7.5rem] sm:min-h-[5rem]">
            <p className="m-0 max-w-[72ch]">{COPY[active].text}</p>
            {demo && <p className="m-0 mt-2"><Link href="/demo" prefetch={false}>Look for traces like this in the live demo</Link></p>}
          </div>
          <fieldset className="m-0 flex h-fit flex-wrap items-center gap-x-5 border-0 p-0 text-sm">
            <legend className="sr-only">Time scale</legend>
            {([[false, "Fit to trace"], [true, "Same scale"]] as const).map(([v, label]) => (
              <label key={label} className={`flex min-h-9 cursor-pointer items-center gap-2 ${same === v ? "font-semibold" : ""}`}>
                <input type="radio" name={`${uid}-scale`} checked={same === v} onChange={() => rescale(v)} className="h-4 w-4 accent-ink" />{label}
              </label>
            ))}
          </fieldset>
        </div>

        <div ref={chart} className="mt-6 pl-5 pr-1 md:pl-8" data-testid="home.journey.chart">
          <div aria-hidden="true" className="relative h-7 border-b border-edge text-xs text-ink-3">
            {ticks(0n, 0n, BigInt(Math.round(total * 1e6)), 5).filter((o) => pct(Number(o) / 1e6) <= 88).map((o) => (
              <span key={String(o)} className="absolute bottom-0 border-l border-edge pl-1" style={{ left: `${pct(Number(o) / 1e6)}%` }}>{o === 0n ? "0" : formatMs(Number(o) / 1e6)}</span>
            ))}
          </div>
          <ul aria-label={`Spans of the ${COPY[active].title.toLowerCase()} request`} className="relative m-0 list-none p-0 pt-2">
            {both && (
              <li key="bracket" className="absolute -left-4 w-3 border-2 border-r-0 border-ink md:-left-6" data-testid="home.journey.bracket"
                style={{ top: `calc(8px + (100% - 8px) * ${both.fromRow / L.rows.length} + 6px)`, height: `calc((100% - 8px) * ${(both.toRow - both.fromRow + 1) / L.rows.length} - 12px)` }}>
                <span className="sr-only">Two branches overlap from {both.from.toFixed(1)} ms to {both.to.toFixed(1)} ms</span>
              </li>
            )}
            {L.rows.map((r, i) => {
              if (!r.span) return (
                <li key={i} className="flex h-14 items-center gap-3 md:h-12">
                  <Icon name="break" size={24} /><span className="italic">Parent span not received</span>
                </li>
              );
              const s = r.span, start = Number(BigInt(s.start_unix_nano) - L.t0) / 1e6, dur = Number(s.duration_nano) / 1e6;
              const err = s.status.code === "error", inside = pct(dur) >= 50, colour = serviceColorVar(s.service_name);
              const label = <>{err && <Icon name="error" size={16} className="shrink-0" />}<b className="font-semibold">{s.service_name}</b><span className="truncate">{s.name}</span>{err && <span>error</span>}</>;
              return (
                <li key={i} data-span={s.span_id} data-error={err ? "true" : undefined} className="relative h-14 md:h-12">
                  <span className={`flex h-7 items-center gap-1.5 text-sm md:hidden ${err ? "text-fault" : ""}`}>{label}<span className="ml-auto font-semibold text-ink">{formatMs(dur)}</span></span>
                  <span data-flip={`bar-${i}`} data-flip-mode="scale" aria-hidden="true" className="tf-mark absolute top-7 block h-5 rounded-bar md:top-1 md:h-10"
                    style={{ left: `${pct(start)}%`, width: `max(2px, ${pct(dur)}%)`, background: err ? "var(--tf-fault)" : colour, boxShadow: err ? `inset 4px 0 0 ${colour}` : undefined }} />
                  <span data-flip={`label-${i}`} data-flip-mode="x" className={`absolute top-1 hidden h-10 items-center gap-2 whitespace-nowrap px-3 text-[15px] md:flex ${inside ? "text-paper" : err ? "text-fault" : ""}`}
                    style={inside ? { left: `${pct(start)}%`, width: `${pct(dur)}%` } : { left: `${pct(start + dur)}%` }}>
                    {label}<span className={`font-semibold ${inside ? "ml-auto" : ""}`}>{formatMs(dur)}</span>
                  </span>
                </li>
              );
            })}
          </ul>
        </div>
        <p className="m-0 mt-4 min-h-12 text-sm text-ink-2" data-testid="home.journey.note">
          {same ? `Every request against the longest one, ${LONGEST_MS.toFixed(1)} ms. ` : ""}
          {both ? `The bracket marks two branches that overlap from ${both.from.toFixed(1)} ms to ${both.to.toFixed(1)} ms. ` : ""}
          The normal request takes {formatMs(extent("normal").ms)} and the slow one {formatMs(extent("slow").ms)}, about {SLOW_RATIO} times longer.
        </p>
      </div>
      <dl className="mt-6 hidden max-w-[72ch] noscript:block">
        {SCENARIOS.slice(1).map((s) => <div key={s} className="mt-3"><dt className="font-semibold">{COPY[s].title}, {lasts(s)}</dt><dd className="m-0">{COPY[s].text}</dd></div>)}
      </dl>
    </div>
  );
}
