import { defineConfig } from "@playwright/test";

// State coverage on the test-only fixture API (redesign spec §19.2). Separate from playwright.config.ts on purpose:
// that suite still demands the real stack, and these specs never stand in for real OTLP journeys.
export default defineConfig({
  testDir: "e2e/states",
  timeout: 60_000,
  expect: { timeout: 10_000 },
  workers: 1, // one fixture API, one active scenario at a time
  use: { baseURL: "http://127.0.0.1:3200" },
  projects: [
    { name: "chromium", use: { channel: process.env.CHROME_CHANNEL } }, // unset (CI) uses the pinned Playwright Chromium
    { name: "firefox", use: { browserName: "firefox" }, testMatch: /trace-view\.spec\.ts/ },
    { name: "webkit", use: { browserName: "webkit" }, testMatch: /trace-view\.spec\.ts/ },
  ],
  webServer: { command: "sh e2e/fixture-serve.sh", url: "http://127.0.0.1:3200", reuseExistingServer: !process.env.CI, timeout: 240_000 },
});
