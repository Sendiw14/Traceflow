// R7 budgets for `/` in installed Chrome (redesign spec §16). Applied throttling, not Lighthouse's simulation, so LCP here is
// stricter than and not comparable with the Lighthouse budget. Usage: CHROME_CHANNEL=chrome BASE=… node prototypes/r7/perf.mjs
import { chromium } from "@playwright/test";
const BASE = process.env.BASE ?? "http://127.0.0.1:3100", b = await chromium.launch({ channel: process.env.CHROME_CHANNEL });
const median = (v) => [...v].sort((x, y) => x - y)[Math.floor(v.length / 2)];
const observe = () => {
  window.__m = { lcp: 0, lcpEl: "", cls: 0, fcp: 0, long: [], events: [] };
  const on = (type, fn, extra = {}) => new PerformanceObserver((l) => l.getEntries().forEach(fn)).observe({ type, buffered: true, ...extra });
  on("largest-contentful-paint", (e) => { __m.lcp = e.startTime; __m.lcpEl = e.element?.tagName + " " + (e.element?.textContent ?? "").slice(0, 30); });
  on("layout-shift", (e) => { if (!e.hadRecentInput) __m.cls += e.value; });
  on("paint", (e) => { if (e.name === "first-contentful-paint") __m.fcp = e.startTime; });
  on("longtask", (e) => __m.long.push([Math.round(e.startTime), Math.round(e.duration)]));
  on("event", (e) => { if (e.interactionId) __m.events.push([e.name, e.duration]); }, { durationThreshold: 16 });
};
async function open(viewport, cpu, net) {
  const ctx = await b.newContext({ viewport, deviceScaleFactor: viewport.width < 600 ? 1.75 : 1, isMobile: viewport.width < 600, hasTouch: viewport.width < 600 }), p = await ctx.newPage(), c = await ctx.newCDPSession(p);
  await c.send("Network.enable"); await c.send("Emulation.setCPUThrottlingRate", { rate: cpu });
  if (net) await c.send("Network.emulateNetworkConditions", { offline: false, latency: 562.5, downloadThroughput: 1474.56 * 128, uploadThroughput: 675 * 128 });
  const kinds = new Map(), bytes = {}, origins = new Set();
  c.on("Network.responseReceived", (e) => { kinds.set(e.requestId, e.type); if (/^http/.test(e.response.url)) origins.add(new URL(e.response.url).origin); });
  c.on("Network.loadingFinished", (e) => { const k = kinds.get(e.requestId); bytes[k] = (bytes[k] ?? 0) + e.encodedDataLength; });
  await p.addInitScript(observe); await p.goto(BASE + "/"); await p.waitForLoadState("networkidle"); await p.waitForTimeout(1200);
  return { p, ctx, bytes, origins };
}
const load = [];
for (let i = 0; i < 5; i++) {
  const { p, ctx, bytes, origins } = await open({ width: 412, height: 823 }, 4, true);
  const m = await p.evaluate(() => __m);
  load.push({ fcp: Math.round(m.fcp), lcp: Math.round(m.lcp), el: m.lcpEl, cls: +m.cls.toFixed(4), tbt: m.long.filter(([s]) => s > m.fcp).reduce((a, [, d]) => a + Math.max(0, d - 50), 0), longest: Math.max(0, ...m.long.map(([, d]) => d)), kb: Object.fromEntries(Object.entries(bytes).map(([k, v]) => [k, +(v / 1024).toFixed(1)])), origins: origins.size });
  await ctx.close();
}
console.log(JSON.stringify({ load: load[0], medianOf5: Object.fromEntries(["fcp", "lcp", "cls", "tbt", "longest"].map((k) => [k, median(load.map((r) => r[k]))])) }, null, 1));
{
  const { p, ctx } = await open({ width: 1440, height: 900 }, 4, false);
  const during = async (name, fn) => {
    const from = await p.evaluate(() => { __m.events.length = 0; __m.frames = 0; const f = () => { __m.frames++; __m.raf = requestAnimationFrame(f); }; f(); return performance.now(); });
    await fn();
    const r = await p.evaluate((t) => { cancelAnimationFrame(__m.raf); return { fps: Math.round(__m.frames / ((performance.now() - t) / 1000)), longTasks: __m.long.filter(([s]) => s >= t).map(([, d]) => d), worstInteraction: Math.max(0, ...__m.events.map(([, d]) => d)) }; }, from);
    console.log(name, JSON.stringify(r));
  };
  const box = await p.getByTestId("home.hero.view").boundingBox(), y = box.y + box.height / 2;
  await during("turn drag", async () => { await p.mouse.move(box.x + 6, y); await p.mouse.down(); for (let i = 0; i <= 90; i++) await p.mouse.move(box.x + 6 + (i / 90) * (box.width - 12), y); await p.mouse.up(); });
  await during("hero + page scroll", async () => { await p.mouse.move(700, 500); for (let i = 0; i < 60; i++) { await p.mouse.wheel(0, 120); await p.waitForTimeout(16); } });
  await p.locator("#walkthrough").evaluate((e) => scrollTo(0, e.getBoundingClientRect().top + scrollY)); await p.waitForTimeout(500);
  await during("walkthrough scroll", async () => { for (let i = 0; i < 60; i++) { await p.mouse.wheel(0, 25); await p.waitForTimeout(16); } });
  await during("tabs + scale", async () => { for (const i of [1, 2, 3, 4]) { await p.getByRole("tab").nth(i).click(); await p.waitForTimeout(550); } await p.getByLabel("Same scale").check(); await p.waitForTimeout(600); });
  await during("connect rows", async () => { await p.getByTestId("home.problem.connect").click(); await p.waitForTimeout(700); });
  await during("specimen views", async () => { for (const n of ["tree", "table", "waterfall"]) { await p.getByTestId("home.specimen.parallel").getByRole("button", { name: n }).click(); await p.waitForTimeout(300); } });
  await ctx.close();
}
await b.close();
