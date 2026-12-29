"use client";

import { useRef, useState } from "react";
import { serviceColorVar } from "@/lib/service-color";
import { formatMs } from "@/lib/time/nanos";
import { DEMO_TRACES } from "@/content/demo-traces";
import { PARALLEL } from "./data";
import { CONNECT, useFlip } from "./use-flip";

const TREE = PARALLEL.rows.map((r) => ({ depth: r.depth, span: DEMO_TRACES.parallel.find((s) => s.id.padStart(16, "0") === r.id)! }));
const LOOSE = [...TREE].sort((a, b) => a.span.id.localeCompare(b.span.id)).map((r) => ({ ...r, depth: 1 }));

/** The same nine records by span ID, or connected by parent ID (MO-04). The list itself is reordered, so reading order follows. */
export function SpanRecords() {
  const [connected, setConnected] = useState(false);
  const [said, setSaid] = useState("");
  const list = useRef<HTMLUListElement>(null);
  const beforeMove = useFlip(list);
  const rows = connected ? TREE : LOOSE;
  const toggle = () => {
    beforeMove(CONNECT);
    setConnected(!connected);
    setSaid(connected ? "Rows are in span ID order." : "Rows are in tree order, indented under their parents.");
  };
  return (
    <div className="min-w-0">
      <button type="button" className="btn btn-large" onClick={toggle} data-testid="home.problem.connect">{connected ? "Show unordered rows" : "Connect by parent ID"}</button>
      <span role="status" className="sr-only">{said}</span>
      <ul ref={list} aria-label={connected ? "Nine spans in tree order" : "Nine spans in span ID order"} className="m-0 mt-5 list-none border-y border-edge p-0 text-sm [font-stretch:87.5%]" data-testid="home.problem.rows">
        {rows.map(({ depth, span }, i) => {
          const parent = connected ? rows.findIndex((r) => r.span.id === span.parent) : -1;
          return (
            <li key={span.id} data-flip={span.id} data-flip-order={i} data-span={span.id}
              className="relative grid h-14 grid-cols-[minmax(0,1fr)_auto] content-center items-center gap-x-4 border-b border-rule last:border-b-0 md:h-11 md:grid-cols-[minmax(0,1fr)_5.5rem_7rem_4.5rem]"
              style={{ paddingLeft: `calc(${depth - 1} * var(--indent))` }}>
              {parent >= 0 && (
                <span key="elbow" aria-hidden="true" className="tf-elbow absolute border-b-[1.5px] border-l-[1.5px] border-ink"
                  style={{ left: `calc(${depth - 2} * var(--indent) + 5px)`, width: "calc(var(--indent) - 9px)", bottom: "50%", height: `calc(${i - parent} * 100% - 12px)` }} />
              )}
              <span className="flex min-w-0 items-center gap-2">
                <span aria-hidden="true" className="tf-mark h-5 w-2.5 shrink-0 rounded-bar" style={{ background: serviceColorVar(span.service) }} />
                <b className="shrink-0 font-semibold">{span.service}</b><span className="truncate">{span.name}</span>
              </span>
              <span className="text-right font-semibold md:order-last">{formatMs(span.durMs)}</span>
              <span className="text-ink-2 max-md:col-span-2 max-md:pl-[18px] md:contents">
                <span>span <span className="mono">{span.id}</span></span>
                <span className="max-md:ml-4">{span.parent ? <>parent <span className="mono">{span.parent}</span></> : "no parent"}</span>
              </span>
            </li>
          );
        })}
      </ul>
      <p className="m-0 mt-3 text-sm text-ink-3">Same nine spans, same fields. Only the order and indentation change.</p>
    </div>
  );
}
