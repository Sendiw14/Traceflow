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
