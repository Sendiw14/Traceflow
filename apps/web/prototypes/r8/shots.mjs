// Final screenshots, every route and system view at 375 and 1440 px. Needs the servers of e2e/serve.sh and TRACE (a 32-character trace ID).
import { chromium } from "@playwright/test";
import { mkdirSync } from "node:fs";
const OUT = new URL("../../../../docs/testing/screenshots/r8-hardening/", import.meta.url).pathname, T = process.env.TRACE;
mkdirSync(OUT, { recursive: true });
const L = "http://127.0.0.1:3100", O = process.env.OPERATOR_URL;
const PAGES = [["home", "/"], ...["", "getting-started", "instrumentation", "architecture", "deployment", "security"].map((d) => [`docs${d && "-"}${d}`, `/docs${d && "/"}${d}`]),
  ["demo", "/demo"], ["app-overview", "/app"], ["app-traces", "/app/traces"], ["app-trace", `/app/traces/${T}`], ["app-services", "/app/services"], ["app-service", "/app/services/orders"],
  ["app-map", "/app/map"], ["app-analytics", "/app/analytics?service=orders"], ["app-settings", "/app/settings"], ["app-onboarding", "/app/onboarding"], ["system-404", "/app/nothing-here"],
  ...(O ? [["login", `${O}/login`], ["login-denied", `${O}/login?error=denied`], ["login-expired", `${O}/login?reason=expired&next=/app/traces`]] : [])];
const b = await chromium.launch();
for (const width of [375, 1440]) {
  const page = await b.newPage({ viewport: { width, height: 900 }, reducedMotion: "reduce" });
  const shot = async (name, url) => {
    await page.goto(url.startsWith("http") ? url : L + url); await page.waitForLoadState("networkidle"); await page.evaluate(() => document.fonts.ready);
    await page.screenshot({ path: `${OUT}${name}-${width}.png`, fullPage: name !== "home" });
  };
  for (const [name, url] of PAGES) await shot(name, url);
  await page.goto(`${L}/demo`); await shot("demo-trace", await page.getByTestId("traces.list.row").first().getByRole("link").first().getAttribute("href"));
  await page.close();
}
await b.close();
