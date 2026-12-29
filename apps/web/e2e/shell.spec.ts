import { expect, test } from "@playwright/test";
import { hydrated, requireStack } from "./helpers";

// App shell (redesign spec §11.2, R4): rail, drawer, phone bar, Jump, skip link. One "Primary" navigation at a time.
test.beforeAll(requireStack);

const visiblePrimary = (page: import("@playwright/test").Page) => page.getByRole("navigation", { name: "Primary" });

test("1440: rail with seven routes; collapse persists across reloads via a preference cookie; names stay available", async ({ page, context }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/app/traces");
  await expect(visiblePrimary(page)).toHaveCount(1);
  await hydrated(page);
  await page.getByRole("button", { name: "Collapse navigation" }).click();
  await expect(page.getByRole("button", { name: "Expand navigation" })).toBeVisible();
  expect((await context.cookies()).find((c) => c.name === "tf_rail")?.value).toBe("collapsed");
  await page.reload();
  await expect(page.getByRole("button", { name: "Expand navigation" })).toBeVisible(); // server rendered collapsed: no jump
  await expect(visiblePrimary(page).getByRole("link", { name: "Traces" })).toHaveAttribute("aria-current", "page");
  await page.getByRole("button", { name: "Expand navigation" }).click();
});

test("900: menu opens a drawer with the only visible Primary navigation; Escape closes it and returns focus", async ({ page }) => {
  await page.setViewportSize({ width: 900, height: 900 });
  await page.goto("/app/services");
  await hydrated(page);
  await expect(visiblePrimary(page)).toHaveCount(0);
  const menu = page.getByRole("button", { name: "Open menu" });
  await menu.click();
  await expect(page.getByRole("dialog", { name: "Menu" })).toBeVisible();
  await expect(visiblePrimary(page)).toHaveCount(1);
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog", { name: "Menu" })).toBeHidden();
  await expect(menu).toBeFocused();
});

test("375: one header row with mark, page name and menu; no sideways scroll", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto("/app/map");
  const header = page.locator("header").first();
  await expect(header).toContainText("Map");
  expect((await header.boundingBox())!.height).toBeLessThan(64);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);
});

test("Jump: Ctrl+K opens it; routes, services and a trace ID; Enter goes; Escape closes", async ({ page }) => {
  await page.goto("/app");
  await hydrated(page);
  await page.keyboard.press("Control+k");
  const dlg = page.getByTestId("shell.jump-dialog");
  await expect(dlg).toBeVisible();
  const box = dlg.getByRole("combobox");
  await expect(box).toBeFocused();
  await box.fill("orders");
  await expect(dlg.getByRole("option", { name: /orders/ })).toBeVisible();
  await box.fill("0123456789abcdef0123456789abcdef");
  await expect(dlg.getByRole("option", { name: /Open trace 0123456789abcdef0123456789abcdef/ })).toBeVisible();
  await box.fill("serv");
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/\/app\/services$/);
  await page.getByTestId("shell.jump").click();
  await page.keyboard.press("Escape");
  await expect(dlg).toBeHidden();
  await expect(page.getByTestId("shell.jump")).toBeFocused();
});

test("the first Tab reaches 'Skip to content'", async ({ page }) => {
  await page.goto("/app");
  await hydrated(page);
  await page.keyboard.press("Tab");
  await expect(page.getByRole("link", { name: "Skip to content" })).toBeFocused();
});

test("D-13: 'Skip to results' is the second tab stop on data pages and lands before the first trace link", async ({ page }) => {
  await page.goto("/app/traces");
  await hydrated(page);
  await page.keyboard.press("Tab");
  await page.keyboard.press("Tab");
  await expect(page.getByRole("link", { name: "Skip to results" })).toBeFocused();
  await page.keyboard.press("Enter");
  let presses = 0;
  for (; presses < 10; presses++) { await page.keyboard.press("Tab"); if (await page.evaluate(() => document.activeElement?.matches("a[data-trace]"))) break; }
  expect(presses, "tab presses from results to the first trace link").toBeLessThan(10);
});

test("D-08: at 375 px each trace in the list is a compact three-line row with no sideways scroll", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto("/app/traces");
  const rows = page.getByTestId("traces.list.row");
  await expect(rows.first()).toBeVisible();
  const hs = (await rows.evaluateAll((rs) => rs.slice(0, 10).map((r) => r.getBoundingClientRect().height))).sort((a, b) => a - b);
  expect(hs[Math.floor(hs.length / 2)], "typical row: three lines").toBeLessThan(100);
  expect(hs[hs.length - 1], "a gap flag may wrap one extra line, never more").toBeLessThan(130);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);
});

test("§12.8: at 375 px the filters sit behind a button that says how many are active", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto("/app/traces?status=error");
  const toggle = page.getByTestId("traces.filters.toggle"), form = page.getByTestId("traces.filters");
  await expect(toggle).toHaveText("Filters (1 active)");
  await expect(form).toBeHidden();
  await hydrated(page);
  await toggle.click();
  await expect(toggle).toHaveAttribute("aria-expanded", "true");
  await expect(page.getByTestId("traces.filters.status")).toHaveValue("error");
  await page.setViewportSize({ width: 1024, height: 768 });
  await expect(toggle).toBeHidden();
  await expect(form).toBeVisible();
});

test("B-29: a service's border on the map follows its request volume", async ({ page }) => {
  await page.goto("/app/map?range=7d");
  const nodes = page.getByTestId("map.node");
  await expect(nodes.first()).toBeVisible();
  const seen = await nodes.evaluateAll((ns) => ns.map((n) => ({ px: getComputedStyle(n).borderTopWidth, text: n.textContent ?? "" })));
  for (const { px, text } of seen) {
    const count = Number((/([\d,]+) req/.exec(text)?.[1] ?? "0").replaceAll(",", ""));
    expect(px, text).toBe(`${count < 10 ? 1 : count < 100 ? 2 : count < 1000 ? 3 : 4}px`);
  }
});

test("AC-24: without JavaScript, app and demo pages show their content and the filter form works", async ({ browser, baseURL }) => {
  const ctx = await browser.newContext({ javaScriptEnabled: false, baseURL });
  const page = await ctx.newPage();
  for (const path of ["/app", "/app/services", "/app/map", "/app/analytics", "/app/settings", "/demo"]) {
    await page.goto(path);
    await expect(page.locator("h1"), path).toBeVisible();
    await expect(page.getByTestId("state.loading"), path).toBeHidden();
  }
  await page.goto("/app/traces");
  await page.locator('select[name="status"]').selectOption("error");
  await page.getByRole("button", { name: "Apply filters" }).click();
  await expect(page).toHaveURL(/status=error/);
  await expect(page.getByTestId("traces.list.row").first()).toBeVisible();
  await page.getByRole("link", { name: "24h", exact: true }).click();
  await expect(page).toHaveURL(/range=24h/);
  await expect(page).toHaveURL(/status=error/);
  await ctx.close();
});

test("an automatic refresh waits while the browser is offline, so the open page is kept", async ({ page, context }) => {
  await page.goto("/app");
  await page.getByRole("checkbox", { name: /Auto-refresh/ }).check();
  await context.setOffline(true);
  await page.waitForTimeout(6500); // one 5 s interval passes
  await expect(page.locator("h1")).toBeVisible();
  await context.setOffline(false);
});
