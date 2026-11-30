// R4 evidence: app shell and app-core pages at 375, 768 and 1440 px on the fixture API.
// Run with `sh e2e/fixture-serve.sh` up:  node prototypes/r4/shots.mjs
import { chromium } from "@playwright/test";
import { mkdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
const OUT = fileURLToPath(new URL("../../../../docs/testing/screenshots/r4-app-core/", import.meta.url));
mkdirSync(OUT, { recursive: true });
const FX = "http://127.0.0.1:18181", WEB = "http://127.0.0.1:3200";
const scenario = (name) => fetch(`${FX}/__scenario`, { method: "POST", body: JSON.stringify({ name }) });
const pages = [
  ["overview", "baseline", "/app"], ["overview-few-samples", "few-samples", "/app"], ["overview-never", "never-ingested", "/app"],
  ["traces", "baseline", "/app/traces"], ["traces-filtered", "baseline", "/app/traces?status=error&min_duration=20ms"], ["traces-nomatch", "baseline", "/app/traces?min_duration=59s"],
  ["services", "baseline", "/app/services"], ["service-orders", "baseline", "/app/services/orders"], ["service-unknown", "baseline", "/app/services/nope"],
];
const b = await chromium.launch();
for (const [label, sc, path] of pages) {
  await scenario(sc);
  for (const width of [375, 768, 1440]) {
    const p = await b.newPage({ viewport: { width, height: 900 } });
    await p.goto(WEB + path); await p.waitForLoadState("networkidle");
    await p.screenshot({ path: `${OUT}${label}-${width}.png`, fullPage: true });
    await p.close();
  }
}
await scenario("baseline");
for (const [label, width, act] of [["drawer", 900, async (p) => p.getByRole("button", { name: "Open menu" }).click()], ["jump", 1440, async (p) => { await p.keyboard.press("Control+k"); await p.waitForTimeout(500); await p.keyboard.type("or"); }],
  ["rail-collapsed", 1440, async (p) => { await p.getByRole("button", { name: "Collapse navigation" }).click(); await p.getByRole("link", { name: "Services" }).hover(); }]]) {
  const p = await b.newPage({ viewport: { width, height: 800 } });
  await p.goto(WEB + "/app"); await p.waitForLoadState("networkidle"); await act(p); await p.waitForTimeout(400);
  await p.screenshot({ path: `${OUT}${label}-${width}.png` }); await p.close();
}
await b.close();
console.log("done");
