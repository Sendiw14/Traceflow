"use client";

import { useLayoutEffect, useRef } from "react";

/**
 * Onboarding status drawing (spec §12.7, MO-18). Waiting: a break symbol on the time axis. Connected: a solid ok bar.
 * The first time a browser session sees "connected", the break closes into the bar in 450 ms (Web Animations API,
 * started before the first paint, so nothing flickers; the text is already there). Reduced motion: static. Decorative.
 */
export function ConnectMark({ connected }: { connected: boolean }) {
  const bar = useRef<SVGRectElement>(null);
  const brk = useRef<SVGPathElement>(null);
  useLayoutEffect(() => {
    if (!connected || !bar.current || !brk.current) return;
    try {
      if (sessionStorage.getItem("tf:connected-seen")) return;
      sessionStorage.setItem("tf:connected-seen", "1");
    } catch { return; }
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const opts = { duration: 450, easing: "cubic-bezier(.65,0,.35,1)" };
    const a = bar.current.animate([{ transform: "scaleX(0)" }, { transform: "scaleX(1)" }], opts);
    const b = brk.current.animate([{ opacity: 1 }, { opacity: 0 }], opts);
    return () => { a.cancel(); b.cancel(); };
  }, [connected]);
  return (
    <svg viewBox="0 0 160 24" className="block h-6 w-40" aria-hidden="true" focusable="false">
      <line x1="0" y1="12" x2="160" y2="12" stroke="var(--tf-edge)" strokeWidth="1" />
      <path ref={brk} d="M58 12 l6 -7 l8 14 l8 -14 l6 7" fill="none" stroke="var(--tf-ink)" strokeWidth="1.75" style={{ opacity: connected ? 0 : 1 }} />
      <rect ref={bar} x="20" y="8" width="120" height="8" rx="2" fill="var(--tf-ok)"
        style={{ transformBox: "fill-box", transformOrigin: "center", transform: connected ? "scaleX(1)" : "scaleX(0)" }} />
    </svg>
  );
}
