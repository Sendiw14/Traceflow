import { expect, test, type Page } from "@playwright/test";

const DOCS = ["/docs", "/docs/getting-started", "/docs/instrumentation", "/docs/architecture", "/docs/deployment", "/docs/security"];

async function links(page: Page) {
  return page.evaluate(() => [...document.querySelectorAll("a[href]")].map((a) => a.getAttribute("href")!));
}

for (const path of DOCS) {
  test(`docs ${path}: banner, heading, and every link resolves`, async ({ page, request }) => {
    const res = await page.goto(path);
    expect(res?.status()).toBe(200);
    await expect(page.getByTestId("docs.version-banner")).toContainText("V1, in development");
    await expect(page.getByRole("heading", { level: 1 })).toHaveCount(1);
    const hrefs = [...new Set(await links(page))];
    for (const h of hrefs) {
      if (h.startsWith("#")) {
        expect(await page.locator(`[id="${h.slice(1)}"]`).count(), `anchor ${h} on ${path}`).toBe(1);
      } else if (h.startsWith("/")) {
        const [pathname, hash] = h.split("#");
        const r = await request.get(pathname!);
        expect(r.status(), `${h} linked from ${path}`).toBe(200);
        if (hash) expect((await r.text()).includes(`id="${hash}"`), `anchor ${h}`).toBe(true);
      } else {
        expect(h, `external link on ${path}`).toMatch(/^https:\/\/github\.com\/Sendiw14\/Traceflow/);
      }
    }
  });
}

test("docs nav marks the current page and prev/next follow the order", async ({ page }) => {
  await page.goto("/docs/instrumentation");
  await expect(page.getByTestId("docs.nav").getByRole("link", { name: "Instrumentation" })).toHaveAttribute("aria-current", "page");
  const pn = page.getByTestId("docs.prevnext");
  await expect(pn.getByRole("link", { name: /Getting started/ })).toBeVisible();
  await expect(pn.getByRole("link", { name: /Architecture/ })).toBeVisible();
});

test("copy buttons copy the code and announce it", async ({ page, context }) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await page.goto("/docs/getting-started");
  await page.getByTestId("docs.gs.copy-up").click();
  await expect(page.getByTestId("docs.gs.copy-up")).toHaveText("Copied");
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe("make up");
});

test("docs content: commands exist in the Makefile, deployment and security status match release evidence, ingest default", async ({ page }) => {
  await page.goto("/docs/getting-started");
  const text = await page.getByTestId("docs.article").innerText();
  for (const c of ["make env", "make up", "make down", "docker compose run --rm load"]) expect(text).toContain(c);
  await page.goto("/docs/deployment");
  const dep = await page.getByTestId("docs.article").innerText();
  // D-01 (contract change CC-01): status follows docs/testing/release-evidence.md and docs/runbooks/.
  expect(dep).toContain("compose.production.yaml");
  expect(dep).toContain("It has not been deployed to any host.");
  expect(dep).toContain("Sign-in has not been run against a real GitHub OAuth app");
  expect(dep).toContain("encrypted backups and production-size restore times are not tested");
  expect(dep).not.toMatch(/Not built yet|no TLS reverse proxy|no backup or restore procedure/i);
  expect(dep).toContain("TRACEFLOW_AUTH_SECRET");
  expect(dep).not.toContain("TRACEFLOW_DATABASE_URL=");
  await page.goto("/docs/security");
  const sec = await page.getByTestId("docs.article").innerText();
  expect(sec).toContain("Real GitHub sign-in has not been tested");
  expect(sec).toContain("Sign-in is implemented for the operator-prod profile");
  expect(sec).toContain("Remote OTLP ingestion is off by default");
  expect(sec).toContain("No independent security review has been done");
  expect(sec).toContain("fails on fixable high or critical vulnerabilities");
  expect(sec).not.toMatch(/No dependency or image vulnerability scan has been run|No hosted deployment, TLS or backup procedure exists/);
  await page.goto("/docs");
  const home = await page.getByTestId("docs.article").innerText();
  expect(home).toContain("Configuration written and validated; not deployed anywhere");
  expect(home).not.toMatch(/\bNot built\b/);
});
