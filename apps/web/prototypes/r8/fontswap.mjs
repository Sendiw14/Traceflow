// Worst-case font swap (AC-15): every font arrives 600 ms late, on every route, at 375, 412 (the width Lighthouse uses), 1440 and 1920. Prints each layout shift.
import { chromium } from "@playwright/test";
const b = await chromium.launch(), T = process.env.TRACE;
const routes = ["/", "/docs", "/docs/getting-started", "/docs/instrumentation", "/docs/architecture", "/docs/deployment", "/docs/security", "/demo", `/demo/traces/${T}`, "/app", "/app/onboarding", "/app/traces", `/app/traces/${T}`, "/app/services", "/app/services/orders", "/app/map", "/app/analytics", "/app/settings", "/no-such-page"];
const jobs = routes.flatMap((u) => (process.env.WIDTHS ?? "375,412,1440,1920").split(",").map(Number).map((w) => [u, w])), res = [];
await Promise.all(Array.from({ length: 6 }, async () => { while (jobs.length) {
  const [u, w] = jobs.shift(), p = await b.newPage({ viewport: { width: w, height: 900 } });
  await p.route("**/*.woff2", async (r) => { await new Promise((f) => setTimeout(f, 600)); await r.continue(); });
  await p.addInitScript(() => { window.__s = []; new PerformanceObserver((l) => { for (const e of l.getEntries()) window.__s.push([+e.value.toFixed(4), Math.round(e.startTime), e.sources.slice(0, 4).map((s) => { const n = s.node?.nodeType === 3 ? s.node.parentElement : s.node; return `${n?.tagName}"${(n?.textContent ?? "").slice(0, 25)}" ${Math.round(s.previousRect.x)},${Math.round(s.previousRect.y)} ${Math.round(s.previousRect.width)}x${Math.round(s.previousRect.height)} > ${Math.round(s.currentRect.x)},${Math.round(s.currentRect.y)} ${Math.round(s.currentRect.width)}x${Math.round(s.currentRect.height)}`; })]); }).observe({ type: "layout-shift", buffered: true }); });
  await p.goto(`http://127.0.0.1:3100${u}`); await p.waitForTimeout(1300);
  const s = await p.evaluate(() => window.__s); res.push([s.reduce((a, x) => a + x[0], 0), u.replace(T, "<id>"), w, s]); await p.close();
} }));
res.sort((a, c) => c[0] - a[0]); console.log("over 0.02:", res.filter((r) => r[0] > 0.02).length, "of", res.length); for (const r of res.filter((x) => x[0] > 0.005).slice(0, 14)) console.log(r[0].toFixed(4), r[1], r[2], JSON.stringify(r[3]).slice(0, 700));
await b.close();
