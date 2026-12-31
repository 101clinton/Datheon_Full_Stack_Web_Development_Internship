# Task 8 Walkthrough — Buea Builders Meetup

Live: https://buea-builders-meetup.vercel.app
(sky blue + white, Next.js + Supabase)

## How registration works
1. Public page (Server Component) reads the published event and seat
   counts with the anon key; Row Level Security allows counts, never
   other people's details.
2. Form submits to a Server Action; `checkRegistration()` validates
   name/email/phone/event id on the server.
3. `register_for_event()` in Postgres locks the event row
   (`SELECT ... FOR UPDATE`), counts confirmed seats inside the lock,
   inserts `confirmed` or `waitlist`. Simultaneous last-seat
   registrations serialise: exactly one confirmed, the rest waitlisted
   in order. No JavaScript timing can beat it.
4. Duplicate email → partial unique index → "Already registered".
5. `/organiser` checks the Supabase Auth session AND the `organisers`
   allowlist server-side; RLS repeats the check in Postgres. Cancel
   promotes the waitlist head under the same event lock.

## Tests
- `npm test` — checkRegistration unit tests.
- `E2E_BASE_URL=https://buea-builders-meetup.vercel.app npm run test:e2e`
  — Playwright: event + seats render, register fresh email → confirmed,
  same email again → already registered, /organiser → redirects to
  /login, login renders. Test rows are named "Datheon Test …" for the
  organiser to cancel. Organiser login itself is manual (password is
  the organiser's alone).

## Honest limits
- One registration = one seat; no payments, no email sending.
- Waitlist promotion is organiser-triggered on cancel, not automatic
  notification.
