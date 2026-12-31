import { test, expect } from "@playwright/test";

// Full-journey E2E against the LIVE deployment (or a local dev server
// wired to the same Supabase project):
//   E2E_BASE_URL=https://buea-builders-meetup.vercel.app npm run test:e2e
//
// Journey: event page reads the real database (title + seats) →
// register a fresh unique email → seat confirmed (or waitlisted if the
// event has filled) → register again with the same email →
// "Already registered" → /organiser redirects unauthenticated visitors
// to /login → login page renders.
//
// Test registrations are named "Datheon Test …" so the organiser can
// spot and cancel them from the dashboard. The organiser-login leg is
// not automated here because the organiser password is Clinton's alone;
// it is verified manually (see WALKTHROUGH.md).
const stamp = Date.now();
const email = `datheon-test-${stamp}@example.com`;
const name = `Datheon Test ${stamp}`;

test("event page shows the real event and seats", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toContainText(
    "Buea Builders Meetup",
  );
  await expect(page.getByText(/seats only/)).toBeVisible();
  await expect(page.getByText(/of \d+ seats left/)).toBeVisible();
});

test("visitor registers, then duplicate email is refused", async ({ page }) => {
  await page.goto("/");
  await page.getByLabel("Full name").fill(name);
  await page.getByLabel("Email", { exact: true }).fill(email);
  await page.getByRole("button", { name: /Register|waiting list/ }).click();
  // Confirmed while seats remain; waitlist is the correct outcome once full.
  await expect(
    page.getByText(/Your seat is confirmed|waiting list/),
  ).toBeVisible({ timeout: 30_000 });

  await page.goto("/");
  await page.getByLabel("Full name").fill(name);
  await page.getByLabel("Email", { exact: true }).fill(email);
  await page.getByRole("button", { name: /Register|waiting list/ }).click();
  await expect(page.getByText("Already registered")).toBeVisible({
    timeout: 30_000,
  });
});

test("organiser page is private and login renders", async ({ page }) => {
  await page.goto("/organiser");
  await expect(page).toHaveURL(/\/login/);
  await expect(
    page.getByRole("heading", { name: "Organiser login" }),
  ).toBeVisible();
  await expect(page.getByLabel("Password")).toBeVisible();
});
