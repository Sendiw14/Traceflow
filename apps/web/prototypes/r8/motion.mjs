// Motion checks (redesign spec §19.5). Reduced motion: no transform animation or transition on any route or in scripted use.
// Interruption: retrigger, resize, back and forward mid-flight leave the right end state. Cost: longest task at 4x CPU.
import { chromium } from "@playwright/test";
const A = process.env.BASE ?? "http://127.0.0.1:3100", T = process.env.TRACE, b = await chromium.launch(), bad = [];
const ok = (name, cond, extra = "") => { console.log(cond ? "ok  " : "FAIL", name, extra); if (!cond) bad.push(name); };
const record = () => { window.__moves = new Set(); const f = () => { for (const a of document.getAnimations({ subtree: true })) { const t = a.effect?.getComputedTiming(), k = a.effect?.getKeyframes?.() ?? []; if (t && t.duration > 1 && k.some((x) => x.transform || x.translate || x.scale || x.strokeDashoffset)) window.__moves.add(`${a.animationName ?? a.transitionProperty ?? "waapi"} on ${a.effect.target?.tagName}.${String(a.effect.target?.className?.baseVal ?? a.effect.target?.className).slice(0, 30)}`); } requestAnimationFrame(f); }; f(); };
const use = {
  "/": async (p) => { await p.getByRole("tab").nth(2).click(); await p.getByLabel("Same scale").check(); await p.getByTestId("home.problem.connect").click(); for (let i = 0; i < 12; i++) { await p.mouse.wheel(0, 700); await p.waitForTimeout(40); } },
  [`/app/traces/${T}`]: async (p) => { await p.getByTestId("trace.next-error").click(); await p.getByTestId("trace.view.tree").click(); await p.getByTestId("trace.view.waterfall").click(); await p.getByRole("button", { name: "Zoom in" }).click(); await p.getByRole("button", { name: "Collapse all" }).click(); },
  "/app": async (p) => { await p.keyboard.press("Control+k"); await p.waitForTimeout(300); await p.keyboard.press("Escape"); },
};
const routes = ["/", "/docs", "/docs/deployment", "/demo", `/demo/traces/${T}`, "/app", "/app/onboarding", "/app/traces", `/app/traces/${T}`, "/app/services", "/app/services/orders", "/app/map", "/app/analytics", "/app/settings"];
await Promise.all([0, 1, 2, 3].map(async (k) => { for (const u of routes.filter((_, i) => i % 4 === k)) {
  const c = await b.newContext({ reducedMotion: "reduce", viewport: { width: 1440, height: 900 } }), p = await c.newPage(); await p.addInitScript(record); await p.goto(A + u); await p.waitForLoadState("networkidle"); await use[u]?.(p); await p.waitForTimeout(300);
  const m = await p.evaluate(() => [...window.__moves]); ok(`reduced motion ${u.replace(T, "<id>")}`, m.length === 0, m.join("; ")); await c.close();
} }));
{ // the recorder must see motion when motion is allowed, or the checks above prove nothing
  const p = await b.newPage({ viewport: { width: 1440, height: 900 } }); await p.addInitScript(record); await p.goto(A + "/"); await p.waitForLoadState("networkidle"); await use["/"](p); const m = await p.evaluate(() => [...window.__moves]); ok("recorder sees motion without the setting", m.length >= 3, `${m.length} kinds`);
  await p.goto(A + "/app"); await p.waitForLoadState("networkidle"); await use["/app"](p); ok("MO-15 travels on entry", (await p.evaluate(() => [...window.__moves])).some((x) => x.includes("DIALOG"))); ok("MO-15 Escape closes", await p.getByTestId("shell.jump-dialog").isHidden()); await p.close();
}
{ // interruption
  const p = await b.newPage({ viewport: { width: 1440, height: 900 } }); await p.goto(A + "/"); await p.waitForLoadState("networkidle");
  const still = () => p.waitForFunction(() => document.getAnimations().filter((a) => a.playState === "running").length === 0), left = () => p.evaluate(() => [...document.querySelectorAll('[data-flip^="bar-"]')].map((e) => { const r = e.getBoundingClientRect(); return [Math.round(r.left), Math.round(r.width)]; }).join(" "));
  const tab = (i) => p.getByRole("tab").nth(i); await tab(3).click(); await p.waitForTimeout(700); await still(); const want = await left();
  await tab(0).click(); await p.keyboard.press("Home"); for (let i = 0; i < 23; i++) await p.keyboard.press("ArrowRight"); await tab(3).click(); await p.waitForTimeout(700); await still(); ok("MO-05 spam arrows: same end state", (await left()) === want);
  await tab(0).click(); await p.setViewportSize({ width: 1100, height: 900 }); await p.setViewportSize({ width: 1440, height: 900 }); await tab(3).click(); await p.waitForTimeout(700); await still(); ok("MO-05 resize mid-flight", (await left()) === want);
  const c = p.getByTestId("home.problem.connect"), order = () => p.locator("[data-testid='home.problem.rows'] [data-span]").evaluateAll((e) => e.map((x) => x.dataset.span).join()); const o0 = await order(); for (let i = 0; i < 6; i++) await c.click(); await p.waitForTimeout(1100); ok("MO-04 six presses return to the first order", (await order()) === o0); 
  await p.getByRole("link", { name: "Docs", exact: true }).first().click(); await p.waitForURL("**/docs"); await p.goBack(); await p.waitForLoadState("networkidle"); await p.goForward(); await p.goBack(); await p.waitForTimeout(1200); await still(); ok("back and forward: hero bars visible", await p.evaluate(() => [...document.querySelectorAll(".hero-anim .bar")].length > 0 && [...document.querySelectorAll(".hero-anim .bar")].every((e) => getComputedStyle(e).opacity === "1"))); await p.close();
}
console.log(bad.length ? `FAILED ${bad.length}` : "all motion checks pass"); await b.close();
