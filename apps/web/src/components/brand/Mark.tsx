/**
 * TRACEFLOW mark (redesign spec §6.4): three ink bars cascading like a waterfall, deliberately unequal, crossed by one
 * vertical tape-yellow playhead with a thin ink edge. 24 grid. Decorative; the wordmark or link carries the name.
 */
export function Mark({ size = 24, mono = false }: { size?: number; mono?: boolean }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      <rect x="1.5" y="3.5" width="15" height="4" rx="1" fill="var(--tf-ink)" />
      <rect x="5" y="10" width="6.5" height="4" rx="1" fill="var(--tf-ink)" />
      <rect x="8.5" y="16.5" width="14" height="4" rx="1" fill="var(--tf-ink)" />
      <rect x="13.25" y="1" width="2.5" height="22" fill={mono ? "var(--tf-paper)" : "var(--tf-tape)"} stroke="var(--tf-ink)" strokeWidth="1" />
    </svg>
  );
}
