import { WRAP } from "./chapters";
import { RequestChart } from "./RequestChart";

/** Chapter 3: five captured traces on one shared chart. */
export function Requests({ demo }: { demo: boolean }) {
  return (
    <section id="requests" aria-labelledby="journey-h" className="py-16 lg:py-24" data-testid="home.journey-section">
      <div className={WRAP}>
        <div className="flex flex-wrap items-end justify-between gap-x-16 gap-y-4">
          <h2 id="journey-h" className="display-l m-0">A request, five ways</h2>
          <p className="reading m-0 max-w-[34rem] text-ink-2">The demo system sends five deterministic kinds of request. These are the real shapes of those traces, captured from a local run.</p>
        </div>
        <RequestChart demo={demo} />
      </div>
    </section>
  );
}
