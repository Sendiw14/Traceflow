// R8 sweeps that the specs do not cover (redesign spec §14, §15, §16). Needs the servers of e2e/serve.sh on real data.
//   HOSTILE=<trace id> node prototypes/r8/sweep.mjs sizes|axe|vision <output dir>
import AxeBuilder from "@axe-core/playwright";
import { chromium } from "@playwright/test";
import { mkdirSync } from "node:fs";

const [mode, out = "/tmp/r8"] = process.argv.slice(2);
mkdirSync(out, { recursive: true });
const A = "http://127.0.0.1:3100", P = "http://127.0.0.1:3102", API = process.env.TRACE_API_URL, H = process.env.HOSTILE;
const now = BigInt(Date.now()) * 1_000_000n;
const get = async (p) => (await fetch(`${API}${p}`, { headers: { Authorization: `Bearer ${process.env.TRACEFLOW_SERVICE_TOKEN}` } })).json();
const err = (await get(`/v1/traces?from=${now - 86400n * 1_000_000_000n}&to=${now}&status=error&limit=20`)).items.find((t) => t.trace_id !== H).trace_id;
const ROUTES = [...["/", "/docs", "/docs/getting-started", "/docs/instrumentation", "/docs/architecture", "/docs/deployment", "/docs/security", "/demo", `/demo/traces/${err}`,
  "/app", "/app/onboarding", "/app/traces", `/app/traces/${err}`, `/app/traces/${H}`, "/app/services", "/app/services/orders", "/app/map", "/app/analytics", "/app/analytics?service=orders&compare=1", "/app/settings", "/no-such-page"].map((p) => A + p), `${P}/login`];
const b = await chromium.launch(), bad = [];
const pool = async (jobs, n = 4) => { const q = [...jobs]; await Promise.all(Array.from({ length: n }, async () => { while (q.length) { const j = q.shift(); try { await j(); } catch (e) { bad.push(`script: ${String(e).slice(0, 200)}`); } } })); };
const short = (u) => u.replace(A, "").replace(P, "").replace(err, "<error>").replace(H, "<hostile>");

if (mode === "sizes") {
  const SIZES = [[1920, 900], [1440, 600], [1024, 640], [768, 1366], [720, 450], [667, 375], [812, 375], [320, 640], [375, 812, "spacing"], [1440, 900, "spacing"]];
  let maxCls = 0, n = 0; const small = new Map();
  await pool(ROUTES.map((u) => async () => {
    const page = await b.newPage();
    await page.addInitScript(() => { window.__cls = 0; new PerformanceObserver((l) => { for (const e of l.getEntries()) if (!e.hadRecentInput) window.__cls += e.value; }).observe({ type: "layout-shift", buffered: true }); });
    for (const [width, height, spacing] of SIZES) {
      const at = `${short(u)} ${width}x${height}${spacing ? " text-spacing" : ""}`;
      await page.setViewportSize({ width, height }); await page.goto(u); await page.waitForLoadState("load"); await page.waitForTimeout(500); n++;
      const cls = await page.evaluate(() => window.__cls); if (cls > maxCls) maxCls = cls; if (cls > 0.02) bad.push(`${at} CLS ${cls.toFixed(3)}`);
      if (spacing) await page.evaluate(() => { const s = new CSSStyleSheet(); s.replaceSync("*{line-height:1.5!important;letter-spacing:.12em!important;word-spacing:.16em!important} p{margin-bottom:2em!important}"); document.adoptedStyleSheets = [...document.adoptedStyleSheets, s]; });
      const r = await page.evaluate(() => {
        const clip = [...document.querySelectorAll("button,a,label,th,h1,h2,h3")].filter((e) => { const c = getComputedStyle(e); return e.offsetParent && !e.closest(".sr-only") && !e.className.toString().includes("sr-only") && (c.overflowX === "hidden" || c.overflowY === "hidden") && c.textOverflow !== "ellipsis" && (e.scrollWidth > e.clientWidth + 1 || e.scrollHeight > e.clientHeight + 1); }).map((e) => e.textContent.trim().slice(0, 30));
        const small = [...document.querySelectorAll("button,summary,select,input:not([type=hidden]),a[href]")].filter((e) => { const r = e.getBoundingClientRect(), c = getComputedStyle(e); return r.width > 1 && (r.width < 24 || r.height < 24) && c.visibility !== "hidden" && !(e.tagName === "A" && c.display === "inline"); }).map((e) => `${e.tagName} ${(e.getAttribute("aria-label") ?? e.textContent).trim().slice(0, 25)} ${Math.round(e.getBoundingClientRect().width)}x${Math.round(e.getBoundingClientRect().height)}`);
        return { over: document.documentElement.scrollWidth - document.documentElement.clientWidth, clip, small, pwned: window.__pwned };
      });
      if (r.over > 0) bad.push(`${at} overflow ${r.over}px`); if (r.clip.length) bad.push(`${at} clipped: ${r.clip.slice(0, 3).join(" | ")}`); if (r.pwned) bad.push(`${at} INJECTED SCRIPT RAN`);
      for (const s of r.small) small.set(s, short(u));
    }
    await page.close();
  }));
  console.log(`${n} views, max CLS ${maxCls.toFixed(4)}; targets under 24 px (non-inline): ${small.size}`); for (const [s, u] of [...small].slice(0, 15)) console.log("  ", u, s);
}

if (mode === "axe") {
  const TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"]; let n = 0;
  const scan = async (page, at) => { n++; for (const v of (await new AxeBuilder({ page }).withTags(TAGS).analyze()).violations) bad.push(`${at} ${v.id}: ${v.nodes.slice(0, 2).map((x) => x.target.join(" ")).join(" | ")}`); };
  const click = (t) => (p) => p.getByTestId(t).first().click();
  const STATES = [
    ["Jump open", "/app", async (p) => { await p.keyboard.press("Control+k"); await p.getByTestId("shell.jump-dialog").waitFor(); }],
    ["inspector", `/app/traces/${err}`, async (p, w) => { await click("trace.next-error")(p); if (w < 768) { await p.getByRole("button", { name: "Details" }).click(); await p.getByRole("dialog", { name: "Span details" }).waitFor(); } }],
    ["hostile inspector", `/app/traces/${H}`, async (p, w) => { await click("trace.next-error")(p); if (w < 768) await p.getByRole("button", { name: "Details" }).click(); }],
    ["tree", `/app/traces/${err}`, click("trace.view.tree")], ["table", `/app/traces/${err}`, click("trace.view.table")],
    ["filters open", "/app/traces?status=error", async (p, w) => { if (w < 768) await click("traces.filters.toggle")(p); }],
    ["no match", "/app/traces?min_duration=900s"], ["invalid filter", "/app/traces?min_duration=zz&range=9y"],
    ["retention dialog", "/app/settings", async (p) => { await p.getByTestId("settings.retention").getByRole("spinbutton").or(p.locator("input[inputmode=numeric],input[type=number]")).first().fill("1"); await p.getByRole("button", { name: /save/i }).click(); await p.getByTestId("settings.confirm").waitFor(); }],
    ["map graph", "/app/map", async (p, w) => { if (w < 768) await p.getByRole("button", { name: /show graph/i }).click(); await p.getByTestId("map.node").first().click(); }],
    ["menu", "/app", async (p, w) => { if (w < 1024) await p.getByRole("button", { name: "Open menu" }).click(); }],
    ["operation chart", "/app/services/orders?operation=GET%20%2Forders"], ["login denied", `${P}/login?error=denied`], ["not a trace", "/app/traces/ffffffffffffffffffffffffffffffff"], ["no service", "/app/services/nope"],
  ];
  const jobs = [];
  for (const w of [375, 1440]) {
    for (const u of ROUTES) jobs.push(async () => { const c = await b.newContext({ viewport: { width: w, height: 900 } }), p = await c.newPage(); await p.goto(u); await p.waitForLoadState("networkidle"); await scan(p, `${short(u)} @${w}`); await c.close(); });
    for (const [name, u, act] of STATES) jobs.push(async () => { const c = await b.newContext({ viewport: { width: w, height: 900 } }), p = await c.newPage(); try { await p.goto(u.startsWith("http") ? u : A + u); await p.waitForLoadState("networkidle"); await act?.(p, w); await scan(p, `${name} @${w}`); await p.screenshot({ path: `${out}/${name.replaceAll(" ", "-")}-${w}.png` }); } catch (e) { bad.push(`${name} @${w} ${String(e).split("\n")[0]}`); } await c.close(); });
  }
  await pool(jobs, 5); console.log(`${n} scans`);
}

if (mode === "vision") {
  const V = [["app-trace", `/app/traces/${err}`, "trace.next-error"], ["app-overview", "/app"], ["app-analytics", "/app/analytics?service=orders&range=24h"], ["app-map", "/app/map"], ["home", "/"]];
  await pool(V.flatMap(([name, u, t]) => ["forced", "protanopia", "deuteranopia", "tritanopia", "achromatopsia"].map((k) => async () => {
    const c = await b.newContext({ viewport: { width: 1440, height: 1000 }, forcedColors: k === "forced" ? "active" : "none" }), p = await c.newPage();
    await p.goto(A + u); await p.waitForLoadState("networkidle"); if (t) await p.getByTestId(t).click(); if (name === "app-map") await p.getByTestId("map.node").nth(1).click();
    if (k !== "forced") await (await c.newCDPSession(p)).send("Emulation.setEmulatedVisionDeficiency", { type: k });
    await p.waitForTimeout(500); await p.screenshot({ path: `${out}/${name}-${k}.png` }); await c.close();
  })));
  console.log("vision shots written");
}
console.log(bad.length ? `PROBLEMS ${bad.length}\n${[...new Set(bad)].slice(0, 40).join("\n")}` : "no problems");
await b.close();
