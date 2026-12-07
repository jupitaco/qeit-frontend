import { defineConfig } from "@playwright/test";

/**
 * End-to-end checks against a running QEIT (frontend on 3000 with the API behind /api).
 * Start the stack first (docker compose up, or the API, worker and `next dev`).
 */
export default defineConfig({
  testDir: "./e2e",
  timeout: 180_000,
  workers: 1,
  reporter: [["list"]],
  use: {
    baseURL: process.env.QEIT_URL ?? "http://localhost:3000",
    launchOptions: process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : undefined,
    screenshot: "only-on-failure",
    viewport: { width: 1360, height: 900 },
  },
});
