import { writeFileSync, mkdirSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { expect, test } from "@playwright/test";
import { findTrace, requireStack } from "./helpers";

// Quality sweep (redesign spec §19.1, AC-07/08/17/18): every route at every test width.
// Hard checks now: no console errors or warnings from app code, no failed requests, no request to another origin,
// no sideways page overflow. Text under 12 px is recorded for every page; only the KNOWN entries below (D-07, fixed at
// R4) may remain, and the list must only shrink. The full report is written to test-results/sweep.json.
test.beforeAll(requireStack);
test.setTimeout(600_000);

const WIDTHS = [320, 360, 375, 768, 1024, 1440];
// Known small SVG text, each tied to a defect and the milestone that rebuilds it: map graph D-10 (R5),
// home drawings D-09 (R7). Remove an entry when its milestone lands; the list may only shrink.
const KNOWN_SMALL_TEXT = /^map\.(node|edge|graph)|^home\.(waterfall|map|hero)/; // charts (D-07) fixed at R4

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
      const r = await page.evaluate(() => {
        const overflow = document.documentElement.scrollWidth - document.documentElement.clientWidth;
        const small: { px: number; text: string; where: string }[] = [];
        const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
        for (let n = walker.nextNode(); n; n = walker.nextNode()) {
          const el = n.parentElement;
          if (!el || !n.textContent?.trim()) continue;
          const box = el.getBoundingClientRect();
          const cs = getComputedStyle(el);
          if (box.width === 0 || box.height === 0 || cs.visibility === "hidden" || el.closest("[aria-hidden='true'] .sr-only, .sr-only")) continue;
          let px = parseFloat(cs.fontSize);
          const svg = el.closest("svg");
          if (svg && el instanceof SVGGraphicsElement) px *= Math.abs(el.getScreenCTM()?.a ?? 1);
          if (px < 11.95) small.push({ px: Math.round(px * 10) / 10, text: n.textContent.trim().slice(0, 40), where: el.closest("[data-testid]")?.getAttribute("data-testid") ?? el.tagName.toLowerCase() });
        }
        return { overflow, small };
      });
      report.push({ route, width, ...r });
      if (r.overflow > 0) hard.push(`${current} horizontal overflow ${r.overflow}px`);
      for (const s of r.small) if (!KNOWN_SMALL_TEXT.test(s.where)) hard.push(`${current} text ${s.px}px "${s.text}" in ${s.where}`);
    }
  }
  const out = resolve(dirname(fileURLToPath(import.meta.url)), "../test-results/sweep.json");
  mkdirSync(dirname(out), { recursive: true });
  writeFileSync(out, JSON.stringify(report, null, 1));
  expect(hard).toEqual([]);
});
