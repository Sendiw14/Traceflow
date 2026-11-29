import { readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { expect, test } from "@playwright/test";
import { findTrace, requireStack } from "./helpers";

// Redesign R1a truth fixes (redesign spec §3.2: D-02, D-03, D-04, D-12). D-01 is asserted in docs.spec.ts.
test.beforeAll(requireStack);

test("D-04: home title names the brand once", async ({ page }) => {
  await page.goto("/");
  await expect(page).toHaveTitle("TRACEFLOW — every request has a story");
  await page.goto("/docs");
  await expect(page).toHaveTitle("Documentation · TRACEFLOW");
});

test("D-02: settings derives the operator line from the profile (local-dev: no sign-in, placeholder actor)", async ({ page }) => {
  await page.goto("/app/settings");
  const op = page.getByTestId("settings.operator");
  await expect(op).toHaveText('The local-dev profile has no sign-in. Retention changes are recorded in the audit log under the local-dev placeholder actor "0".');
  await expect(page.getByTestId("settings")).not.toContainText("Sign-in is not implemented");
});

test("D-03: onboarding shows and copies exactly infra/otel/collector.yaml", async ({ page, context }) => {
  const infra = readFileSync(resolve(dirname(fileURLToPath(import.meta.url)), "../../../infra/otel/collector.yaml"), "utf8");
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await page.goto("/app/onboarding");
  const pre = page.getByTestId("onboarding.collector-config").locator("pre code");
  expect(await pre.evaluate((el) => el.textContent)).toBe(infra);
  await page.getByTestId("onboarding.config.copy").click();
  await expect(page.getByTestId("onboarding.config.copy")).toHaveText("Copied");
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(infra);
});

test("D-12: no-error traces say 'No error spans', never 'OK'; no 'complete' claim", async ({ page }) => {
  await page.goto("/app/traces?status=ok_or_unset");
  const rows = page.getByTestId("traces.list.row");
  await expect(rows.first()).toBeVisible();
  await expect(rows.first()).toContainText("No error spans");
  const list = page.getByTestId("traces.list");
  await expect(list.getByText("OK", { exact: true })).toHaveCount(0);
  await expect(list.getByText("complete", { exact: true })).toHaveCount(0);
  await expect(list.getByText("No gaps detected").first()).toBeVisible();

  const t = await findTrace("&status=ok_or_unset");
  await page.goto(`/app/traces/${t.trace_id}`);
  await expect(page.getByTestId("trace.summary")).toContainText("No error spans");
  await expect(page.getByTestId("trace.summary").getByText("OK", { exact: true })).toHaveCount(0);
});
