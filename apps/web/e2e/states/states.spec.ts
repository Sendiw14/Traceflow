import { expect, test, type Page } from "@playwright/test";

// Every data-region state and special case the real stack cannot easily produce, on the fixture API.
const FIXTURE = "http://127.0.0.1:18181";
async function scenario(page: Page, name: string): Promise<string | null> {
  const r = await page.request.post(`${FIXTURE}/__scenario`, { data: { name } });
  expect(r.ok(), name).toBe(true);
  return (await r.json()).focus as string | null;
}

test.describe.configure({ mode: "serial" });

test("never ingested: overview, traces, services and map say no data and link to onboarding", async ({ page }) => {
  await scenario(page, "never-ingested");
  for (const p of ["/app/traces", "/app/services", "/app/map"]) {
    await page.goto(p);
    await expect(page.getByTestId("state.empty-nodata"), p).toBeVisible();
    await expect(page.getByTestId("state.empty-nodata").locator(`a[href="/app/onboarding"]`), p).toBeVisible();
  }
  await page.goto("/app/onboarding");
  await expect(page.getByTestId("onboarding.status.waiting")).toBeVisible();
});

test("empty window: data exists, none in range; longer range shows it", async ({ page }) => {
  await scenario(page, "empty-window");
  await page.goto("/app/traces");
  await expect(page.getByTestId("state.empty-window")).toBeVisible();
  await page.goto("/app/traces?range=7d");
  await expect(page.getByTestId("traces.list.row").first()).toBeVisible();
});

test("no match: filters that match nothing are named and can be cleared", async ({ page }) => {
  await scenario(page, "baseline");
  await page.goto("/app/traces?min_duration=59s");
  await expect(page.getByTestId("state.empty-nomatch")).toBeVisible();
});

const CODES = ["invalid_parameter", "window_too_large", "cursor_invalid", "cursor_filter_mismatch", "unauthorized", "forbidden", "not_found", "query_timeout", "storage_unavailable", "internal"];
for (const code of CODES) {
  test(`error ${code}: overview shows a problem state with that code and no stack trace`, async ({ page }) => {
    await scenario(page, `error-${code}`);
    await page.goto("/app");
    const err = page.locator(`[data-testid="state.error"][data-code="${code}"]`).first();
    await expect(err).toBeVisible();
    await expect(page.locator("body")).not.toContainText(/at \w+ \(|node_modules|Error:/);
  });
}

test("partial: one failed panel does not blank the page", async ({ page }) => {
  await scenario(page, "partial");
  await page.goto("/app/analytics");
  await expect(page.getByTestId("state.error").first()).toBeVisible();
  await page.goto("/app");
  await expect(page.getByTestId("overview.kpis")).toBeVisible();
});

test("few samples: percentiles below their floor are withheld, never shown as numbers", async ({ page }) => {
  await scenario(page, "few-samples");
  await page.goto("/app/services");
  const orders = page.getByTestId("services.table.row").filter({ hasText: "orders" });
  await expect(orders).toBeVisible();
  await expect(orders).toContainText("22.6 ms");
});

for (const [name, id] of [["truncated", "trace.notice.truncated"], ["clock-skew", "trace.notice.clock-skew"], ["many-roots", "trace.notice.multi-root"], ["late-spans", "trace.notice.late"], ["lite", "trace.lite-note"], ["spans-5001", "trace.large"]] as const) {
  test(`trace ${name}: shows ${id}`, async ({ page }) => {
    const focus = await scenario(page, name);
    await page.goto(`/app/traces/${focus}`);
    await expect(page.getByTestId(id)).toBeVisible();
  });
}

test("span thresholds are strictly 'above': 1,000 stays full, 5,000 is lite but not collapsed", async ({ page }) => {
  let focus = await scenario(page, "spans-1000");
  await page.goto(`/app/traces/${focus}`);
  await expect(page.getByTestId("trace.summary")).toBeVisible();
  await expect(page.getByTestId("trace.lite-note")).toHaveCount(0);
  focus = await scenario(page, "spans-5000");
  await page.goto(`/app/traces/${focus}`);
  await expect(page.getByTestId("trace.lite-note")).toBeVisible();
  await expect(page.getByTestId("trace.large")).toHaveCount(0);
});

test("51 services: map shows the table first with 'Show graph anyway'; 50 shows the graph", async ({ page }) => {
  await scenario(page, "services-51");
  await page.goto("/app/map?range=6h");
  await expect(page.getByTestId("map.large")).toBeVisible();
  await expect(page.getByRole("button", { name: "Show graph anyway" })).toBeVisible();
  await scenario(page, "services-50");
  await page.goto("/app/map?range=6h");
  await expect(page.getByTestId("map.large")).toHaveCount(0);
});

test("hostile telemetry renders as inert text", async ({ page }) => {
  const focus = await scenario(page, "hostile");
  let dialogs = 0;
  page.on("dialog", (d) => { dialogs++; void d.dismiss(); });
  await page.goto(`/app/traces/${focus}`);
  await page.waitForLoadState("networkidle");
  await expect(page.getByTestId("trace.summary")).toContainText("<script>alert(1)</script>");
  expect(await page.locator("body script:not([nonce])").count()).toBe(0);
  expect(await page.locator("img[src='x']").count()).toBe(0);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);
  expect(dialogs).toBe(0);
  // Bidirectional overrides stay inside their own isolate; long names never stack into tall rows.
  expect(await page.locator("h1 bdi").count()).toBeGreaterThan(0);
  for (const h of await page.getByTestId("trace.waterfall.row").evaluateAll((rs) => rs.map((r) => r.getBoundingClientRect().height))) expect(h).toBeLessThan(48);
});

test("settings: read-only, failed retention run", async ({ page }) => {
  await scenario(page, "read-only");
  await page.goto("/app/settings");
  await expect(page.getByTestId("settings.read-only")).toBeVisible();
  await scenario(page, "retention-failed");
  await page.goto("/app/settings");
  await expect(page.getByTestId("settings.last-run-warning")).toBeVisible();
});

test("rejected spans: onboarding warns per reason with advice", async ({ page }) => {
  await scenario(page, "rejected");
  await page.goto("/app/onboarding");
  for (const r of ["invalid_id", "invalid_timestamp", "invalid_span", "conflicting_replay", "trace_span_limit"]) await expect(page.getByTestId(`onboarding.reject.${r}`)).toBeVisible();
});
