import { describe, expect, it } from "vitest";
import { fromDrag, FULL, isFull, MIN_WIDTH, panBy, placeBar, ticks, windowNs, zoomIn, zoomOut } from "./trace-zoom";

describe("zoom window", () => {
  it("zooms in around the centre, out back to full, never past the edges", () => {
    const a = zoomIn(FULL);
    expect(a).toEqual({ from: 0.25, to: 0.75 });
    expect(zoomOut(a)).toEqual(FULL);
    expect(zoomOut(FULL)).toEqual(FULL);
    expect(isFull(zoomOut(zoomOut(a)))).toBe(true);
  });
  it("pans by half a window and stops at either end", () => {
    const a = zoomIn(FULL);
    expect(panBy(a, -1)).toEqual({ from: 0, to: 0.5 });
    expect(panBy(panBy(a, 1), 1)).toEqual({ from: 0.5, to: 1 });
  });
  it("drag selects in either direction with a minimum width", () => {
    expect(fromDrag(0.6, 0.2)).toEqual({ from: 0.2, to: 0.6 });
    expect(fromDrag(0.5, 0.5).to - fromDrag(0.5, 0.5).from).toBeCloseTo(MIN_WIDTH, 12);
    let w = FULL; for (let i = 0; i < 40; i++) w = zoomIn(w);
    expect(w.to - w.from).toBeGreaterThanOrEqual(MIN_WIDTH - 1e-15);
  });
  it("maps to nanoseconds", () => {
    expect(windowNs({ start: 1000n, end: 2000n }, { from: 0.25, to: 0.5 })).toEqual({ start: 1250n, end: 1500n });
  });
});

describe("ticks", () => {
  it("uses 1-2-5 steps, at most `max`, offsets from the trace start", () => {
    const t = ticks(0n, 0n, 23_100_000n, 5);
    expect(t).toEqual([0n, 5_000_000n, 10_000_000n, 15_000_000n, 20_000_000n]);
    expect(ticks(0n, 0n, 23_100_000n, 4).length).toBeLessThanOrEqual(5);
  });
  it("starts at the first step inside a zoomed window", () => {
    expect(ticks(0n, 6_000_000n, 9_000_000n, 4)).toEqual([6_000_000n, 7_000_000n, 8_000_000n, 9_000_000n]);
  });
});

describe("placeBar", () => {
  const win = { start: 0n, end: 100n };
  it("places, clips and labels without leaving the plot", () => {
    expect(placeBar(10n, 20n, win)).toMatchObject({ leftPct: 10, widthPct: 10, clipStart: false, clipEnd: false, outside: false, label: "after" });
    expect(placeBar(80n, 95n, win).label).toBe("before");
    expect(placeBar(10n, 90n, win).label).toBe("inside");
    expect(placeBar(-10n, 50n, win)).toMatchObject({ leftPct: 0, widthPct: 50, clipStart: true });
    expect(placeBar(50n, 150n, win)).toMatchObject({ widthPct: 50, clipEnd: true });
    expect(placeBar(150n, 160n, win).outside).toBe(true);
  });
});
