import type { ReactNode } from "react";

/** A time axis with the drafting break (law 4) and the playhead at rest: the drawing for system states. Decorative. */
export function BreakAxis() {
  return (
    <svg viewBox="0 0 320 48" className="block h-12 w-full max-w-sm text-ink" aria-hidden="true" focusable="false">
      <line x1="0" y1="32" x2="132" y2="32" stroke="var(--tf-edge)" strokeWidth="1.5" />
      <path d="M132 32 l8 -10 l10 20 l10 -20 l8 10" fill="none" stroke="var(--tf-ink)" strokeWidth="1.75" strokeLinejoin="miter" />
      <line x1="168" y1="32" x2="320" y2="32" stroke="var(--tf-edge)" strokeWidth="1.5" />
      {[0, 40, 80, 120, 200, 240, 280, 319].map((x) => <line key={x} x1={x} y1="28" x2={x} y2="36" stroke="var(--tf-edge)" strokeWidth="1" />)}
      <rect x="308" y="4" width="4" height="40" fill="var(--tf-tape)" stroke="var(--tf-ink)" strokeWidth="1" />
    </svg>
  );
}

/** Not found and server error views (spec §12.15): what happened, safe ways onward; never a stack trace or the requested path. */
export function SystemState({ kind, title, children, actions, as = "div" }: {
  kind: "404" | "500"; title: string; children: ReactNode; actions: ReactNode; as?: "div" | "main";
}) {
  const Tag = as;
  return (
    <Tag id={as === "main" ? "main" : undefined} tabIndex={as === "main" ? -1 : undefined} role={kind === "500" ? "alert" : "status"}
      className={`max-w-2xl py-6 ${as === "main" ? "mx-auto px-4 py-20" : ""}`} data-testid={`system.${kind}`}>
      <BreakAxis />
      <h1 tabIndex={-1} className="m-0 mt-6 text-[clamp(1.5rem,3vw,2.25rem)] font-bold leading-tight [font-stretch:108%]">{title}</h1>
      <div className="mt-2 max-w-[60ch] text-ink-2">{children}</div>
      <div className="mt-6 flex flex-wrap items-center gap-3">{actions}</div>
    </Tag>
  );
}
