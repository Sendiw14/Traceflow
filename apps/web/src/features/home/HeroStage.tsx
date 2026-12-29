"use client";

import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { Icon } from "@/components/icons/Icon";
import { openAt } from "@/features/solid-time/geometry";
import { TALL, TurnFigure, WIDE } from "@/features/solid-time/TurnFigure";
import { serviceColorVar } from "@/lib/service-color";
import { useMedia } from "@/lib/use-media";
import { WRAP } from "./chapters";
import { PARALLEL } from "./data";
import { FigureBoundary } from "./FigureBoundary";
import { useStage } from "./use-stage";

const TITLE = "One request drawn as a solid object: 9 spans across gateway, orders and inventory, 23.1 ms";
const START_MS = 12;
const TURN_MS = 450; // --tf-dur-turn

// The server renders the object and the flat waterfall, each for wide and phone frames; CSS shows the right one, so
// the figure is correct before (or without) JavaScript. The browser then keeps the one that matches and drives it.
const FIGURES = [
  { id: "wide-object", frame: WIDE, t: 0, show: "max-sm:hidden still:hidden" },
  { id: "tall-object", frame: TALL, t: 0, show: "sm:hidden still:hidden" },
  { id: "wide-flat", frame: WIDE, t: 1, show: "hidden still:sm:block" },
  { id: "tall-flat", frame: TALL, t: 1, show: "hidden still:max-sm:block" },
];
const StaticFigures = () => FIGURES.map((f) => <TurnFigure key={f.id} layout={PARALLEL} t={f.t} frame={f.frame} timeMs={START_MS} title={TITLE} className={f.show} />);

export function HeroStage({ children }: { children: ReactNode }) {
  return (
    <FigureBoundary fallback={<Frame strip={null} figure={<StaticFigures />} isStatic>{children}</Frame>}>
      <Live>{children}</Live>
    </FigureBoundary>
  );
}

function Frame({ strip, figure, controls, isStatic, children }: { strip: ReactNode; figure: ReactNode; controls?: ReactNode; isStatic: boolean; children: ReactNode }) {
  return (
    <div className={`${WRAP} flex flex-col pb-10 pt-2 stage:h-full stage:pb-6`}>
      <div className="flex min-h-11 flex-wrap items-center gap-x-2">{strip}</div>
      <div className="grid flex-1 gap-x-10 gap-y-8 lg:grid-cols-[minmax(0,46fr)_minmax(0,54fr)]">
        <div className="max-lg:pt-2 lg:self-end">{children}</div>
        <div className="min-w-0 lg:self-center">
          <div className="hero-anim stage:mx-auto stage:max-w-[calc((100dvh-22rem)*1.5625)]" data-testid="home.hero.line" data-static={isStatic}>{figure}</div>
          {controls}
          <p className="m-0 mt-3 max-w-[72ch] text-sm text-ink-3">A request from the demo system, captured from a local run. Most of this 23.1 ms passes while two SELECT stock calls run side by side.</p>
        </div>
      </div>
    </div>
  );
}

function Live({ children }: { children: ReactNode }) {
  const stage = useRef<HTMLDivElement>(null);
  const uid = useId();
  const ready = useMedia("all"); // false until hydrated
  const wide = useMedia("(min-width: 640px)"), still = useMedia("(prefers-reduced-motion: reduce)");
  const [turn, setTurn] = useState<number | null>(null);
  const [ms, setMs] = useState(START_MS);
  const [skipped, setSkipped] = useState(false);
  const [run, setRun] = useState(0);
  const [hover, setHover] = useState<string | null>(null);
  const [said, setSaid] = useState("");
  const touched = useRef(false), frame = useRef(0);
  const t = turn ?? (still ? 1 : 0);

  useStage(stage, (p) => { if (touched.current) return; if (p > 0) setSkipped(true); setTurn(Math.min(1, Math.max(0, (p - 0.1) / 0.62))); });
  useEffect(() => () => cancelAnimationFrame(frame.current), []);
  // Redrawing reorders the spans in the DOM, which would restart a CSS animation: settle once the assembly has played.
  useEffect(() => { const id = setTimeout(() => setSkipped(true), 1000); return () => clearTimeout(id); }, [run]);

  const setView = (v: number) => { touched.current = true; cancelAnimationFrame(frame.current); setSkipped(true); setTurn(v); };
  const replay = () => {
    touched.current = true;
    setSkipped(true);
    cancelAnimationFrame(frame.current);
    const from = t, start = performance.now();
    const step = (now: number) => {
      const k = from === 0 ? 1 : Math.min(1, (now - start) / TURN_MS), eased = k < 0.5 ? 4 * k ** 3 : 1 - (-2 * k + 2) ** 3 / 2;
      setTurn(from * (1 - eased));
      if (k < 1) frame.current = requestAnimationFrame(step);
      else { setSkipped(false); setRun((n) => n + 1); }
    };
    frame.current = requestAnimationFrame(step);
  };

  const open = openAt(PARALLEL, ms);
  const readout = `At ${ms.toFixed(1)} ms, ${open.length} ${open.length === 1 ? "span is" : "spans are"} open.`;
  useEffect(() => { // announced once the time settles, not on every step
    if (ms === START_MS) return;
    const id = setTimeout(() => setSaid(readout), 600);
    return () => clearTimeout(id);
  }, [ms, readout]);

  const view = t <= 0.02 ? "Object" : t >= 0.98 ? "Waterfall" : "Between";
  const current = `${wide ? "wide" : "tall"}-${still ? "flat" : "object"}`;
  return (
    <div ref={stage} className="stage:h-[220vh]">
      <div className="stage:sticky stage:top-16 stage:h-[calc(100dvh-4rem)]">
        <Frame isStatic={skipped}
          strip={<>
            <button type="button" className="btn motion-reduce:hidden" onClick={() => setSkipped(true)} data-testid="home.hero.skip">Skip animation</button>
            <button type="button" className="btn motion-reduce:hidden" onClick={replay} data-testid="home.hero.replay"><Icon name="replay" size={16} />Replay</button>
            <a href="#problem" className="ml-1 hidden py-2 text-sm stage:inline">Skip to next section</a>
          </>}
          figure={FIGURES.filter((f) => !ready || f.id === current).map((f) => (
            <TurnFigure key={`${f.id}-${run}`} layout={PARALLEL} t={ready ? t : f.t} frame={f.frame} timeMs={ms} title={TITLE} hover={hover} onHover={setHover} className={ready ? "" : f.show} />
          ))}
          controls={
            <div className="mt-4 grid gap-y-2 text-sm noscript:hidden">
              {still ? (
                <div role="group" aria-label="View" className="flex gap-2">
                  {([["Object", 0], ["Waterfall", 1]] as const).map(([label, v]) => <button key={label} type="button" className="btn" aria-pressed={view === label} onClick={() => setView(v)}>{label}</button>)}
                </div>
              ) : (
                <Slider id={`${uid}-view`} label="View: object to waterfall" value={t} max={1} step={0.01} text={view} onChange={setView} testId="home.hero.view" />
              )}
              <Slider id={`${uid}-time`} label="Time" value={ms} max={23.1} step={0.1} text={`${ms.toFixed(1)} ms`} onChange={setMs} testId="home.hero.time" />
              <div data-testid="home.hero.readout">
                <p className="m-0 font-semibold">{readout}</p>
                <ul className="m-0 mt-1 list-none p-0 text-[13px] text-ink-2 [font-stretch:87.5%]">
                  {PARALLEL.layers.map((s) => (
                    <li key={s}><b style={{ color: serviceColorVar(s) }}>{s}</b> {open.filter((x) => x.service_name === s).map((x) => x.name).join(", ") || "none"}</li>
                  ))}
                </ul>
              </div>
              <span role="status" className="sr-only">{said}</span>
            </div>
          }>
          {children}
        </Frame>
      </div>
    </div>
  );
}

function Slider({ id, label, value, max, step, text, onChange, testId }: {
  id: string; label: string; value: number; max: number; step: number; text: string; onChange: (v: number) => void; testId: string;
}) {
  return (
    <div className="grid grid-cols-[1fr_auto] items-center gap-x-4 sm:grid-cols-[11rem_minmax(0,1fr)_5rem]">
      <label htmlFor={id}>{label}</label>
      <input id={id} type="range" min={0} max={max} step={step} value={value} aria-valuetext={text} onChange={(e) => onChange(Number(e.target.value))} data-testid={testId} className="tape-range max-sm:order-last max-sm:col-span-2" />
      <output htmlFor={id} className="text-right font-semibold sm:text-left">{text}</output>
    </div>
  );
}
