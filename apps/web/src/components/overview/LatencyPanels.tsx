import { ProblemState } from "@/components/ui";
import { formatCount } from "@/lib/format";
import { errorPoints, latencyPoints, throughputPoints } from "@/lib/series";
import type { Result, Schemas } from "@/lib/server/data";
import type { Window } from "@/lib/time/window";
import { AlignedCharts } from "./AlignedCharts";

/** Latency, error-rate and throughput from one server-latency series, aligned on one time axis with a shared cursor (shared by /app and /demo). */
export function LatencyPanels({ series, w, demo = false }: { series: Result<Schemas["LatencySeries"]>; w: Window; demo?: boolean }) {
  if (!series.ok) return <div className="mt-6"><ProblemState problem={series.error} compact signIn={!demo} /></div>;
  const b = `${w.bucketSeconds} s buckets`;
  return (
    <div className="mt-6">
      <AlignedCharts bucketSeconds={w.bucketSeconds} charts={[
        { name: "latency", testId: "overview.latency-chart", title: "Latency percentiles (SERVER spans)", unit: "duration",
          caption: `${b} · n=${formatCount(series.data.overall.population.sample_count)}`,
          note: `${series.data.overall.population.note} A percentile appears only when a bucket has enough samples (p95 ≥ 20, p99 ≥ 100).`,
          series: [
            { id: "p50", label: "p50", color: "var(--tf-ink)", points: latencyPoints(series.data.points, "p50") },
            { id: "p95", label: "p95", color: "var(--tf-ink-2)", dash: "6 3", points: latencyPoints(series.data.points, "p95") },
            { id: "p99", label: "p99", color: "var(--tf-ink-3)", dash: "2 3", points: latencyPoints(series.data.points, "p99") },
          ] },
        { name: "errors", testId: "overview.error-chart", title: "Error rate (error SERVER spans / SERVER spans)", unit: "percent", caption: b,
          series: [{ id: "err", label: "Error rate", color: "var(--tf-fault)", points: errorPoints(series.data.points) }] },
        { name: "throughput", testId: "overview.throughput-chart", title: "Requests per second (SERVER spans)", unit: "rate", caption: b,
          series: [{ id: "thr", label: "Requests/s", color: "var(--tf-ink)", points: throughputPoints(series.data.points, w.bucketSeconds) }] },
      ]} />
    </div>
  );
}
