"use client";
import { useLayoutEffect, useRef, type RefObject } from "react";

type Timing = { duration: number; easing: string; stagger?: number };
const EASE_OUT = "cubic-bezier(0.2, 0.7, 0.2, 1)", EASE_BOTH = "cubic-bezier(0.65, 0, 0.35, 1)"; // --tf-ease-out, --tf-ease-both
export const MOVE: Timing = { duration: 240, easing: EASE_OUT };
export const RESCALE: Timing = { duration: 450, easing: EASE_BOTH };
export const CONNECT: Timing = { duration: 450, easing: EASE_OUT, stagger: 40 };

/**
 * Moves `[data-flip]` items inside `ref` from where they are drawn now to where the next render puts them, with
 * transforms only. Call the returned function just before the state change. Positions are read as drawn, so new input
 * in mid-flight starts from what is on screen. `data-flip-mode`: "x" or "y" limits the move to one axis, "scale" also
 * stretches the width. Instant under reduced motion.
 */
export function useFlip(ref: RefObject<HTMLElement | null>) {
  const pending = useRef<{ from: Map<string, DOMRect>; timing: Timing } | null>(null);
  const items = () => [...(ref.current?.querySelectorAll<HTMLElement>("[data-flip]") ?? [])];
  useLayoutEffect(() => {
    const p = pending.current;
    if (!p) return;
    pending.current = null;
    const els = items();
    for (const el of els) for (const a of el.getAnimations()) a.cancel();
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const to = els.map((el) => el.getBoundingClientRect());
    els.forEach((el, i) => {
      const a = p.from.get(el.dataset.flip!), b = to[i]!, mode = el.dataset.flipMode;
      if (!a || !b.width) return;
      const dx = mode === "y" ? 0 : a.left - b.left, dy = mode === "x" ? 0 : a.top - b.top, sx = mode === "scale" ? a.width / b.width : 1;
      if (!dx && !dy && sx === 1) return;
      el.animate([{ transformOrigin: "0 0", transform: `translate(${dx}px, ${dy}px) scaleX(${sx})` }, { transformOrigin: "0 0", transform: "none" }],
        { duration: p.timing.duration, easing: p.timing.easing, delay: (p.timing.stagger ?? 0) * Number(el.dataset.flipOrder ?? 0), fill: "backwards" });
    });
  });
  return (timing: Timing) => { pending.current = { from: new Map(items().map((el) => [el.dataset.flip!, el.getBoundingClientRect()])), timing }; };
}
