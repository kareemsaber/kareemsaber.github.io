import { defineConfig } from "@playwright/test";

const review = process.env.PORTFOLIO_REVIEW_TEST === "1";
const port = review ? 4173 : 4174;
const baseURL = `http://127.0.0.1:${port}`;

export default defineConfig({
  testDir: "./tests",
  outputDir: review ? ".private/review-test-results" : "test-results",
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  workers: process.env.CI ? 2 : 4,
  reporter: "list",
  use: {
    baseURL,
    channel: process.env.PLAYWRIGHT_CHANNEL,
    trace: "retain-on-failure",
  },
  webServer: {
    command: review ? "node scripts/preview.mjs --review" : "node scripts/preview.mjs",
    env: { PORTFOLIO_PORT: String(port) },
    url: baseURL,
    reuseExistingServer: !process.env.CI,
  },
});
