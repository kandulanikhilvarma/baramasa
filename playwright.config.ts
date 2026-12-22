import { defineConfig, devices } from "@playwright/test";

const url = process.env.E2E_URL ?? "http://localhost:3000";
export default defineConfig({
  testDir: "tests/e2e", testMatch: "*.e2e.ts", timeout: 45_000, fullyParallel: true, workers: 2, retries: process.env.CI ? 1 : 0, reporter: "list",
  use: { baseURL: url, channel: "chrome", trace: "retain-on-failure" },
  projects: [
    { name: "desktop", use: { viewport: { width: 1280, height: 860 } } },
    { name: "phone", use: { ...devices["Pixel 7"], channel: "chrome" } },
  ],
  webServer: process.env.E2E_URL ? undefined : { command: "npm run start", url, reuseExistingServer: true, timeout: 60_000 },
});
