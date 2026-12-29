import { WRAP } from "./chapters";
import { SpanRecords } from "./SpanRecords";

/** Chapter 2: nine loose records on the bench that become the tree. */
export function Problem() {
  return (
    <section id="problem" aria-labelledby="problem-h" className="bg-bench py-16 lg:py-24" data-testid="home.problem">
      <div className={`${WRAP} grid gap-x-16 gap-y-10 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]`}>
        <div>
          <h2 id="problem-h" className="display-l m-0">When one request crosses several services, logs stop being enough</h2>
          <p className="reading m-0 mt-6 text-ink-2">The cause of a slow checkout or a 502 is often a few hops away from the service that returned it: in a call you did not know was slow, or in a span that never arrived.</p>
          <p className="reading m-0 mt-4 text-ink-2">TRACEFLOW stores the spans your services emit and lays them out as a waterfall, a service list and a dependency map, so you can follow the evidence instead of guessing.</p>
        </div>
        <SpanRecords />
      </div>
    </section>
  );
}
