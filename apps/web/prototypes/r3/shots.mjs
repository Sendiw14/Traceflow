// R3 evidence: trace view states at 375, 768 and 1440 px, plus one keyboard video, on the fixture API.
// Run with `sh e2e/fixture-serve.sh` up:  node prototypes/r3/shots.mjs
import { chromium } from "@playwright/test";
import { mkdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
const OUT = fileURLToPath(new URL("../../../../docs/testing/screenshots/r3-trace/", import.meta.url));
mkdirSync(OUT, { recursive: true });
const FX = "http://127.0.0.1:18181", WEB = "http://127.0.0.1:3200";
const H = { Authorization: "Bearer fixture-only-token-0000000000000000000000000000000000000000000000000000000000000000" };
const scenario = async (name) => (await (await fetch(`${FX}/__scenario`, { method: "POST", body: JSON.stringify({ name }) })).json()).focus;
const list = async (q = "") => { const now = BigInt(Date.now()) * 1000000n; return (await (await fetch(`${FX}/v1/traces?from=${now - 3600000000000n}&to=${now}&limit=50${q}`, { headers: H })).json()).items; };

await scenario("baseline");
const errorId = (await list("&status=error"))[0].trace_id;
const orphanId = (await list()).find((t) => t.completeness.orphan_count > 0).trace_id;
const parallelId = (await list()).find((t) => t.span_count === 9).trace_id;
const cases = [
  ["default", "baseline", errorId, null], ["selected", "baseline", errorId, "next-error"], ["parallel", "baseline", parallelId, null],
  ["missing-parent", "baseline", orphanId, null], ["zoomed", "baseline", parallelId, "zoom"],
  ["clock-skew", "clock-skew"], ["many-roots", "many-roots"], ["truncated", "truncated"], ["late", "late-spans"], ["lite", "lite"], ["large", "spans-5001"], ["hostile", "hostile"],
  ["not-found", "baseline", "0123456789abcdef0123456789abcdef", null], ["error", "error-storage_unavailable", errorId, null],
];
const b = await chromium.launch();
for (const [label, sc, idIn, act] of cases) {
  const focus = await scenario(sc);
  const id = idIn ?? focus;
  for (const width of [375, 768, 1440]) {
    const p = await b.newPage({ viewport: { width, height: width === 375 ? 812 : 900 } });
    await p.goto(`${WEB}/app/traces/${id}`); await p.waitForLoadState("networkidle");
    if (act === "next-error") { await p.getByTestId("trace.next-error").click(); await p.waitForTimeout(300); }
    if (act === "zoom") { await p.getByRole("button", { name: "Zoom in" }).click(); await p.getByRole("button", { name: "Zoom in" }).click(); await p.waitForTimeout(200); }
    await p.screenshot({ path: `${OUT}${label}-${width}.png`, fullPage: !["lite", "large"].includes(label) }); // 1,200+ rows: first view only
    if (label === "selected" && width === 375) { await p.getByTestId("trace.waterfall.row").nth(1).click(); await p.waitForTimeout(400); await p.screenshot({ path: `${OUT}sheet-375.png` }); }
    await p.close();
  }
}
// Video: keyboard-only investigation at 1440 px.
await scenario("baseline");
const ctx = await b.newContext({ viewport: { width: 1440, height: 900 }, recordVideo: { dir: OUT, size: { width: 1440, height: 900 } } });
const v = await ctx.newPage();
await v.goto(`${WEB}/app/traces/${errorId}`); await v.waitForLoadState("networkidle");
const tab = async (sel) => { for (let i = 0; i < 60; i++) { await v.keyboard.press("Tab"); await v.waitForTimeout(60); if (await v.evaluate((s) => document.activeElement?.matches(s), sel)) return; } };
await tab('[data-testid="trace.next-error"]'); await v.keyboard.press("Enter"); await v.waitForTimeout(800);
for (const k of ["ArrowDown", "ArrowDown", "Enter", "ArrowUp", "Enter", "ArrowLeft", "Escape"]) { await v.keyboard.press(k); await v.waitForTimeout(600); }
await v.getByRole("button", { name: "Zoom in" }).focus(); await v.keyboard.press("Enter"); await v.waitForTimeout(700); await v.keyboard.press("Enter"); await v.waitForTimeout(700);
await v.getByRole("button", { name: "Reset" }).focus(); await v.keyboard.press("Enter"); await v.waitForTimeout(700);
await ctx.close();
await b.close();
console.log("done");
