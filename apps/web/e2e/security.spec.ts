import { expect, test, type Page } from "@playwright/test";

// Redesign spec §18 (R1b): nonce-based CSP on every document, all profiles, including gated 404s; no violations
// on real pages; an injected inline script without the nonce is blocked.
const URLS = {
  "local-dev": process.env.E2E_URL_LOCAL_DEV ?? "http://127.0.0.1:3100",
  "public-demo": process.env.E2E_URL_PUBLIC_DEMO ?? "http://127.0.0.1:3101",
  "operator-prod": process.env.E2E_URL_OPERATOR_PROD ?? "http://127.0.0.1:3102",
  unset: process.env.E2E_URL_PROFILE_UNSET ?? "http://127.0.0.1:3103",
} as const;

const nonceOf = (csp: string) => /'nonce-([^']+)'/.exec(csp)?.[1];

test("every document carries a per-request nonce CSP, including gated and plain 404s", async ({ request }) => {
  const cases: [string, string, number][] = [
    [URLS["local-dev"], "/", 200], [URLS["local-dev"], "/docs/security", 200], [URLS["local-dev"], "/app", 200],
    [URLS["local-dev"], "/demo", 200], [URLS["local-dev"], "/no-such-page", 404],
    [URLS["public-demo"], "/app/settings", 404], [URLS["operator-prod"], "/login", 200], [URLS["operator-prod"], "/demo", 404],
    [URLS.unset, "/app", 404],
  ];
  for (const [base, path, code] of cases) {
    const r1 = await request.get(`${base}${path}`, { maxRedirects: 0 });
    const r2 = await request.get(`${base}${path}`, { maxRedirects: 0 });
    expect(r1.status(), path).toBe(code);
    const csp = r1.headers()["content-security-policy"] ?? "";
    expect(csp, `${base}${path}`).toContain("script-src 'self' 'nonce-");
    expect(csp).toContain("'strict-dynamic'");
    expect(csp).toContain("frame-ancestors 'none'");
    expect(csp).toContain("object-src 'none'");
    expect(csp).not.toContain("unsafe-eval");
    expect(csp).not.toContain("upgrade-insecure-requests"); // plain-http loopback must not be upgraded
    const n = nonceOf(csp)!;
    expect(n, path).toBeTruthy();
    expect(nonceOf(r2.headers()["content-security-policy"] ?? ""), `${path} nonce must change per request`).not.toBe(n);
    const html = await r1.text();
    for (const m of html.matchAll(/<script\b[^>]*>/g)) expect(m[0], `${path}: script without the response nonce`).toContain(`nonce="${n}"`);
  }
});

async function violations(page: Page) {
  await page.addInitScript(() => {
    (window as unknown as { __csp: string[] }).__csp = [];
    document.addEventListener("securitypolicyviolation", (e) => (window as unknown as { __csp: string[] }).__csp.push(`${e.violatedDirective} ${e.blockedURI}`));
  });
}

const PAGES = ["/", "/docs", "/docs/getting-started", "/demo", "/app", "/app/traces", "/app/services", "/app/map", "/app/analytics", "/app/onboarding", "/app/settings", "/no-such-page"];

test("real pages load and hydrate with zero CSP violations", async ({ page }) => {
  await violations(page);
  const console: string[] = [];
  page.on("console", (m) => { if (/Content Security Policy|Refused to/i.test(m.text())) console.push(m.text()); });
  for (const p of PAGES) {
    await page.goto(`${URLS["local-dev"]}${p}`);
    await page.waitForLoadState("networkidle");
    expect(await page.evaluate(() => (window as unknown as { __csp: string[] }).__csp), p).toEqual([]);
  }
  expect(console).toEqual([]);
});

test("markup injected into the served HTML cannot run: inline script without the nonce, inline event handler", async ({ page }) => {
  await violations(page);
  // Simulate an HTML-injection bug: the server's own response (with its real CSP header) gains attacker markup.
  await page.route(`${URLS["local-dev"]}/docs`, async (route) => {
    const res = await route.fetch();
    const body = (await res.text()).replace("</body>", '<script>window.__pwned = "script"</script><img src="/x.png" onerror="window.__pwned = \'handler\'"></body>');
    await route.fulfill({ response: res, body });
  });
  await page.goto(`${URLS["local-dev"]}/docs`);
  await page.waitForLoadState("networkidle");
  expect(await page.evaluate(() => (window as unknown as { __pwned?: string }).__pwned)).toBeUndefined();
  const v = await page.evaluate(() => (window as unknown as { __csp: string[] }).__csp);
  expect(v.filter((x) => x.startsWith("script-src")).length, v.join(" | ")).toBeGreaterThanOrEqual(2);
  await expect(page.getByTestId("docs.article")).toBeVisible(); // the page itself still works
});
