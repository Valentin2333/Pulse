import path from "node:path";
import { defineConfig } from "@playwright/test";

/**
 * README screenshots. Kept out of the normal suite: the main config only picks up
 * `*.spec.ts`, and this config only picks up `*.shot.ts`.
 *
 *   npx playwright test -c e2e/screenshots.config.ts
 */
const PORT = 3100;
const root = path.resolve(import.meta.dirname, "..");

export default defineConfig({
  testDir: ".",
  testMatch: "**/*.shot.ts",
  outputDir: path.join(root, "test-results", "screenshots"),
  fullyParallel: true,
  reporter: "list",
  use: { baseURL: `http://localhost:${PORT}`, browserName: "chromium" },
  webServer: {
    command: `npm run build && npx next start -p ${PORT}`,
    cwd: root,
    url: `http://localhost:${PORT}`,
    reuseExistingServer: !process.env.CI,
    timeout: 240_000,
    env: { DATA_SOURCE: "fixture" },
  },
});
