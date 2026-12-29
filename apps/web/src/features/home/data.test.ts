import { describe, expect, it } from "vitest";
import { DEMO_TRACES, SCENARIOS } from "@/content/demo-traces";
import { openAt } from "@/features/solid-time/geometry";
import { formatMs } from "@/lib/time/nanos";
import { edgesOf, extent, LONGEST_MS, nearestRank, overlap, PARALLEL, PARALLEL_EDGES, selectWindow, serverDurations, SLOW_RATIO } from "./data";
import { gather } from "./gather";

describe("numbers stated on the home page", () => {
  it("hero: 23.1 ms root, two SELECT stock calls covering 0.6 to 22.3 ms", () => {
    expect(formatMs(extent("parallel").ms)).toBe("23.1 ms");
    const w = selectWindow();
    expect([w.count, w.from, +w.to.toFixed(1)]).toEqual([2, 0.6, 22.3]);
  });
  it("hero readout: 1 span open at 0, 9 at 12.0 ms, none at the end", () => {
    expect([0, 12, 23.1].map((t) => openAt(PARALLEL, t).length)).toEqual([1, 9, 0]);
  });
  it("five requests: 26.6 ms against 828 ms, about 31 times; only the missing-parent trace is estimated", () => {
    expect(formatMs(extent("normal").ms)).toBe("26.6 ms");
    expect(formatMs(LONGEST_MS)).toBe("828 ms");
    expect(SLOW_RATIO).toBe(31);
    expect(SCENARIOS.filter((s) => extent(s).estimated)).toEqual(["missing-parent"]);
  });
  it("bracket: only the parallel trace has overlapping branches, open together from 0.4 to 22.6 ms over six rows", () => {
    const o = overlap("parallel")!;
    expect([o.fromRow, o.toRow, o.from, +o.to.toFixed(1)]).toEqual([3, 8, 0.4, 22.6]);
    expect(SCENARIOS.filter((s) => overlap(s))).toEqual(["parallel"]);
  });
  it("latency specimen: SERVER spans 4, 5, 6; orders p50 22.6 ms; p95 and p99 withheld", () => {
    expect((["gateway", "orders", "inventory"] as const).map((s) => serverDurations(s).length)).toEqual([4, 5, 6]);
    const orders = serverDurations("orders");
    expect(nearestRank(orders, 50)).toBe(22.6);
    expect(nearestRank(orders, 95)).toBeNull();
    expect(nearestRank(orders, 99)).toBeNull();
  });
  it("nearest rank appears exactly at the sample floor", () => {
    const upTo = (n: number) => Array.from({ length: n }, (_, i) => i + 1);
    expect([nearestRank([], 50), nearestRank(upTo(19), 95), nearestRank(upTo(20), 95), nearestRank(upTo(99), 99), nearestRank(upTo(100), 99)]).toEqual([null, null, 19, null, 99]);
  });
  it("map specimen: gateway to orders 1 pair, orders to inventory 2; a missing parent makes no edge", () => {
    expect(PARALLEL_EDGES).toEqual([{ source: "gateway", target: "orders", pairs: 1 }, { source: "orders", target: "inventory", pairs: 2 }]);
    expect(edgesOf(DEMO_TRACES["missing-parent"].filter((s) => s.service === "gateway"))).toEqual([]);
  });
});

describe("gather (MO-07)", () => {
  for (const frame of [{ w: 760, h: 440, vertical: false }, { w: 300, h: 460, vertical: true }]) {
    it(`${frame.vertical ? "vertical" : "horizontal"}: lengths stay proportional to time and inside the frame at every step`, () => {
      for (const p of [0, 0.25, 0.4, 0.5, 0.75, 1]) {
        const g = gather(PARALLEL, PARALLEL_EDGES, p, frame), k = g.bars[0]!.w / 23.1;
        g.bars.forEach((b, i) => expect(b.w / k).toBeCloseTo(Number(PARALLEL.rows[i]!.span!.duration_nano) / 1e6, 6));
        for (const b of [...g.bars, ...g.nodes]) { expect(b.x).toBeGreaterThanOrEqual(0); expect(b.x + b.w).toBeLessThanOrEqual(frame.w + 1e-6); expect(b.y + b.h).toBeLessThanOrEqual(frame.h + 1e-6); }
      }
    });
    it(`${frame.vertical ? "vertical" : "horizontal"}: starts as the waterfall, ends with each bar inside its own service's node`, () => {
      expect(gather(PARALLEL, PARALLEL_EDGES, 0, frame).bars.map((b) => b.id)).toEqual(PARALLEL.rows.map((r) => r.id));
      const g = gather(PARALLEL, PARALLEL_EDGES, 1, frame);
      for (const b of g.bars) {
        const n = g.nodes.find((x) => x.service === b.service)!;
        expect(b.x).toBeGreaterThanOrEqual(n.x); expect(b.x + b.w).toBeLessThanOrEqual(n.x + n.w);
        expect(b.y).toBeGreaterThanOrEqual(n.y); expect(b.y + b.h).toBeLessThanOrEqual(n.y + n.h);
      }
      expect([g.gathered, g.drawn]).toEqual([1, 1]);
    });
  }
});
