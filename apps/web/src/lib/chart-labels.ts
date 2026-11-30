/** Direct end labels for chart series (spec §6.1, §13): placed at each series' last value, pushed apart so coinciding series stay identifiable. Positions are percent of the plot height. */
export function endLabels<T extends { id: string; label: string; pct: number | null }>(items: T[], minGap = 9): (T & { pct: number })[] {
  const placed = items.filter((i): i is T & { pct: number } => i.pct !== null).sort((a, b) => a.pct - b.pct).map((i) => ({ ...i }));
  for (let i = 1; i < placed.length; i++) if (placed[i]!.pct - placed[i - 1]!.pct < minGap) placed[i]!.pct = placed[i - 1]!.pct + minGap;
  const overflow = (placed[placed.length - 1]?.pct ?? 0) - 100;
  if (overflow > 0) for (const p of placed) p.pct -= overflow; // keep the stack inside the plot
  return placed;
}
