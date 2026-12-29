// R7 evidence: the interactive states (connected rows, journey tabs, same scale, open lists). Same env as shots.mjs.
import { chromium } from "@playwright/test";
import { fileURLToPath } from "node:url";
const OUT = process.env.OUT ?? fileURLToPath(new URL("../../../../docs/testing/screenshots/r7-home/", import.meta.url));
const b = await chromium.launch({ channel: process.env.CHROME_CHANNEL });
await Promise.all([[1440, 900], [375, 812]].map(async ([width, height]) => {
  const p = await b.newPage({ viewport: { width, height } }); await p.goto((process.env.BASE ?? "http://127.0.0.1:3100") + "/"); await p.waitForLoadState("networkidle");
  const shot = async (id, name) => { await p.waitForTimeout(950); await p.getByTestId(id).screenshot({ path: `${OUT}state-${name}-${width}.png` }); };
  await p.getByTestId("home.problem.connect").click(); await shot("home.problem", "connected");
  for (const i of [1, 2, 3, 4]) { await p.getByRole("tab").nth(i).click(); await shot("home.journey-section", `request-${i}`); }
  await p.getByLabel("Same scale").check(); await shot("home.journey-section", "same-scale");
  const row = p.getByTestId("home.specimen.parallel"); await row.getByRole("treeitem").nth(2).click(); await shot("home.specimen.parallel", "selected");
  await row.getByRole("button", { name: "table" }).click(); await shot("home.specimen.parallel", "table");
  if (width < 1180) { await p.getByTestId("home.ruler.sections").click(); await p.screenshot({ path: `${OUT}state-sections-${width}.png` }); }
  await p.close();
}));
await b.close(); console.log("done");
