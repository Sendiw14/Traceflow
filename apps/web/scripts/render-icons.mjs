#!/usr/bin/env node
// Renders src/app/icon.svg into src/app/favicon.ico (16, 32, 48 px PNG entries) and src/app/apple-icon.png (180 px).
// Usage: node scripts/render-icons.mjs   (needs the Playwright Chromium already used by the e2e suite)
import { chromium } from "@playwright/test";
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const app = resolve(dirname(fileURLToPath(import.meta.url)), "../src/app");
const svg = readFileSync(resolve(app, "icon.svg"), "utf8");
const browser = await chromium.launch();
const page = await browser.newPage();
async function png(size, pad = 0, opaque = false) {
  await page.setViewportSize({ width: size, height: size });
  const inner = svg.replace("<svg ", `<svg width="${size - 2 * pad}" height="${size - 2 * pad}" `);
  await page.setContent(`<html><body style="margin:0;background:${opaque ? "white" : "transparent"};display:grid;place-items:center;width:${size}px;height:${size}px">${inner}</body></html>`);
  return page.screenshot({ type: "png", omitBackground: !opaque }); // RGBA for ICO; opaque for Apple (iOS fills transparency black)
}
const entries = [];
for (const s of [16, 32, 48]) entries.push([s, await png(s)]); // sequential: one page, one viewport at a time
// ICO container with PNG payloads (supported by every current browser).
const header = Buffer.alloc(6); header.writeUInt16LE(0, 0); header.writeUInt16LE(1, 2); header.writeUInt16LE(entries.length, 4);
let offset = 6 + 16 * entries.length;
const dir = entries.map(([s, data]) => {
  const e = Buffer.alloc(16);
  e.writeUInt8(s, 0); e.writeUInt8(s, 1); e.writeUInt16LE(1, 4); e.writeUInt16LE(32, 6);
  e.writeUInt32LE(data.length, 8); e.writeUInt32LE(offset, 12); offset += data.length; return e;
});
writeFileSync(resolve(app, "favicon.ico"), Buffer.concat([header, ...dir, ...entries.map(([, d]) => d)]));
writeFileSync(resolve(app, "apple-icon.png"), await png(180, 18, true));
await browser.close();
console.log("wrote favicon.ico (16, 32, 48) and apple-icon.png (180)");
