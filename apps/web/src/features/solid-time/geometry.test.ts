import { describe, expect, it } from "vitest";
import { DEMO_TRACES, SCENARIOS } from "@/content/demo-traces";
import { buildTree, flatten, parentIds } from "@/lib/trace-tree";
import { demoSpans } from "./demo";
import { layout, openAt, PORTRAIT_POSE, project } from "./geometry";

const VIEW = { width: 960, height: 420 };
const TS = [0, 0.25, 0.5, 0.75, 1];
const len = ([a, b]: [{ u: number; v: number }, { u: number; v: number }]) => Math.hypot(b.u - a.u, b.v - a.v);

describe.each(SCENARIOS)("Turn geometry, scenario %s (spec §8.2, AC-11)", (scenario) => {
  const spans = demoSpans(DEMO_TRACES[scenario]);
  const L = layout(spans);

  it.each(TS)("projected X lengths keep exact duration ratios at t = %s", (t) => {
    for (const pose of [undefined, PORTRAIT_POSE]) {
      const boxes = project(L, t, VIEW, pose).boxes.filter((b) => b.durMs > 0);
      const ref = boxes[0]!;
      for (const b of boxes) expect(len(b.xEdge) / len(ref.xEdge)).toBeCloseTo(b.durMs / ref.durMs, 3);
    }
  });

  it("at t = 1 it is the product waterfall: x = x0 + k*start, width = k*dur (0.5 px), rows in flattened order", () => {
    const p = project(L, 1, VIEW);
    const k = p.pxPerMs;
    expect(k).toBeCloseTo(VIEW.width / L.spanMs, 6);
    for (const b of p.boxes) {
      const front = b.faces.find((f) => f.kind === "front")!;
      expect(b.faces.map((f) => f.kind)).toEqual(["front"]); // depth collapses
      expect(Math.abs(front.points[0]!.u - (0 + k * b.startMs))).toBeLessThan(0.5);
      expect(Math.abs(front.points[1]!.u - front.points[0]!.u - k * b.durMs)).toBeLessThan(0.5);
    }
    const roots = buildTree(spans);
    const expected = flatten(roots, parentIds(roots)).map((r) => r.node.id);
    expect(L.rows.map((r) => r.id)).toEqual(expected);
    const byRowTop = [...p.boxes].sort((a, b) => a.faces[0]!.points[0]!.v - b.faces[0]!.points[0]!.v).map((b) => b.id);
    expect(byRowTop).toEqual(expected.filter((id) => p.boxes.some((b) => b.id === id)));
  });

  it("is deterministic", () => {
    for (const t of TS) expect(JSON.stringify(project(layout(demoSpans(DEMO_TRACES[scenario])), t, VIEW).boxes)).toBe(JSON.stringify(project(L, t, VIEW).boxes));
  });

  it("keeps every box inside the viewport at every t", () => {
    for (const t of TS) for (const b of project(L, t, VIEW).boxes) for (const f of b.faces) for (const pt of f.points) {
      expect(pt.u).toBeGreaterThanOrEqual(-0.5); expect(pt.u).toBeLessThanOrEqual(VIEW.width + 0.5);
      expect(pt.v).toBeGreaterThanOrEqual(-0.5); expect(pt.v).toBeLessThanOrEqual(VIEW.height + 0.5);
    }
  });
});

describe("Turn layers and honesty", () => {
  it("layers are services in order of first appearance; the parallel trace has 9 spans, 3 services, a 23.1 ms root", () => {
    const L = layout(demoSpans(DEMO_TRACES.parallel));
    expect(L.layers).toEqual(["gateway", "orders", "inventory"]);
    expect(L.rows).toHaveLength(9);
    expect(project(L, 0, VIEW).rootDimension?.ms).toBeCloseTo(23.1, 6);
  });
  it("a missing parent is a break row, never a box", () => {
    const p = project(layout(demoSpans(DEMO_TRACES["missing-parent"])), 0, VIEW);
    expect(p.orphanRows).toHaveLength(1);
    expect(p.boxes).toHaveLength(5);
    expect(p.rootDimension).toBeNull();
  });
});

describe("open spans readout (spec §8.4)", () => {
  const L = layout(demoSpans(DEMO_TRACES.parallel));
  it("counts start <= T < end, including the edges", () => {
    expect(openAt(L, 0).map((s) => s.name)).toEqual(["GET /checkout"]);
    expect(openAt(L, 12)).toHaveLength(9);
    expect(openAt(L, 23.1)).toHaveLength(0);
    expect(openAt(L, 23.0999).map((s) => s.name)).toEqual(["GET /checkout", "GET"]); // root and the gateway client both end at 23.1
  });
  it("the caption's numbers come from the data: the two SELECT stock calls cover 0.6 to 22.3 ms", () => {
    const sel = layout(demoSpans(DEMO_TRACES.parallel)).rows.flatMap((r) => (r.span?.name === "SELECT stock" ? [r.span] : []));
    const start = Math.min(...sel.map((s) => Number(BigInt(s.start_unix_nano) - L.t0) / 1e6));
    const end = Math.max(...sel.map((s) => Number(BigInt(s.end_unix_nano) - L.t0) / 1e6));
    expect([start, end]).toEqual([0.6, 22.3]);
  });
});
