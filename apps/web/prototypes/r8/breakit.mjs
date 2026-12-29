// No-script pass (AC-24) and the break-it list (redesign spec §26 item 4) on the real local stack. Prints one line per check.
import { chromium } from "@playwright/test";
const A = process.env.BASE ?? "http://127.0.0.1:3100", T = process.env.TRACE, b = await chromium.launch(), bad = [];
const ok = (n, c, x = "") => { console.log(c ? "ok  " : "FAIL", n, x); if (!c) bad.push(n); };
const errs = (p) => { const e = []; p.on("pageerror", (x) => e.push(x.message)); return e; };
const noScript = async () => {
  const c = await b.newContext({ javaScriptEnabled: false, viewport: { width: 1280, height: 900 } }), p = await c.newPage();
  const need = { "/docs": "h1", "/docs/getting-started": "pre code", "/docs/deployment": ".table-wrap table", "/demo": "table", [`/demo/traces/${T}`]: '[role="treeitem"]', "/app": "table", "/app/onboarding": "pre code", "/app/traces": '[data-testid="traces.list.row"]', [`/app/traces/${T}`]: '[role="treeitem"]', "/app/services": '[data-testid="services.table.row"]', "/app/services/orders": "table", "/app/map": '[data-testid="map.edge-table.row"]', "/app/analytics": "table", "/app/settings": "dl" };
  for (const [u, sel] of Object.entries(need)) { await p.goto(A + u); ok(`no script: ${u.replace(T, "<id>")}`, (await p.locator(sel).count()) > 0 && (await p.locator("h1").first().isVisible()), `${await p.locator(sel).count()} x ${sel}`); }
  await p.goto(`${A}/app/traces`); await p.locator('select[name="status"]').selectOption("error"); await p.getByRole("button", { name: "Apply filters" }).click(); await p.waitForLoadState("networkidle"); ok("no script: filter form submits", /status=error/.test(p.url()) && (await p.getByTestId("traces.list.row").count()) > 0, p.url().replace(A, ""));
  await p.getByRole("link", { name: "24h", exact: true }).click(); ok("no script: range link keeps the filter", /range=24h/.test(p.url()) && /status=error/.test(p.url()));
  const phone = await b.newContext({ javaScriptEnabled: false, viewport: { width: 375, height: 800 } }), q = await phone.newPage(); await q.goto(`${A}/app/traces`); ok("no script, phone: filters are open", await q.locator('select[name="status"]').isVisible()); await c.close(); await phone.close();
};
const toggles = async () => {
  const p = await b.newPage({ viewport: { width: 1440, height: 900 } }), e = errs(p); await p.goto(`${A}/app/traces/${T}`); await p.waitForLoadState("networkidle"); const rows = await p.getByRole("treeitem").count();
  for (let i = 0; i < 12; i++) for (const v of ["tree", "table", "waterfall"]) await p.getByTestId(`trace.view.${v}`).click({ noWaitAfter: true });
  for (let i = 0; i < 6; i++) { await p.getByRole("button", { name: "Collapse all" }).click(); await p.getByRole("button", { name: "Expand all" }).click(); }
  ok("spam view and expand toggles", (await p.getByRole("treeitem").count()) === rows && e.length === 0, `${rows} rows, ${e.length} errors`);
  for (let i = 0; i < 15; i++) await p.getByRole("button", { name: "Zoom in" }).click({ force: true, timeout: 500 }).catch(() => {}); await p.getByRole("button", { name: "Reset", exact: true }).click(); ok("zoom to the limit and reset", (await p.getByTestId("trace.waterfall.bar").count()) > 0);
  for (let i = 0; i < 8; i++) { await p.keyboard.press("Control+k"); await p.keyboard.press("Escape"); } ok("open and close Jump eight times", await p.getByTestId("shell.jump-dialog").isHidden());
  await p.goto(`${A}/app`); await p.goto(`${A}/app/traces/${T}`); await p.waitForLoadState("networkidle"); await p.getByRole("link", { name: "Map" }).first().click({ noWaitAfter: true }); await p.goBack().catch(() => {}); await p.goForward().catch(() => {}); await p.goBack().catch(() => {}); await p.waitForLoadState("networkidle"); ok("back and forward during navigation", (await p.locator("h1").count()) === 1 && e.length === 0, p.url().replace(A, "").replace(T, "<id>")); await p.close();
};
const network = async () => {
  const c = await b.newContext({ viewport: { width: 1440, height: 900 } }), p = await c.newPage(), e = errs(p); await p.goto(`${A}/app/traces`); await p.waitForLoadState("networkidle"); const n = await p.getByTestId("traces.list.row").count();
  // Next.js reloads the page when a refresh cannot reach the server, so an automatic refresh must not start while offline.
  await p.goto(`${A}/app`); await p.getByRole("checkbox", { name: /Auto-refresh/ }).check(); await c.setOffline(true); await p.waitForTimeout(7000);
  ok("network lost with auto-refresh on: the page stays", (await p.locator("h1").count()) === 1 && p.url().startsWith(A) && n > 0 && e.length === 0, `${e.length} page errors`);
  await c.setOffline(false); let calls = 0; p.on("request", (r) => { if (r.url().includes("_rsc")) calls++; }); await p.waitForTimeout(6000); ok("network back: auto-refresh resumes", calls > 0, `${calls} requests in 6 s`); await c.close();
};
const hidden = async () => { // fixture web on :3200: the waiting onboarding page polls every 3 s
  const scen = (name) => fetch("http://127.0.0.1:18181/__scenario", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ name }) });
  await scen("never-ingested"); const p = await b.newPage(); await p.goto("http://127.0.0.1:3200/app/onboarding"); await p.waitForLoadState("networkidle"); let n = 0; p.on("request", (r) => { if (r.url().includes("_rsc")) n++; });
  await p.waitForTimeout(8000); ok("control: a visible tab polls", n >= 2, `${n} requests in 8 s`);
  await p.evaluate(() => { Object.defineProperty(document, "hidden", { get: () => true, configurable: true }); document.dispatchEvent(new Event("visibilitychange")); }); await p.waitForTimeout(500); n = 0; await p.waitForTimeout(8000); ok("a hidden tab does not poll", n === 0, `${n} requests in 8 s`); await p.close(); await scen("baseline");
};
for (const f of [noScript, toggles, network, hidden]) await f().catch((e) => ok(f.name, false, String(e).slice(0, 300)));
console.log(bad.length ? `FAILED ${bad.length}` : "all break-it checks pass"); await b.close();
