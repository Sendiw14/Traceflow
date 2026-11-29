// Screenshots for gate R2: every treatment at 375 and 1440 px, object (t=0) and waterfall (t=1) poses.
// Run with the prototype server up: pnpm proto:turn & node prototypes/turn/shots.mjs
import { chromium } from "@playwright/test";
import { fileURLToPath } from "node:url";
const out = fileURLToPath(new URL("../../../../docs/testing/screenshots/r2-turn/", import.meta.url));
const b = await chromium.launch();
for (const width of [375, 1440]) for (const tr of ["studio", "drafted", "planes"]) for (const t of [0, 1]) {
  const p = await b.newPage({ viewport: { width, height: 900 }, deviceScaleFactor: 1 });
  await p.goto(`http://127.0.0.1:5180/?treatment=${tr}&t=${t}&time=12`);
  await p.waitForSelector("svg polygon");
  await p.locator("section").screenshot({ path: `${out}${tr}-${t === 0 ? "object" : "waterfall"}-${width}.png` });
  await p.close();
}
await b.close();
console.log("12 screenshots in docs/testing/screenshots/r2-turn/");
