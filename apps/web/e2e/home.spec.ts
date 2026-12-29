import { expect, test, type Page } from "@playwright/test";
import { measureText } from "./helpers";

// The public home page beyond the T-02..T-10 traps in landing.spec.ts (redesign spec §7, §8, §11.1, §12.1, §17).
// Needs no trace-api: the page is built from captured demo traces.
const URLS = {
  "local-dev": process.env.E2E_URL_LOCAL_DEV ?? "http://127.0.0.1:3100",
  "public-demo": process.env.E2E_URL_PUBLIC_DEMO ?? "http://127.0.0.1:3101",
  "operator-prod": process.env.E2E_URL_OPERATOR_PROD ?? "http://127.0.0.1:3102",
  unset: process.env.E2E_URL_PROFILE_UNSET ?? "http://127.0.0.1:3103",
  bogus: process.env.E2E_URL_PROFILE_BOGUS ?? "http://127.0.0.1:3104",
} as const;
const DESKTOP = { width: 1440, height: 900 }, PHONE = { width: 375, height: 812 };
test.use({ baseURL: URLS["local-dev"], viewport: DESKTOP });

async function open(page: Page) {
  await page.goto("/");
  await page.waitForLoadState("networkidle");
}

test("hero: the view and time sliders drive the figure and the readout from the keyboard", async ({ page }) => {
  await open(page);
  const view = page.getByTestId("home.hero.view"), time = page.getByTestId("home.hero.time"), readout = page.getByTestId("home.hero.readout");
  await expect(view).toHaveAttribute("aria-valuetext", "Object");
  await view.focus();
  await page.keyboard.press("End");
  await expect(view).toHaveAttribute("aria-valuetext", "Waterfall");
  await expect(readout).toContainText("At 12.0 ms, 9 spans are open.");
  await time.focus();
  await page.keyboard.press("ArrowLeft");
  await expect(readout).toContainText("At 11.9 ms, 9 spans are open.");
  await page.keyboard.press("Home");
  await expect(readout).toContainText("At 0.0 ms, 1 span is open.");
  await page.getByTestId("home.hero.replay").click();
  await expect(view).toHaveAttribute("aria-valuetext", "Object");
});

test("hero: scrolling turns the object into the waterfall, until the reader takes the slider", async ({ page }) => {
  await open(page);
  const view = page.getByTestId("home.hero.view");
  await page.evaluate(() => scrollTo(0, innerHeight * 1.1));
  await expect(view).toHaveAttribute("aria-valuetext", "Waterfall");
  await view.focus();
  await page.keyboard.press("Home");
  await page.evaluate(() => scrollTo(0, innerHeight * 0.9));
  await page.waitForTimeout(200);
  await expect(view).toHaveAttribute("aria-valuetext", "Object");
});

test("problem: connecting by parent ID reorders the same nine records", async ({ page }) => {
  await open(page);
  const rows = page.getByTestId("home.problem.rows").getByRole("listitem");
  const ids = () => rows.evaluateAll((els) => els.map((e) => (e as HTMLElement).dataset.span!));
  const loose = await ids();
  expect(loose).toHaveLength(9);
  await page.getByTestId("home.problem.connect").click();
  await expect(rows.first()).toContainText("no parent");
  const tree = await ids();
  expect([...tree].sort()).toEqual([...loose].sort());
  expect(tree).not.toEqual(loose);
  await page.getByRole("button", { name: "Show unordered rows" }).click();
  await expect.poll(ids).toEqual(loose);
});

test("five requests: the same scale shows real proportions", async ({ page }) => {
  await open(page);
  const bar = page.getByTestId("home.journey.chart").locator("[data-flip='bar-0']"), chart = page.getByTestId("home.journey.chart");
  const share = async () => (await bar.boundingBox())!.width / (await chart.boundingBox())!.width;
  expect(await share()).toBeGreaterThan(0.8);
  await page.getByLabel("Same scale").check();
  await expect.poll(share).toBeLessThan(0.05); // 26.6 of 828 ms
  await expect(page.getByTestId("home.journey.note")).toContainText("828");
});

test("walkthrough: scroll drives one continuous stage; reduced motion shows both states still", async ({ page, browser }) => {
  await open(page);
  const stage = page.getByTestId("home.walkthrough.stage");
  await expect(stage).toHaveAttribute("data-progress", "0");
  await page.locator("#architecture").evaluate((el) => scrollTo(0, el.getBoundingClientRect().top + scrollY - innerHeight)); // the stage has just ended
  await expect(stage).toHaveAttribute("data-progress", "1");
  const ctx = await browser.newContext({ baseURL: URLS["local-dev"], viewport: DESKTOP, reducedMotion: "reduce" });
  const still = await ctx.newPage();
  await open(still);
  await expect(still.getByTestId("home.walkthrough.stage")).toBeHidden();
  await expect(still.getByTestId("home.walkthrough.still").getByRole("img")).toHaveCount(2);
  await expect(still.getByTestId("home.hero.skip")).toBeHidden();
  await expect(still.getByRole("group", { name: "View", exact: true }).getByRole("button")).toHaveCount(2);
  await ctx.close();
});

test("chapter ruler: links land clear of the sticky header and mark the current chapter", async ({ page }) => {
  await open(page);
  const ruler = page.getByTestId("home.ruler");
  for (const [label, id] of [["Problem", "problem"], ["Architecture", "architecture"], ["Questions", "questions"]] as const) {
    await ruler.getByRole("link", { name: label, exact: true }).click();
    await expect(ruler.getByRole("link", { name: label, exact: true })).toHaveAttribute("aria-current", "location");
    const top = await page.locator(`#${id} h2`).first().evaluate((el) => el.getBoundingClientRect().top);
    expect(top, label).toBeGreaterThanOrEqual(64);
  }
  expect((await page.locator("[data-site-header]").boundingBox())!.height).toBeLessThanOrEqual(64);
});

test("phone: the Sections list opens, closes with Escape and closes after a choice", async ({ page }) => {
  await page.setViewportSize(PHONE);
  await open(page);
  const button = page.getByTestId("home.ruler.sections"), list = page.getByTestId("home.ruler").locator("details");
  await button.click();
  await expect(list).toHaveAttribute("open", "");
  await page.keyboard.press("Escape");
  await expect(list).not.toHaveAttribute("open", "");
  await expect(button).toBeFocused();
  await button.click();
  await list.getByRole("link", { name: "Run it" }).click();
  await expect(list).not.toHaveAttribute("open", "");
  await expect(page.locator("#run h2")).toBeInViewport();
});

test("360 by 640: the headline and the main action are in the first view", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 640 });
  await open(page);
  await expect(page.getByRole("heading", { level: 1 })).toBeInViewport({ ratio: 1 });
  await expect(page.getByTestId("home.cta-demo")).toBeInViewport({ ratio: 1 });
});

test("without JavaScript the page keeps its content and hides controls that cannot work", async ({ browser }) => {
  for (const viewport of [DESKTOP, PHONE]) {
    const ctx = await browser.newContext({ baseURL: URLS["local-dev"], viewport, javaScriptEnabled: false });
    const page = await ctx.newPage();
    await page.goto("/");
    await expect(page.getByTestId("home.hero.line").getByRole("img").filter({ visible: true })).toHaveCount(1);
    await expect(page.getByTestId("home.hero.view")).toBeHidden();
    await expect(page.getByTestId("home.problem.rows").getByRole("listitem")).toHaveCount(9);
    await expect(page.getByTestId("home.walkthrough.still").getByRole("img")).toHaveCount(2);
    await page.getByTestId("home.faq.item").first().locator("summary").click(); // native disclosure
    await expect(page.getByTestId("home.faq.item").first()).toContainText("No. V1 is in development");
    expect((await measureText(page)).overflow).toBe(0);
    await ctx.close();
  }
});

test("figures that throw fall back to their still drawings and leave the page working", async ({ page }) => {
  // Both scroll stages need IntersectionObserver; without it their effects throw inside the figures' error boundaries.
  await page.addInitScript(() => { delete (window as { IntersectionObserver?: unknown }).IntersectionObserver; });
  await open(page);
  await expect(page.getByTestId("home.hero.line").getByRole("img").filter({ visible: true })).toHaveCount(1);
  await expect(page.getByTestId("home.walkthrough.still").getByRole("img").filter({ visible: true })).toHaveCount(2);
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await expect(page.getByTestId("home.cta-demo")).toBeVisible();
});

test("every width: no overflow, no text under 12 px, no console output, nothing from another origin", async ({ page }) => {
  const faults: string[] = [];
  page.on("console", (m) => { if (m.type() === "error" || m.type() === "warning") faults.push(`console: ${m.text().slice(0, 200)}`); });
  page.on("pageerror", (e) => faults.push(`page error: ${e.message}`));
  page.on("request", (r) => { const u = new URL(r.url()); if (/^https?:$/.test(u.protocol) && u.origin !== URLS["local-dev"]) faults.push(`other origin: ${u.origin}`); });
  for (const width of [320, 360, 375, 768, 1024, 1180, 1440, 1920]) {
    await page.setViewportSize({ width, height: 900 });
    await open(page);
    const { overflow, small } = await measureText(page);
    if (overflow > 0) faults.push(`${width}: overflow ${overflow}px`);
    for (const s of small) faults.push(`${width}: ${s.px}px "${s.text}" in ${s.where}`);
  }
  expect(faults).toEqual([]);
});

test("a late web font moves nothing: layout shift stays within 0.02", async ({ page }) => {
  await page.route("**/*.woff2", async (r) => { await new Promise((ok) => setTimeout(ok, 1200)); await r.continue(); });
  await page.addInitScript(() => {
    const w = window as unknown as { shift: number }; w.shift = 0;
    new PerformanceObserver((l) => { for (const e of l.getEntries()) w.shift += (e as unknown as { value: number }).value; }).observe({ type: "layout-shift", buffered: true });
  });
  for (const viewport of [{ width: 360, height: 640 }, { width: 412, height: 823 }, DESKTOP]) {
    await page.setViewportSize(viewport);
    await open(page);
    await page.waitForTimeout(500);
    expect(await page.evaluate(() => (window as unknown as { shift: number }).shift), `${viewport.width} px`).toBeLessThanOrEqual(0.02);
  }
});

test.describe("metadata (one build, every profile)", () => {
  const PUBLIC = ["/", "/docs", "/docs/getting-started", "/docs/instrumentation", "/docs/architecture", "/docs/deployment", "/docs/security"];
  const meta = (page: Page) => page.evaluate(() => {
    const m = (q: string) => document.querySelector(q)?.getAttribute("content") ?? null;
    return { title: document.title, description: m("meta[name=description]"), robots: m("meta[name=robots]"), image: m("meta[property='og:image']"), alt: m("meta[property='og:image:alt']"), card: m("meta[name='twitter:card']"), canonical: document.querySelector("link[rel=canonical]")?.getAttribute("href") ?? null };
  });

  test("titles and descriptions are unique and present", async ({ page }) => {
    const seen = [];
    for (const p of PUBLIC) { await page.goto(p); seen.push(await meta(page)); }
    expect(new Set(seen.map((s) => s.title)).size).toBe(PUBLIC.length);
    expect(new Set(seen.map((s) => s.description)).size).toBe(PUBLIC.length);
    expect(seen.every((s) => s.description)).toBe(true);
  });

  for (const [kind, base] of Object.entries(URLS).filter(([k]) => k !== "public-demo")) {
    test(`${kind}: nothing may be indexed`, async ({ page, request }) => {
      expect(await (await request.get(`${base}/robots.txt`)).text()).toMatch(/^User-Agent: \*\nDisallow: \/\s*$/);
      expect((await request.get(`${base}/sitemap.xml`)).status()).toBe(404);
      for (const p of ["/", "/docs"]) { await page.goto(`${base}${p}`); expect((await meta(page)).robots, p).toContain("noindex"); }
    });
  }

  test("local-dev has no public URL, so no absolute URL and no social image", async ({ page }) => {
    await page.goto("/");
    expect(await meta(page)).toMatchObject({ image: null, card: null, canonical: null });
  });

  test("public-demo: indexable, canonical, sitemap and a social image that exists", async ({ page, request }) => {
    const base = URLS["public-demo"], origin = "https://traceflow.invalid"; // set in e2e/serve.sh
    const robots = await (await request.get(`${base}/robots.txt`)).text();
    expect(robots).toContain("Allow: /");
    expect(robots).toContain(`Sitemap: ${origin}/sitemap.xml`);
    const sitemap = await request.get(`${base}/sitemap.xml`);
    expect(sitemap.headers()["content-type"]).toContain("application/xml");
    for (const p of PUBLIC) expect(await sitemap.text()).toContain(`<loc>${origin}${p}</loc>`);
    await page.goto(`${base}/`);
    const m = await meta(page);
    expect(m).toMatchObject({ robots: "index, follow", image: `${origin}/og.png`, card: "summary_large_image" });
    expect(new URL(m.canonical!).href).toBe(`${origin}/`);
    expect(m.alt).toContain("nine spans");
    const image = await request.get(`${base}/og.png`);
    expect(image.headers()["content-type"]).toBe("image/png");
    const png = await image.body();
    expect([png.readUInt32BE(16), png.readUInt32BE(20)]).toEqual([1200, 630]);
    expect(png.length).toBeLessThanOrEqual(200 * 1024);
    const ld = JSON.parse((await page.locator("script[type='application/ld+json']").textContent())!);
    expect(Object.keys(ld).sort()).toEqual(["@context", "@type", "codeRepository", "description", "license", "name", "programmingLanguage"]);
  });
});
