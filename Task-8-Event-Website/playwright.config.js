import { defineConfig } from "@playwright/test";

// Full-journey E2E (Step 3/4): register → seat confirmed → event fills →
// next person waitlisted → organiser logs in and sees the list.
// Runs against `npm run dev` with a real Supabase project in .env.local.
export default defineConfig({
  testDir: "./tests/e2e",
  timeout: 60_000,
  use: { baseURL: process.env.E2E_BASE_URL || "http://localhost:3000" },
  webServer: process.env.E2E_BASE_URL
    ? undefined
    : {
        command: "npm run dev",
        url: "http://localhost:3000",
        reuseExistingServer: true,
        timeout: 120_000,
      },
});
