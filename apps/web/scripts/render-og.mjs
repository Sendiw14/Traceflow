#!/usr/bin/env node
// Renders public/og.png (1200 by 630) from the real home page: its lockup, its H1 and its hero object at the fixed studio pose.
// Usage: BASE=http://127.0.0.1:3100 node scripts/render-og.mjs   (a running production build; CHROME_CHANNEL=chrome uses installed Chrome)
import { chromium } from "@playwright/test";
import { statSync } from "node:fs";
import { fileURLToPath } from "node:url";

const out = fileURLToPath(new URL("../public/og.png", import.meta.url));
const browser = await chromium.launch({ channel: process.env.CHROME_CHANNEL });
const page = await browser.newPage({ viewport: { width: 1200, height: 630 } });
await page.goto(`${process.env.BASE ?? "http://127.0.0.1:3100"}/`);
await page.waitForLoadState("networkidle");
await page.getByTestId("home.hero.skip").click();
await page.evaluate(() => {
  const lockup = document.querySelector("header a"), h1 = document.querySelector("h1"), figure = document.querySelector("[data-testid='home.hero.line']");
  const card = document.createElement("div");
  card.style.cssText = "position:fixed;inset:0;z-index:9999;background:var(--tf-paper);overflow:hidden";
  lockup.style.cssText = "position:absolute;left:64px;top:56px;zoom:1.7";
  lockup.style.left = lockup.style.top = "36px";
  h1.style.cssText = "position:absolute;left:60px;bottom:60px;width:560px;margin:0;font-size:76px";
  figure.style.cssText = "position:absolute;left:560px;top:80px;width:700px;max-width:none";
  card.append(lockup, h1, figure);
  document.body.append(card);
});
await page.waitForTimeout(200);
await page.screenshot({ path: out });
await browser.close();
const kb = statSync(out).size / 1024;
console.log(`wrote og.png, ${kb.toFixed(0)} KB`);
if (kb > 200) process.exit(1);
