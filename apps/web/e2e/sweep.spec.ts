import { writeFileSync, mkdirSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { expect, test } from "@playwright/test";
import { findTrace, measureText, requireStack } from "./helpers";

// Quality sweep (redesign spec §19.1, AC-07/08/17/18): every route at every test width.
// Hard checks now: no console errors or warnings from app code, no failed requests, no request to another origin,
// no sideways page overflow, no text under 12 px. The full report is written to test-results/sweep.json.
test.beforeAll(requireStack);
test.setTimeout(600_000);

const WIDTHS = [320, 360, 375, 768, 1024, 1440];
test("sweep: console, requests, overflow and text size on every route and width", async ({ page, baseURL }) => {
  const origin = new URL(baseURL!).origin;
  const trace = (await findTrace()).trace_id;
  const service = "orders";
  const routes = ["/", "/docs", "/docs/getting-started", "/docs/instrumentation", "/docs/architecture", "/docs/deployment", "/docs/security",
    "/demo", `/demo/traces/${trace}`, "/app", "/app/onboarding", "/app/traces", `/app/traces/${trace}`, "/app/services", `/app/services/${service}`,
    "/app/map", "/app/analytics", "/app/settings", "/no-such-page"];

  const report: Record<string, unknown>[] = [];
  const hard: string[] = [];
  let current = "";
  page.on("console", (m) => {
    if (m.type() !== "error" && m.type() !== "warning") return;
    // Chrome logs the document's own expected 404 status ("Failed to load resource") for /no-such-page; that is not app code.
    if (current.startsWith("/no-such-page") && m.location().url.endsWith("/no-such-page") && /status of 404/.test(m.text())) return;
    hard.push(`${current} console.${m.type()}: ${m.text().slice(0, 200)}`);
  });
  page.on("requestfailed", (r) => hard.push(`${current} request failed: ${r.url()} ${r.failure()?.errorText}`));
  page.on("request", (r) => { const u = new URL(r.url()); if (/^https?:$/.test(u.protocol) && u.origin !== origin) hard.push(`${current} other origin: ${r.url()}`); });

  for (const width of WIDTHS) {
    await page.setViewportSize({ width, height: 900 });
    for (const route of routes) {
      current = `${route} @${width}`;
      const res = await page.goto(route);
      expect([200, 404], current).toContain(res?.status());
      await page.waitForLoadState("networkidle");
      const r = await measureText(page);
      report.push({ route, width, ...r });
      if (r.overflow > 0) hard.push(`${current} horizontal overflow ${r.overflow}px`);
      for (const s of r.small) hard.push(`${current} text ${s.px}px "${s.text}" in ${s.where}`);
    }
  }
  const out = resolve(dirname(fileURLToPath(import.meta.url)), "../test-results/sweep.json");
  mkdirSync(dirname(out), { recursive: true });
  writeFileSync(out, JSON.stringify(report, null, 1));
  expect(hard).toEqual([]);
});
