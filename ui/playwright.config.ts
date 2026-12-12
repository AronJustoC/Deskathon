import { tmpdir } from "node:os";
import { join } from "node:path";
import { defineConfig, devices } from "@playwright/test";

export default defineConfig({
  testDir: "./e2e",
  // Fuera del repo: biome lintaría los artefactos generados en ui/test-results.
  outputDir: join(tmpdir(), "penguin-ops-e2e"),
  timeout: 60_000,
  workers: 1,
  reporter: "list",
  use: { baseURL: "http://127.0.0.1:8765" },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
  webServer: {
    command: "bash e2e/arrancar-nucleo.sh",
    url: "http://127.0.0.1:8765/api/v1/snapshot",
    timeout: 60_000,
    reuseExistingServer: false,
  },
});
