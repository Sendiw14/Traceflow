import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";
import { describe, expect, it } from "vitest";

// Redesign spec §6 and §22: tokens.css is the only source of colour in src/, and it matches the CI colour script.
const SRC = join(__dirname, "..");
const TOKENS = readFileSync(join(__dirname, "tokens.css"), "utf8");
const SCRIPT = readFileSync(join(SRC, "../../../docs/design/tools/contrast.py"), "utf8");

function files(dir: string): string[] {
  return readdirSync(dir).flatMap((f) => {
    const p = join(dir, f);
    if (statSync(p).isDirectory()) return f === "generated" || f === "assets" ? [] : files(p);
    return /\.(tsx?|css)$/.test(f) && !/\.test\.tsx?$/.test(f) ? [p] : [];
  });
}

const RAW = /(?<![\w&/])#(?:[0-9a-fA-F]{8}|[0-9a-fA-F]{6}|[0-9a-fA-F]{3,4})\b|\b(?:rgba?|hsla?|oklch|oklab|lab|lch)\(/g;

describe("design tokens", () => {
  it("no raw colour values in src/ outside styles/tokens.css", () => {
    const hits = files(SRC)
      .filter((f) => !f.endsWith(join("styles", "tokens.css")))
      .flatMap((f) => [...readFileSync(f, "utf8").matchAll(RAW)].map((m) => `${relative(SRC, f)}: ${m[0]}`));
    expect(hits).toEqual([]);
  });

  it("tokens.css colours equal the values the CI colour script checks", () => {
    const css = Object.fromEntries([...TOKENS.matchAll(/--tf-([a-z0-9-]+):\s*(#[0-9A-Fa-f]{6});/g)].map((m) => [m[1], m[2]!.toUpperCase()]));
    const py = Object.fromEntries([...SCRIPT.matchAll(/"([a-z0-9-]+)": "(#[0-9A-F]{6})"/g)].map((m) => [m[1], m[2]]));
    const svc = [...(/SERVICE = \[([^\]]+)\]/.exec(SCRIPT)?.[1] ?? "").matchAll(/#[0-9A-F]{6}/g)].map((m) => m[0]);
    for (const [k, v] of Object.entries(py)) expect(css[k], k).toBe(v);
    expect(svc).toHaveLength(6);
    svc.forEach((v, i) => expect(css[`svc-${i}`], `svc-${i}`).toBe(v));
  });
});
