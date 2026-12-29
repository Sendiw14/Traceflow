import Link from "next/link";
import { GITHUB } from "@/components/site/SiteChrome";
import { DEMO_TRACES } from "@/content/demo-traces";
import { formatMs } from "@/lib/time/nanos";
import { WRAP } from "./chapters";
import { HeroStage } from "./HeroStage";

/** Chapter 1 (redesign spec §8, §12.1): the words are server-rendered; HeroStage owns the control strip and the object. */
export function Hero({ demo }: { demo: boolean }) {
  return (
    <section aria-labelledby="hero-h" data-testid="home.hero">
      <HeroStage>
        <p className="m-0 text-lg font-medium text-ink-2">Distributed tracing, self-hosted</p>
        <h1 id="hero-h" className="display-xl m-0 mt-3">Every request has a story. See the whole picture.</h1>
        <p className="reading m-0 mt-5 max-w-[34rem] text-ink-2">TRACEFLOW is an open-source tool for following one request across your services and finding where latency and errors start. V1 is in development.</p>
        <p className="m-0 mt-6 flex flex-wrap gap-3">
          {demo ? <Link href="/demo" prefetch={false} className="btn btn-primary btn-large" data-testid="home.cta-demo">Explore live demo</Link> : <Link href="/docs" className="btn btn-primary btn-large" data-testid="home.cta-docs">Read the docs</Link>}
          <a href={GITHUB} className="btn btn-large" data-testid="home.cta-github">View GitHub</a>
        </p>
      </HeroStage>
      <div className={WRAP}>
        <details className="border-t border-rule py-3 lg:ml-[42%]" data-testid="home.hero.table">
          <summary className="cursor-pointer py-1 text-sm font-medium">View these spans as a table</summary>
          <div className="mt-2 overflow-x-auto">
            <table className="data">
              <caption>The nine spans drawn above, in waterfall order</caption>
              <thead><tr><th scope="col">Service</th><th scope="col">Span</th><th scope="col">Kind</th><th scope="col" className="num">Starts at</th><th scope="col" className="num">Duration</th></tr></thead>
              <tbody>
                {DEMO_TRACES.parallel.map((s) => (
                  <tr key={s.id}><td>{s.service}</td><th scope="row">{s.name}</th><td>{s.kind}</td><td className="num">{s.startMs.toFixed(1)} ms</td><td className="num">{formatMs(s.durMs)}</td></tr>
                ))}
              </tbody>
            </table>
          </div>
        </details>
      </div>
    </section>
  );
}
