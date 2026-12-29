import Link from "next/link";
import { ArchitectureFigure } from "@/components/site/ArchitectureFigure";
import { CopyButton } from "@/components/CopyButton";
import { GITHUB } from "@/components/site/SiteChrome";
import { TALL, TurnFigure, WIDE } from "@/features/solid-time/TurnFigure";
import { WRAP } from "./chapters";
import { PARALLEL } from "./data";

/** Chapter 6: one drawing across the grid. */
export function Architecture() {
  return (
    <section id="architecture" aria-labelledby="arch-h" className="py-16 lg:py-24" data-testid="home.architecture">
      <div className={WRAP}>
        <h2 id="arch-h" className="display-l m-0">How it fits together</h2>
        <ArchitectureFigure className="mt-12" />
        <ol className="m-0 mt-12 grid list-decimal gap-x-14 gap-y-4 pl-5 text-ink-2 marker:font-bold marker:text-ink lg:grid-cols-3">
          <li className="pl-1">Your services export spans over OTLP/HTTP to an OpenTelemetry Collector, which removes common secret-bearing attributes.</li>
          <li className="pl-1">The Collector forwards to the TRACEFLOW receiver (Go), which validates and stores spans in PostgreSQL. Duplicates are absorbed; conflicting replays are kept apart.</li>
          <li className="pl-1">A query API serves traces, services and dependencies to the web app, which is the only thing your browser talks to.</li>
        </ol>
        <p className="m-0 mt-6"><Link href="/docs/architecture">Read the architecture notes</Link></p>
      </div>
    </section>
  );
}

const COMMANDS = "make env\nmake up";
/** Chapter 7: two commands, nothing competing. */
export function RunIt() {
  return (
    <section id="run" aria-labelledby="start-h" className="bg-bench py-16 lg:py-28" data-testid="home.getting-started">
      <div className={WRAP}>
        <div className="flex flex-wrap items-center justify-between gap-4">
          <h2 id="start-h" className="m-0 text-2xl font-bold [font-stretch:112%]">Run it locally</h2>
          <CopyButton value={COMMANDS} label="commands" testId="home.start.copy" large />
        </div>
        <pre className="m-0 mt-6 font-mono text-[clamp(3rem,13.5vw,12rem)] font-medium leading-[1.02] tracking-[-0.04em]"><code>{COMMANDS}</code></pre>
        <div className="mt-8 grid gap-x-16 gap-y-3 text-ink-2 md:grid-cols-2">
          <p className="m-0">Run both from a clone of the repository. You need Docker with Compose, make and openssl.</p>
          <p className="m-0">Then open <code className="mono text-ink">http://127.0.0.1:3000/app</code>. <Link href="/docs/getting-started">Getting started</Link> covers sample traces and troubleshooting.</p>
        </div>
      </div>
    </section>
  );
}

/** Chapter 8: the licence is the drawing. */
export function OpenSource() {
  return (
    <section id="open-source" aria-labelledby="oss-h" className="overflow-x-clip py-20 lg:py-32" data-testid="home.oss">
      <div className={`${WRAP} lg:pl-[18%]`}>
        <h2 id="oss-h" className="m-0 text-xl font-bold">Open source</h2>
        <p className="m-0 mt-2 whitespace-nowrap text-[clamp(2.75rem,12.5vw,11.5rem)] font-extrabold leading-none tracking-[-0.03em] [font-stretch:100%] sm:[font-stretch:112%]">Apache-2.0</p>
        <p className="reading m-0 mt-8 max-w-[62ch] text-ink-2">You can read the code, run it on your own machine and fork it. Design decisions are written down as architecture decision records in the repository, next to the code they explain.</p>
        <p className="m-0 mt-4 flex flex-wrap gap-x-8 gap-y-2"><a href={GITHUB}>Source on GitHub</a><a href={`${GITHUB}/tree/main/docs/adr`}>Architecture decision records</a></p>
      </div>
    </section>
  );
}

const FAQ = [
  ["Is TRACEFLOW production-ready?", "No. V1 is in development. The ingest path, query API and local web app work. Operator sign-in exists but has only been tested against a mocked GitHub, and the single-server deployment configuration has been validated but not deployed anywhere."],
  ["What do I need to run it?", "Docker with Compose, make and openssl. The getting-started guide has the exact commands."],
  ["What telemetry does it accept?", "OpenTelemetry traces over OTLP/HTTP as binary Protobuf. JSON OTLP, metrics and logs are not supported."],
  ["Does it sample, estimate or guess?", "No. It shows the spans it received. If your SDK samples, dropped spans are not reconstructed, and every aggregate says which spans it covers."],
  ["Is the demo real data?", "No. It is synthetic traffic from three small demo services (gateway, orders, inventory). It is read-only and contains nothing private."],
  ["Can I put it on the internet?", "Not yet. Sign-in has not been tested against real GitHub, the operator deployment has not been deployed or independently reviewed, and remote ingestion is off by default. Run it on a machine you control."],
  ["What licence is it under?", "Apache-2.0."],
] as const;
/** Chapter 9: a calm index in two columns. */
export function Questions() {
  return (
    <section id="questions" aria-labelledby="faq-h" className="pb-16 lg:pb-24" data-testid="home.faq">
      <div className={WRAP}>
        <h2 id="faq-h" className="display-l m-0">Questions</h2>
        <div className="mt-8 grid items-start gap-x-16 lg:grid-cols-2">
          {[FAQ.slice(0, 4), FAQ.slice(4)].map((column, i) => (
            <div key={i} className={`border-rule ${i === 0 ? "border-t-2 border-t-ink" : "lg:border-t-2 lg:border-t-ink"}`}>
              {column.map(([q, a]) => (
                <details key={q} className="border-b border-rule" data-testid="home.faq.item">
                  <summary className="cursor-pointer py-4 text-lg font-semibold">{q}</summary>
                  <p className="m-0 max-w-[64ch] pb-5 text-ink-2">{a}</p>
                </details>
              ))}
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

const LAST = { ...WIDE, w: 1300, h: 430, leftFlat: 1, right: 1 };
/** Chapter 10: the hero's object once more, flat, with the playhead at the end. A still drawing. */
export function FinalCall({ demo }: { demo: boolean }) {
  return (
    <section aria-labelledby="cta-h" className="pb-20 pt-8 lg:pb-28" data-testid="home.final-cta">
      <div className={WRAP}>
        <TurnFigure layout={PARALLEL} t={1} frame={LAST} timeMs={PARALLEL.spanMs} title="" className="max-sm:hidden" />
        <TurnFigure layout={PARALLEL} t={1} frame={TALL} timeMs={PARALLEL.spanMs} title="" className="sm:hidden" />
        <div className="mt-10 flex flex-wrap items-end justify-between gap-x-16 gap-y-6">
          <div>
            <h2 id="cta-h" className="display-l m-0">See a trace for yourself</h2>
            <p className="reading m-0 mt-3 text-ink-2">{demo ? "The demo is synthetic and read-only. Or clone the repository and run it locally." : "Clone the repository and run it locally."}</p>
          </div>
          <p className="m-0 flex flex-wrap gap-3">
            {demo && <Link href="/demo" prefetch={false} className="btn btn-primary btn-large">Explore live demo</Link>}
            <Link href="/docs/getting-started" className={`btn btn-large ${demo ? "" : "btn-primary"}`}>Getting started</Link>
            <a href={GITHUB} className="btn btn-large">View GitHub</a>
          </p>
        </div>
      </div>
    </section>
  );
}
