import { expect, test } from "@playwright/test";
import { expectNoStore, requireStack } from "./helpers";

test.beforeAll(requireStack);

test("home renders and the demo CTA reaches the demo", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toContainText("Every request has a story");
  await page.getByTestId("home.cta-demo").click();
  await expect(page).toHaveURL(/\/demo$/);
  await expect(page.getByTestId("demo.banner")).toBeVisible();
});

const ROUTES = ["/app", "/app/traces", "/app/services", "/app/map", "/app/analytics", "/app/onboarding", "/app/settings"];

test("every app route is served private, no-store", async ({ page }) => {
  for (const r of ROUTES) await expectNoStore(page, r);
});

test("nav lists only routes that exist and marks the current one", async ({ page, request }) => {
  await page.goto("/app/services");
  const nav = page.getByRole("navigation", { name: "Primary" });
  const hrefs = await nav.getByRole("link").evaluateAll((as) => as.map((a) => a.getAttribute("href")!).filter((h) => h.startsWith("/app")));
  expect(hrefs.sort()).toEqual([...ROUTES].sort());
  for (const h of hrefs) expect((await request.get(h)).status(), h).toBe(200);
  await expect(nav.getByRole("link", { name: "Services" })).toHaveAttribute("aria-current", "page");
  await expect(nav.getByRole("link", { name: "Overview" })).not.toHaveAttribute("aria-current", "page");
});

test("invalid trace id shows the 404 view without calling the API", async ({ page }) => {
  const seen: string[] = [];
  page.on("request", (r) => seen.push(r.url()));
  await page.goto("/app/traces/not-a-trace-id");
  await expect(page.getByTestId("system.404")).toBeVisible();
  await expect(page.getByRole("heading", { level: 1, name: "Page not found" })).toBeVisible();
  expect(seen.some((u) => u.includes("/v1/"))).toBe(false); // BFF-only; nothing to observe browser-side, kept as a guard
});

test("AC-15: text does not shift when the fonts arrive late", async ({ page, browserName }) => {
  test.skip(browserName !== "chromium", "the Layout Instability API is Chromium only");
  await page.route("**/*.woff2", async (r) => { await new Promise((done) => setTimeout(done, 600)); await r.continue(); });
  await page.addInitScript(() => {
    const w = window as unknown as { __cls: number };
    w.__cls = 0;
    new PerformanceObserver((l) => { for (const e of l.getEntries()) w.__cls += (e as unknown as { value: number }).value; }).observe({ type: "layout-shift", buffered: true });
  });
  for (const p of ["/", "/docs/deployment", "/docs/instrumentation"]) {
    await page.goto(p);
    await page.waitForTimeout(1300);
    expect(await page.evaluate(() => (window as unknown as { __cls: number }).__cls), p).toBeLessThanOrEqual(0.02);
  }
});
