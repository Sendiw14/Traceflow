// Large-data budgets (redesign spec §16): 1,000 and 5,000 spans, 50 services (unthrottled), 200-row list and interactions at 4x CPU.
// Needs the fixture web on :3200 with the fixture API on :18181, and local-dev on :3100. Run on a quiet machine.
import { chromium } from "@playwright/test";
const F = "http://127.0.0.1:3200", A = process.env.BASE ?? "http://127.0.0.1:3100", T = process.env.TRACE; let b = await chromium.launch();
const median = (v) => [...v].sort((x, y) => x - y)[Math.floor(v.length / 2)], bad = [];
const row = (name, v, limit, unit = "ms") => { const ok = v <= limit; if (!ok) bad.push(name); console.log(ok ? "PASS" : "FAIL", name, `${Math.round(v)} ${unit}`, `(limit ${limit})`); };
const watch = () => { window.__long = []; window.__ev = []; new PerformanceObserver((l) => l.getEntries().forEach((e) => window.__long.push(Math.round(e.duration)))).observe({ type: "longtask", buffered: true }); new PerformanceObserver((l) => l.getEntries().forEach((e) => { if (e.interactionId) window.__ev.push(e.duration); })).observe({ type: "event", buffered: true, durationThreshold: 16 }); };
const open = async (cpu = 1, width = 1440) => { const c = await b.newContext({ viewport: { width, height: 900 } }), p = await c.newPage(); if (cpu > 1) await (await c.newCDPSession(p)).send("Emulation.setCPUThrottlingRate", { rate: cpu }); await p.addInitScript(watch); return p; };
const act = async (p, fn) => { await p.waitForTimeout(150); await p.evaluate(() => { window.__ev.length = 0; }); await fn(); await p.waitForTimeout(400); return p.evaluate(() => Math.max(0, ...window.__ev)); }; // 0 = under 16 ms
const scenario = async (name) => { const r = await fetch("http://127.0.0.1:18181/__scenario", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ name }) }); return (await r.json()).focus; };
for (const [name, limit] of [["spans-1000", 2500], ["spans-5000", 5000]]) {
  const id = await scenario(name), first = [], keys = [], select = [], expand = [];
  for (let i = 0; i < 3; i++) {
    const p = await open(); await p.goto(`${F}/app/traces/${id}`, { waitUntil: "commit" }); await p.getByTestId("trace.waterfall.row").first().waitFor();
    const t = await p.evaluate(() => performance.now() - performance.getEntriesByType("navigation")[0].responseStart); first.push(t);
    const tree = p.getByRole("treeitem"); await tree.first().focus();
    await p.waitForFunction(() => { window.__f ??= document.activeElement; if (document.activeElement !== window.__f) return true; window.__f.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowDown", bubbles: true })); return false; }, null, { polling: 20, timeout: 8000 });
    keys.push(await p.evaluate(() => performance.now() - performance.getEntriesByType("navigation")[0].responseStart));
    for (let k = 0; k < 2; k++) select.push(await act(p, () => tree.nth(3).click({ position: { x: 120, y: 8 } }))); await tree.first().focus();
    for (let k = 0; k < 3; k++) expand.push(await act(p, () => p.keyboard.press("ArrowLeft")), await act(p, () => p.keyboard.press("ArrowRight"))); await p.context().close();
  }
  row(`${name}: first rows after the response`, median(first), limit); row(`${name}: keyboard works after the response`, median(keys), limit); console.log("     collapse, expand:", expand.join(" ")); row(`${name}: select a span (median)`, median(select), 200); row(`${name}: collapse the root (median)`, median(expand.filter((_, i) => i % 2 === 0)), 200); row(`${name}: expand the root (median)`, median(expand.filter((_, i) => i % 2)), 200);
}
{ await scenario("services-50"); const v = []; let n = 0; for (let i = 0; i < 3; i++) { const p = await open(); await p.goto(`${F}/app/map`, { waitUntil: "commit" }); await p.getByTestId("map.node").nth(49).waitFor(); v.push(await p.evaluate(() => performance.now() - performance.getEntriesByType("navigation")[0].responseStart)); n = await p.getByTestId("map.node").count(); await p.context().close(); } row(`map with ${n} services drawn after the response`, median(v), 1000); await scenario("baseline"); }
await b.close(); b = await chromium.launch(); await new Promise((f) => setTimeout(f, 3000)); // the closed 5,000-row pages must not compete with the next timings
{ const long = [], sort = []; let n = 0; for (let i = 0; i < 9; i++) { const p = await open(4); await p.goto(`${A}/app/traces?range=24h&limit=200`); await p.waitForLoadState("networkidle"); await p.waitForTimeout(300); n = await p.getByTestId("traces.list.row").count(); long.push(Math.max(0, ...(await p.evaluate(() => window.__long)))); sort.push(await act(p, () => p.locator("thead th button", { hasText: "Duration" }).click())); await p.context().close(); } console.log("     longest load task per run", long.join(" ")); row(`${n}-row list at 4x: longest load task (median of 9)`, median(long), 150); row(`${n}-row list at 4x: sort`, median(sort), 200); }
{ const p = await open(4); await p.goto(`${A}/app/traces/${T}`); await p.waitForLoadState("networkidle");
  for (const v of ["tree", "table", "waterfall"]) row(`trace at 4x: ${v} view`, await act(p, () => p.getByTestId(`trace.view.${v}`).click()), 200);
  row("trace at 4x: select span", await act(p, () => p.getByRole("treeitem").nth(2).click({ position: { x: 120, y: 8 } })), 200); row("trace at 4x: zoom in", await act(p, () => p.getByRole("button", { name: "Zoom in" }).click()), 200); row("trace at 4x: collapse all", await act(p, () => p.getByRole("button", { name: "Collapse all" }).click()), 200); row("trace at 4x: expand all", await act(p, () => p.getByRole("button", { name: "Expand all" }).click()), 200);
  await p.goto(`${A}/`); await p.waitForLoadState("networkidle"); await p.waitForTimeout(1000); row("home at 4x: request tab", await act(p, () => p.getByRole("tab").nth(2).click()), 200); await p.goto(`${A}/app`); await p.waitForLoadState("networkidle"); row("Jump opens at 4x", await act(p, () => p.keyboard.press("Control+k")), 200); }
console.log(bad.length ? `FAILED: ${bad.join("; ")}` : "all within budget"); await b.close();
