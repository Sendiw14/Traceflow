/**
 * Time-window zoom for the trace view (redesign spec §12.9). Pure: a window is a [from, to] fraction of the trace
 * axis. Changes only on explicit actions; selection and refresh never move it.
 */
export type Win = { from: number; to: number };
export const FULL: Win = { from: 0, to: 1 };
export const MIN_WIDTH = 1 / 4096;

const clampWin = (from: number, to: number): Win => {
  let w = Math.max(MIN_WIDTH, Math.min(1, to - from));
  let f = Math.max(0, Math.min(1 - w, from));
  if (!Number.isFinite(f)) f = 0;
  if (!Number.isFinite(w)) w = 1;
  return { from: f, to: f + w };
};
export const isFull = (w: Win) => w.from <= 0 && w.to >= 1;
export const zoomIn = (w: Win, center = (w.from + w.to) / 2): Win => { const h = (w.to - w.from) / 4; return clampWin(center - h, center + h); };
export const zoomOut = (w: Win): Win => { const c = (w.from + w.to) / 2, h = w.to - w.from; return clampWin(c - h, c + h); };
export const panBy = (w: Win, dir: -1 | 1): Win => { const step = (w.to - w.from) / 2; return clampWin(w.from + dir * step, w.to + dir * step); };
export const fromDrag = (a: number, b: number): Win => clampWin(Math.min(a, b), Math.max(a, b));

/** Window in nanoseconds over an axis. */
export function windowNs(axis: { start: bigint; end: bigint }, w: Win) {
  const range = Number(axis.end - axis.start);
  return { start: axis.start + BigInt(Math.round(range * w.from)), end: axis.start + BigInt(Math.round(range * w.to)) };
}

/** "Nice" tick offsets (1, 2, 5 × 10^n ns) inside [start, end), at most `max` of them, measured from the trace start. */
export function ticks(traceStart: bigint, start: bigint, end: bigint, max: number): bigint[] {
  const range = Number(end - start);
  if (range <= 0 || max < 1) return [];
  const raw = range / max;
  const pow = Math.pow(10, Math.floor(Math.log10(raw)));
  const step = [1, 2, 5, 10].map((m) => m * pow).find((s) => range / s <= max) ?? 10 * pow;
  const s = BigInt(Math.max(1, Math.round(step)));
  const off0 = start - traceStart;
  const first = off0 <= 0n ? 0n : ((off0 + s - 1n) / s) * s; // first multiple of the step at or after the window start
  const out: bigint[] = [];
  for (let o = first; traceStart + o <= end && out.length < max + 1; o += s) out.push(o);
  return out;
}

export type Placed = { leftPct: number; widthPct: number; clipStart: boolean; clipEnd: boolean; outside: boolean; label: "inside" | "after" | "before" };

/** Bar within a window, in percent; clipped sides are marked; the duration label never leaves the plot. */
export function placeBar(spanStart: bigint, spanEnd: bigint, win: { start: bigint; end: bigint }): Placed {
  const range = Number(win.end - win.start) || 1;
  const outside = spanEnd < win.start || spanStart > win.end;
  const l = Math.max(0, Math.min(100, (Number(spanStart - win.start) / range) * 100));
  const r = Math.max(0, Math.min(100, (Number(spanEnd - win.start) / range) * 100));
  const widthPct = Math.max(0, r - l);
  const label = widthPct >= 28 ? "inside" : r <= 72 ? "after" : "before";
  return { leftPct: l, widthPct, clipStart: spanStart < win.start && !outside, clipEnd: spanEnd > win.end && !outside, outside, label };
}
