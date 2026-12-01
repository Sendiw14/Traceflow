"use client";

import { useState } from "react";
import { TimeSeriesChart, type ChartSeries, type Unit } from "@/components/charts/TimeSeriesChart";

export type AlignedChart = { name: string; title: string; caption: string; unit: Unit; series: ChartSeries[]; testId: string; note?: string };

/** Small multiples on one time axis with a shared cursor (spec §12.6): one pointer or arrow key reads all charts at the same bucket. */
export function AlignedCharts({ charts, bucketSeconds }: { charts: AlignedChart[]; bucketSeconds: number }) {
  const [cursor, setCursor] = useState<number | null>(null);
  return (
    <div className="divide-y divide-rule border-y border-rule">
      {charts.map((c) => (
        <section key={c.name} className="py-4" data-testid={c.testId} aria-label={c.title}>
          <TimeSeriesChart name={c.name} title={c.title} caption={c.caption} unit={c.unit} series={c.series} bucketSeconds={bucketSeconds} cursor={cursor} onCursor={setCursor} />
          {c.note && <p className="m-0 mt-1 text-sm text-ink-3">{c.note}</p>}
        </section>
      ))}
    </div>
  );
}
