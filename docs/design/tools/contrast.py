#!/usr/bin/env python3
"""Solid Time colour checks (redesign spec §6.1). Stdlib only.

  python3 docs/design/tools/contrast.py           print the tables
  python3 docs/design/tools/contrast.py --check   exit 1 on any failure (CI)

Checks: text contrast >= 4.5 (WCAG 1.4.3), non-text >= 3.0 (1.4.11) where a token is used as the only boundary or
mark, service colours >= 4.9 on paper/bench/wash with white text >= 5.5, and that no service colour comes closer than
11.5 to `fault` in normal vision or Machado 2009 protan/deutan/tritan simulation (severity 1.0, linear sRGB, clipped
0..1, Euclidean distance in OKLab x 100). Keep the values in sync with apps/web/src/styles/tokens.css
(apps/web/src/styles/tokens.test.ts fails if they drift).
"""
import sys

TOKENS = {
    "paper": "#FFFFFF", "bench": "#F1F2F6", "rule": "#D8DAE5", "edge": "#74788F", "ink": "#171A45",
    "ink-2": "#3B3F6B", "ink-3": "#565B80", "tape": "#FFD21F", "wash": "#FFF1B8", "fault": "#B8201E",
    "fault-wash": "#FCEAE9", "ok": "#0A6641",
}
SERVICE = ["#7445CE", "#4F6473", "#6E2B58", "#2A5CDA", "#3A2A8C", "#00756E"]  # slots 0..5
CVD_MIN = 11.5

def _lin(c):
    c /= 255
    return c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4

def rgb(h):
    h = h.lstrip("#")
    return tuple(int(h[i:i + 2], 16) for i in (0, 2, 4))

def lum(h):
    r, g, b = (_lin(c) for c in rgb(h))
    return 0.2126 * r + 0.7152 * g + 0.0722 * b

def ratio(a, b):
    x, y = sorted((lum(a), lum(b)), reverse=True)
    return (x + 0.05) / (y + 0.05)

# Machado, Oliveira & Fernandes 2009, severity 1.0, applied to linear sRGB.
MACHADO = {
    "protan": ((0.152286, 1.052583, -0.204868), (0.114503, 0.786281, 0.099216), (-0.003882, -0.048116, 1.051998)),
    "deutan": ((0.367322, 0.860646, -0.227968), (0.280085, 0.672501, 0.047413), (-0.011820, 0.042940, 0.968881)),
    "tritan": ((1.255528, -0.076749, -0.178779), (-0.078411, 0.930809, 0.147602), (0.004733, 0.691367, 0.303900)),
}

def simulate(lin, kind):
    if kind == "normal":
        return lin
    m = MACHADO[kind]
    return tuple(min(1.0, max(0.0, sum(m[i][j] * lin[j] for j in range(3)))) for i in range(3))

def oklab(lin):  # Ottosson 2020
    r, g, b = lin
    l = 0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b
    m = 0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b
    s = 0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b
    l, m, s = (v ** (1 / 3) for v in (l, m, s))
    return (0.2104542553 * l + 0.7936177850 * m - 0.0040720468 * s,
            1.9779984951 * l - 2.4285922050 * m + 0.4505937099 * s,
            0.0259040371 * l + 0.7827717662 * m - 0.8086757660 * s)

def cvd_distance(a, b, kind):
    pa, pb = (oklab(simulate(tuple(_lin(c) for c in rgb(h)), kind)) for h in (a, b))
    return 100 * sum((x - y) ** 2 for x, y in zip(pa, pb)) ** 0.5

T = TOKENS
# (label, foreground, background, minimum)
RULES = [(f"{fg} on {bg}", T[fg], T[bg], 4.5) for fg in ("ink", "ink-2", "ink-3", "fault", "ok") for bg in ("paper", "bench", "wash")]
RULES += [("ink on fault-wash", T["ink"], T["fault-wash"], 4.5), ("fault on fault-wash", T["fault"], T["fault-wash"], 4.5),
          ("ink on tape (primary button, playhead tag)", T["ink"], T["tape"], 4.5), ("paper on ink (demo band)", T["paper"], T["ink"], 4.5),
          ("edge on paper (control border, axis)", T["edge"], T["paper"], 3.0), ("edge on bench", T["edge"], T["bench"], 3.0),
          ("ink focus ring on paper", T["ink"], T["paper"], 3.0), ("tape focus ring on ink", T["tape"], T["ink"], 3.0)]
for i, s in enumerate(SERVICE):
    RULES += [(f"service {i} on {bg}", s, T[bg], 4.9) for bg in ("paper", "bench", "wash")]
    RULES.append((f"white on service {i}", "#FFFFFF", s, 5.5))
DECORATIVE = [("rule on paper (decorative only)", T["rule"], T["paper"]), ("tape on paper (never text, never the only cue)", T["tape"], T["paper"])]

def main(check):
    failures = []
    print("## Contrast\n| pair | ratio | min | |\n|---|---|---|---|")
    for label, fg, bg, need in RULES:
        r = ratio(fg, bg)
        ok = r >= need
        failures += [] if ok else [f"{label}: {r:.2f} < {need}"]
        print(f"| {label} | {r:.2f} | {need} | {'PASS' if ok else 'FAIL'} |")
    print("\n## Decorative / exempt (no minimum)")
    for label, fg, bg in DECORATIVE:
        print(f"| {label} | {ratio(fg, bg):.2f} |")
    print(f"\n## Service colour distance to fault (OKLab x 100, min {CVD_MIN})\n| slot | normal | protan | deutan | tritan |\n|---|---|---|---|---|")
    worst = (1e9, "")
    for i, s in enumerate(SERVICE):
        ds = {k: cvd_distance(s, T["fault"], k) for k in ("normal", "protan", "deutan", "tritan")}
        for k, d in ds.items():
            worst = min(worst, (d, f"slot {i} {s} {k}"))
            if d < CVD_MIN:
                failures.append(f"service {i} vs fault under {k}: {d:.3f} < {CVD_MIN}")
        print(f"| {i} {s} | " + " | ".join(f"{ds[k]:.3f}" for k in ("normal", "protan", "deutan", "tritan")) + " |")
    print(f"\nClosest: {worst[0]:.3f} ({worst[1]})")
    if failures:
        print("\nFAILURES:\n" + "\n".join(failures))
    if check and failures:
        sys.exit(1)

if __name__ == "__main__":
    main("--check" in sys.argv)
