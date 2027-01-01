import { defineConfig, devices } from "@playwright/test";

const PORT = 3911;

/** Runs against the public demo, so no Supabase project or credentials are needed. */
export default defineConfig({
  testDir: "./e2e",
  workers: 1,
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [["list"], ["html", { open: "never" }]] : "list",
  use: {
    baseURL: `http://localhost:${PORT}`,
    channel: "chrome",
    trace: "retain-on-failure",
  },
  projects: [
    { name: "desktop", use: { viewport: { width: 1440, height: 900 } }, testIgnore: /mobile/ },
    {
      name: "mobile",
      // `devices` sets its own browser engine settings; channel stays Chrome.
      use: { ...devices["Pixel 7"], channel: "chrome" },
      testMatch: /mobile/,
    },
  ],
  webServer: {
    command: `npm run start -- -p ${PORT}`,
    url: `http://localhost:${PORT}/demo`,
    reuseExistingServer: false,
  },
});
