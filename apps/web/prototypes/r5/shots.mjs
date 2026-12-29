// R5 evidence: map, analytics, onboarding, settings, sign-in and system views at 375/768/1440.
// Needs `sh e2e/fixture-serve.sh` (3200, fixture API 18181) and `sh e2e/serve.sh` (3102 operator-prod for /login).
import { chromium } from "@playwright/test";
import { mkdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
const OUT = fileURLToPath(new URL("../../../../docs/testing/screenshots/r5-app-complete/", import.meta.url));
mkdirSync(OUT, { recursive: true });
const sc = (name) => fetch("http://127.0.0.1:18181/__scenario", { method: "POST", body: JSON.stringify({ name }) });
const pages = [
  ["map", "baseline", "http://127.0.0.1:3200/app/map"], ["map-51", "services-51", "http://127.0.0.1:3200/app/map?range=6h"],
  ["analytics", "baseline", "http://127.0.0.1:3200/app/analytics?range=6h"], ["onboarding-waiting", "never-ingested", "http://127.0.0.1:3200/app/onboarding"],
  ["onboarding-rejected", "rejected", "http://127.0.0.1:3200/app/onboarding"], ["settings", "baseline", "http://127.0.0.1:3200/app/settings"],
  ["settings-read-only", "read-only", "http://127.0.0.1:3200/app/settings"], ["app-404", "baseline", "http://127.0.0.1:3200/app/traces/not-a-trace"],
  ["root-404", "baseline", "http://127.0.0.1:3200/no-such-page"], ["login", "baseline", "http://127.0.0.1:3102/login"],
  ["login-expired", "baseline", "http://127.0.0.1:3102/login?reason=expired&next=%2Fapp%2Fmap"], ["login-denied", "baseline", "http://127.0.0.1:3102/login?error=denied"],
];
const b = await chromium.launch();
for (const [label, s, url] of pages) {
  await sc(s);
  for (const width of [375, 768, 1440]) {
    const p = await b.newPage({ viewport: { width, height: 900 } });
    await p.goto(url); await p.waitForLoadState("networkidle");
    await p.screenshot({ path: `${OUT}${label}-${width}.png`, fullPage: true }); await p.close();
  }
}
await b.close();
console.log("done");
