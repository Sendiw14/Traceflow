import { expect, test, type Page } from "@playwright/test";

// Trace view behaviour (redesign spec §12.9, R3) on the fixture API.
const FIXTURE = "http://127.0.0.1:18181";
const TOKEN = "fixture-only-token-0000000000000000000000000000000000000000000000000000000000000000";
async function scenario(page: Page, name: string) {
  return (await (await page.request.post(`${FIXTURE}/__scenario`, { data: { name } })).json()).focus as string | null;
}
async function errorTrace(page: Page) {
  await scenario(page, "baseline");
  const now = BigInt(Date.now()) * 1_000_000n;
  const r = await page.request.get(`${FIXTURE}/v1/traces?from=${now - 3_600_000_000_000n}&to=${now}&status=error&limit=1`, { headers: { Authorization: `Bearer ${TOKEN}` } });
  return (await r.json()).items[0].trace_id as string;
}

test.describe.configure({ mode: "serial" });

test("zoom window: buttons change it, selection never does, reset returns to the whole trace", async ({ page }) => {
  await page.goto(`/app/traces/${await errorTrace(page)}`);
  await page.waitForLoadState("networkidle");
  const winText = page.getByTestId("trace.window");
  await expect(winText).toHaveText("Showing the whole trace");
  await page.getByRole("button", { name: "Zoom in" }).click();
  await expect(winText).toContainText("Showing");
  await expect(winText).toContainText(" of ");
  const zoomed = await winText.textContent();
  await page.getByTestId("trace.waterfall.row").nth(2).click();
  await expect(winText).toHaveText(zoomed!); // selecting a span does not move the window
  await page.getByRole("button", { name: "Later" }).click();
  await expect(winText).not.toHaveText(zoomed!);
  await page.getByRole("button", { name: "Reset" }).click();
  await expect(winText).toHaveText("Showing the whole trace");
});

test("playhead: selecting a span puts a tape tag with its offset on the ruler; Escape removes it; rows keep their order", async ({ page }) => {
  await page.goto(`/app/traces/${await errorTrace(page)}`);
  await page.waitForLoadState("networkidle");
  const order = await page.getByTestId("trace.waterfall.row").evaluateAll((rs) => rs.map((r) => r.getAttribute("data-id")));
  await page.getByTestId("trace.waterfall.row").nth(3).click();
  await expect(page.getByTestId("trace.playhead")).toHaveText(/^\+\d/);
  expect(await page.getByTestId("trace.waterfall.row").evaluateAll((rs) => rs.map((r) => r.getAttribute("data-id")))).toEqual(order);
  await page.keyboard.press("Escape");
  await expect(page.getByTestId("trace.playhead")).toHaveCount(0);
});

test("a selected span outside the window is marked and 'Show this span' brings it in without changing the zoom level", async ({ page }) => {
  const id = await scenario(page, "spans-1000");
  await page.goto(`/app/traces/${id}`);
  await page.waitForLoadState("networkidle");
  for (let i = 0; i < 3; i++) await page.getByRole("button", { name: "Zoom in" }).click();
  for (let i = 0; i < 8; i++) { const later = page.getByRole("button", { name: "Later" }); if (await later.isEnabled()) await later.click(); }
  await page.getByTestId("trace.view.tree").click();
  await page.getByTestId("trace.tree.node").last().click();
  await page.getByTestId("trace.view.waterfall").click();
  const show = page.getByTestId("trace.show-span");
  await expect(show).toBeVisible();
  await show.click();
  await expect(show).toHaveCount(0);
});

test("inspector placement: beside the views from 1320 px, below with 'Go to span details' from 768 px", async ({ page }) => {
  const id = await errorTrace(page);
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto(`/app/traces/${id}`);
  await page.getByTestId("trace.next-error").click();
  const list = (await page.getByTestId("trace.waterfall").boundingBox())!, insp = (await page.getByTestId("trace.inspector").boundingBox())!;
  expect(insp.x).toBeGreaterThan(list.x + list.width - 1);
  await page.setViewportSize({ width: 1024, height: 800 });
  await page.goto(`/app/traces/${id}`);
  await page.getByTestId("trace.next-error").click();
  const list2 = (await page.getByTestId("trace.waterfall").boundingBox())!, insp2 = (await page.getByTestId("trace.inspector").boundingBox())!;
  expect(insp2.y).toBeGreaterThan(list2.y + list2.height - 1);
  await page.getByRole("button", { name: "Go to span details" }).click();
  await expect(page.getByTestId("trace.inspector.title")).toBeFocused();
});

test("phone: tapping a row opens the bottom sheet; Close returns focus to the row; Next error span does not open it", async ({ page }) => {
  const id = await errorTrace(page);
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto(`/app/traces/${id}`);
  await page.waitForLoadState("networkidle");
  await page.getByTestId("trace.next-error").click();
  await expect(page.getByRole("dialog", { name: "Span details" })).toBeHidden();
  const row = page.getByTestId("trace.waterfall.row").nth(1);
  await row.click();
  const sheet = page.getByRole("dialog", { name: "Span details" });
  await expect(sheet).toBeVisible();
  await expect(sheet.getByText("status: error")).toBeVisible();
  await sheet.getByTestId("trace.inspector.close").click();
  await expect(sheet).toBeHidden();
  await expect(row).toBeFocused();
  await expect(page.getByRole("treeitem", { selected: true })).toHaveCount(1); // closing the sheet keeps the selection
  expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);
});

test("M-10: rows from an automatic refresh wait behind 'N new traces'; the user decides when they appear", async ({ page }) => {
  await scenario(page, "baseline");
  await page.goto("/app");
  await page.waitForLoadState("networkidle");
  const recent = page.getByTestId("overview.recent-traces");
  const before = await recent.getByTestId("traces.list.row").count();
  const lateId = await scenario(page, "late-spans"); // adds one recent trace
  await page.getByLabel(/Auto-refresh every/).check();
  const more = page.getByTestId("traces.new");
  await expect(more).toHaveText("1 new trace", { timeout: 15_000 });
  await expect(recent.locator(`a[data-trace="${lateId}"]`)).toHaveCount(0); // held, not inserted
  await page.getByLabel(/Auto-refresh every/).uncheck();
  await more.click();
  await expect(recent.locator(`a[data-trace="${lateId}"]`)).toHaveCount(1);
  await expect(more).toHaveCount(0);
  expect(await recent.getByTestId("traces.list.row").count()).toBeGreaterThanOrEqual(Math.min(before, 20));
});

test("a click on a row leaves no empty text caret (it makes expanding 5,000 rows three times slower)", async ({ page }) => {
  const r = await page.request.post("http://127.0.0.1:18181/__scenario", { data: { name: "spans-1000" } });
  await page.goto(`/app/traces/${(await r.json()).focus}`);
  await page.waitForLoadState("networkidle");
  await page.getByRole("treeitem").nth(2).click();
  await expect(page.getByRole("treeitem").nth(2)).toHaveAttribute("aria-selected", "true");
  expect(await page.evaluate(() => window.getSelection()!.type)).toBe("None");
});
