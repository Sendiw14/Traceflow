// R7 evidence: every home chapter at seven widths, the stages at five scroll points, and the reduced-motion and
// no-JavaScript pages. Against the local-dev server from `sh e2e/serve.sh` (3100), or BASE=…; OUT=… writes elsewhere.
// CHROME_CHANNEL=chrome uses an installed Chrome instead of Playwright's Chromium.
import { chromium } from "@playwright/test";
import { mkdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
const OUT = process.env.OUT ?? fileURLToPath(new URL("../../../../docs/testing/screenshots/r7-home/", import.meta.url));
const B = process.env.BASE ?? "http://127.0.0.1:3100";
const only = process.env.WIDTHS?.split(",").map(Number);
mkdirSync(OUT, { recursive: true });
const b = await chromium.launch({ channel: process.env.CHROME_CHANNEL });
const type = process.env.FORMAT ?? "png", opts = type === "jpeg" ? { type, quality: 70 } : { type };
const open = async (ctx) => { const p = await ctx.newPage(); await p.goto(B + "/"); await p.waitForLoadState("networkidle"); await p.waitForTimeout(1000); return p; };
const HEIGHT = { 320: 640, 360: 640, 375: 812, 768: 1024, 1024: 768, 1440: 900, 1920: 1080 };

await Promise.all(Object.entries(HEIGHT).filter(([w]) => !only || only.includes(Number(w))).map(async ([w, height]) => {
  const width = Number(w), ctx = await b.newContext({ viewport: { width, height } }), p = await open(ctx);
  await p.screenshot({ path: `${OUT}first-view-${width}.${type}`, ...opts });
  const wide = await p.evaluate(() => document.documentElement.scrollWidth - innerWidth);
  if (wide > 0) console.log(`OVERFLOW ${width}: ${wide}px`);
  if (width === 1440) for (const [name, id] of [["hero", "home.hero"], ["walkthrough", "home.walkthrough"]]) for (const at of [25, 50, 75, 100]) {
    await p.evaluate(([id, at]) => { const el = document.querySelector(`[data-testid="${id}"] .stage\\:h-\\[220vh\\], [data-testid="${id}"] .stage\\:h-\\[230vh\\]`), r = el.getBoundingClientRect(); scrollTo(0, scrollY + r.top - 64 + (r.height - innerHeight + 64) * at / 100); }, [id, at]);
    await p.waitForTimeout(250); await p.screenshot({ path: `${OUT}${name}-scroll-${at}-${width}.${type}`, ...opts });
  }
  await p.evaluate(() => scrollTo(0, 0)); await p.waitForTimeout(200);
  await p.screenshot({ path: `${OUT}full-${width}.${type}`, fullPage: true, ...opts });
  await ctx.close();
}));
await Promise.all([["reduced-motion", { reducedMotion: "reduce" }], ["no-js", { javaScriptEnabled: false }]].flatMap(([name, o]) => [375, 1440].filter((w) => !only || only.includes(w)).map(async (width) => {
  const ctx = await b.newContext({ viewport: { width, height: 900 }, ...o }), p = await open(ctx);
  await p.screenshot({ path: `${OUT}${name}-${width}.${type}`, fullPage: true, ...opts }); await ctx.close();
})));
await b.close();
console.log("done");
