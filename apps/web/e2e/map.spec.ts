import { expect, test } from "@playwright/test";
import { hydrated, requireStack } from "./helpers";

// Map evidence path (redesign spec §12.12, D-10). Before: evidence links sat 18 Shift+Tab presses behind a table selection.
test.beforeAll(requireStack);

test("D-10: a table selection focuses the details; the next Tab is a supporting trace; Escape returns to the row", async ({ page }) => {
  await page.goto("/app/map");
  await hydrated(page);
  const pick = page.getByTestId("map.edge-table.row").first().getByRole("button");
  await pick.focus();
  await page.keyboard.press("Enter");
  await expect(page.locator("#map-details-h")).toBeFocused();
  await page.keyboard.press("Tab");
  await expect(page.locator(":focus")).toHaveAttribute("aria-label", /^Supporting trace /);
  await page.keyboard.press("Escape");
  await expect(page.getByTestId("map.details.edge")).toHaveCount(0);
  await expect(pick).toBeFocused();
});

test("map: no plate text under 12 px at any zoom (compact tabs when zoomed out); errors are not a thick red stroke", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/app/map");
  await hydrated(page);
  for (const label of ["Zoom out", "Zoom out", "Zoom out"]) await page.getByRole("button", { name: label }).click();
  const sizes = await page.getByTestId("map.node").evaluateAll((ns) => ns.map((n) => parseFloat(getComputedStyle(n).fontSize)));
  for (const s of sizes) expect(s).toBeGreaterThanOrEqual(12);
  const widths = await page.locator('[data-testid="map.edge"] path[stroke="var(--tf-fault)"]').evaluateAll((ps) => ps.map((p) => Number(p.getAttribute("stroke-width"))));
  for (const w of widths) expect(w).toBeLessThanOrEqual(1.5);
});
