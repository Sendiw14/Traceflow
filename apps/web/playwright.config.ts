import { defineConfig } from "@playwright/test";

// Journeys run against the REAL stack: trace-api + Postgres with live demo traces (compose + `traffic`, or any
// trace-api reachable via TRACE_API_URL / TRACEFLOW_SERVICE_TOKEN). Set E2E_BASE_URL to test an already-running web.
const external = process.env.E2E_BASE_URL;
const baseURL = external ?? "http://127.0.0.1:3100";

const CROSS_ENGINE = /(smoke|a11y|home|security|demo)\.spec\.ts/;

export default defineConfig({
  testDir: "e2e",
  testIgnore: ["states/**", "fixture-api/**"], // fixture-API state coverage runs from playwright.fixture.config.ts
  timeout: 60_000,
  expect: { timeout: 10_000 },
  workers: 1,
  use: { baseURL },
  // Every spec runs in Chromium; the engine-sensitive ones also run in Firefox and WebKit (redesign spec §19.3).
  // CHROME_CHANNEL=chrome runs on an installed Chrome; unset (CI) uses the pinned Playwright Chromium.
  projects: [
    { name: "chromium", use: { channel: process.env.CHROME_CHANNEL } },
    { name: "firefox", use: { browserName: "firefox" }, testMatch: CROSS_ENGINE },
    { name: "webkit", use: { browserName: "webkit" }, testMatch: CROSS_ENGINE },
  ],
  webServer: external
    ? undefined
    : {
        command: "sh e2e/serve.sh",
        url: baseURL,
        reuseExistingServer: !process.env.CI,
        timeout: 240_000,
      },
});
