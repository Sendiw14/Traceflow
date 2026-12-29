"use client";
import { useEffect, useEffectEvent, type RefObject } from "react";

/** Must equal the `stage` variant in app/globals.css: where scroll stages are pinned (redesign spec §7.3). */
const STAGE = "(min-width: 1024px) and (min-height: 640px) and (prefers-reduced-motion: no-preference) and (scripting: enabled)";
export const HEADER = 64;

/**
 * Progress (0 to 1) of a pinned stage. Native scrolling only: passive listener, one animation frame per event burst,
 * active only while the stage is on screen and pinning is enabled.
 */
export function useStage(ref: RefObject<HTMLElement | null>, onProgress: (p: number) => void) {
  const report = useEffectEvent(onProgress);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const mq = window.matchMedia(STAGE);
    let frame = 0, visible = false;
    const read = () => {
      frame = 0;
      const r = el.getBoundingClientRect(), range = r.height - (window.innerHeight - HEADER);
      if (range > 0) report(Math.min(1, Math.max(0, (HEADER - r.top) / range)));
    };
    const queue = () => { if (visible && mq.matches && !frame) frame = requestAnimationFrame(read); };
    // The observer also fires when a jump (anchor, reload, back) carries the stage past the viewport, so it ends at 0 or 1.
    const io = new IntersectionObserver(([e]) => { visible = e!.isIntersecting; if (mq.matches) read(); });
    io.observe(el);
    window.addEventListener("scroll", queue, { passive: true });
    window.addEventListener("resize", queue);
    return () => { io.disconnect(); cancelAnimationFrame(frame); window.removeEventListener("scroll", queue); window.removeEventListener("resize", queue); };
  }, [ref]);
}
