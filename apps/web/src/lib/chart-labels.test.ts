import { describe, expect, it } from "vitest";
import { endLabels } from "./chart-labels";

describe("endLabels", () => {
  it("separates coinciding series and keeps them inside the plot", () => {
    const r = endLabels([{ id: "p95", label: "p95", pct: 40 }, { id: "p99", label: "p99", pct: 40 }, { id: "p50", label: "p50", pct: 95 }, { id: "none", label: "x", pct: null }]);
    expect(r.map((l) => l.id)).toEqual(["p95", "p99", "p50"]);
    expect(r[1]!.pct - r[0]!.pct).toBeGreaterThanOrEqual(9);
    expect(Math.max(...r.map((l) => l.pct))).toBeLessThanOrEqual(100);
  });
});
