import type { SpanT } from "@/lib/trace-tree";
import type { DemoSpan } from "@/content/demo-traces";

const T0 = 1_763_800_000_000_000_000n; // arbitrary fixed epoch for the captured demo shapes
const id16 = (short: string) => short.padStart(16, "0");

/** The captured demo spans (src/content/demo-traces.ts) as API spans, unchanged in name, timing and parentage. */
export function demoSpans(tpl: DemoSpan[]): SpanT[] {
  return tpl.map((d) => {
    const start = T0 + BigInt(Math.round(d.startMs * 1000)) * 1000n, dur = BigInt(Math.round(d.durMs * 1000)) * 1000n;
    return {
      span_id: id16(d.id), parent_span_id: d.parent ? id16(d.parent) : null, parent_present: d.parentPresent,
      name: d.name, kind: d.kind, start_unix_nano: String(start), end_unix_nano: String(start + dur), duration_nano: String(dur),
      status: { code: d.status }, service_name: d.service, resource_ref: 0, scope_ref: 0,
      attribute_count: 0, event_count: 0, link_count: 0, quality: { negative_duration: false, zero_duration: dur === 0n, truncated: false },
    };
  });
}
