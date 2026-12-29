// R6 evidence: docs and public demo at 375/768/1440 against the public-demo server from `sh e2e/serve.sh` (3101).
import { chromium } from "@playwright/test";
import { mkdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
const OUT = fileURLToPath(new URL("../../../../docs/testing/screenshots/r6-docs-demo/", import.meta.url));
mkdirSync(OUT, { recursive: true });
const B = "http://127.0.0.1:3101";
const b = await chromium.launch();
const pages = [["docs", "/docs"], ["docs-getting-started", "/docs/getting-started"], ["docs-deployment", "/docs/deployment"], ["docs-security", "/docs/security"], ["demo", "/demo"], ["demo-service", "/demo?service=orders#service"]];
for (const [label, path] of pages) for (const width of [375, 768, 1440]) {
  const p = await b.newPage({ viewport: { width, height: 900 } }); await p.goto(B + path); await p.waitForLoadState("networkidle");
  await p.screenshot({ path: `${OUT}${label}-${width}.png`, fullPage: label.startsWith("docs") }); await p.close();
}
const p = await b.newPage({ viewport: { width: 1440, height: 900 } }); await p.goto(B + "/demo"); await p.waitForLoadState("networkidle");
await p.getByTestId("demo.start").getByRole("link").first().click(); await p.waitForLoadState("networkidle");
await p.screenshot({ path: `${OUT}demo-trace-1440.png` }); await b.close();
console.log("done");
