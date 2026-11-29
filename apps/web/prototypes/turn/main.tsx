import { StrictMode, useMemo, useState } from "react";
import { createRoot } from "react-dom/client";
import { DEMO_TRACES } from "@/content/demo-traces";
import { demoSpans } from "@/features/solid-time/demo";
import { layout, openAt, PORTRAIT_POSE, project, STUDIO_POSE } from "@/features/solid-time/geometry";
import { TurnFigure, type Treatment } from "@/features/solid-time/TurnFigure";
import "./proto.css";

const L = layout(demoSpans(DEMO_TRACES.parallel));
const q = new URLSearchParams(location.search);
const NARROW = window.innerWidth < 768; // the camera changes for portrait frames; the data does not
const VIEW = NARROW ? { width: 260, height: 360 } : { width: Math.min(1100, window.innerWidth - 200), height: 380 };
const NAMES: Record<Treatment, string> = { studio: "A — studio model", drafted: "B — drafted axonometric", planes: "C — layered planes" };

function Candidate({ treatment }: { treatment: Treatment }) {
  const [t, setT] = useState(Number(q.get("t") ?? 0));
  const [ms, setMs] = useState(Number(q.get("time") ?? 12));
  const p = useMemo(() => project(L, t, VIEW, NARROW ? PORTRAIT_POSE : STUDIO_POSE), [t]);
  const view = VIEW;
  const open = openAt(L, ms);
  const pose = t === 0 ? "Object" : t === 1 ? "Waterfall" : "Between";
  return (
    <section className={treatment} data-treatment={treatment}>
      <h2>{NAMES[treatment]}</h2>
      <div className="stage"><TurnFigure L={L} p={p} treatment={treatment} width={view.width} height={view.height + 40} timeMs={ms} title={`${NAMES[treatment]}: 9 spans across gateway, orders and inventory, ${pose.toLowerCase()} pose`} /></div>
      <div className="controls">
        <label htmlFor={`v-${treatment}`}>View: object to waterfall</label>
        <input id={`v-${treatment}`} type="range" min="0" max="1" step="0.01" value={t} aria-valuetext={pose} onChange={(e) => setT(Number(e.target.value))} />
        <span>{pose}</span>
        <label htmlFor={`t-${treatment}`}>Time</label>
        <input id={`t-${treatment}`} type="range" min="0" max="23.1" step="0.1" value={ms} onChange={(e) => setMs(Number(e.target.value))} />
        <span>{ms.toFixed(1)} ms</span>
      </div>
      <p className="readout">At {ms.toFixed(1)} ms, {open.length} span{open.length === 1 ? " is" : "s are"} open.</p>
    </section>
  );
}

function App() {
  const only = q.get("treatment") as Treatment | null;
  const list: Treatment[] = only ? [only] : ["studio", "drafted", "planes"];
  return (
    <main>
      <h1>The Turn — gate R2 prototype</h1>
      <p className="lede">A request from the demo system, captured from a local run. Most of this 23.1 ms passes while two SELECT stock calls run side by side. Same geometry in every candidate; only the treatment differs. Not an app route.</p>
      {list.map((tr) => <Candidate key={tr} treatment={tr} />)}
    </main>
  );
}

createRoot(document.getElementById("root")!).render(<StrictMode><App /></StrictMode>);
