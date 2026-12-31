# Task 8 — Event Website

A public event page with **limited seats**, a **waiting list** when it
fills, and a private **organiser page** behind login. Built with
**Next.js + Supabase (PostgreSQL + Auth) + Playwright**.

> Status: Complete — deployed live at https://buea-builders-meetup.vercel.app
> (sky blue + white), reading the real Supabase database: `/api/health`
> returns `ok:true`, homepage showed 30 of 30 seats left, a test
> registration was confirmed (29 of 30 left) and the duplicate email was
> refused as already registered. `/organiser` redirects unauthenticated
> visitors to `/login`. Playwright full-journey test in tests/e2e; see
> WALKTHROUGH.md. Event: Saturday 30 January 2027, 10:00 WAT,
> Molyko, Buea, Cameroon, 30 seats.

## Why the seat limit is safe

The seat decision is not made in JavaScript. `register_for_event()` in
[`supabase/schema.sql`](supabase/schema.sql) locks the event row
(`SELECT ... FOR UPDATE`), counts confirmed registrations inside that
lock, then inserts `confirmed` or `waitlist`. Two people registering for
the last seat at the same moment get exactly one confirmed place and one
waiting-list place — the database serialises them.

## Setup (Clinton — one-time, ~10 minutes)

### 1. Create the Supabase project
1. Go to [supabase.com](https://supabase.com) → **Start your project** →
   sign in with GitHub.
2. **New project**: name it e.g. `datheon-event`, choose the region
   closest to Cameroon (EU West), and set a database password —
   **save it in your password manager; never paste it in chat or code.**
3. Wait for the project to finish provisioning.

### 2. Create the tables
1. In the project: **SQL Editor → New query**.
2. Paste the whole of [`supabase/schema.sql`](supabase/schema.sql) → **Run**.
   It creates `events`, `registrations`, `organisers`, the RLS policies,
   the `register_for_event()` / `event_availability()` /
   `promote_waitlist()` functions, and seeds one published event.
3. Make yourself the organiser — run this with the email you will log in
   with (edit it first):
   ```sql
   insert into public.organisers (email) values ('you@example.com')
   on conflict (email) do nothing;
   ```
4. Create your login: **Authentication → Users → Add user** → same email +
   a password (tick "Auto Confirm User" if shown).

### 3. Connect the app
1. **Project Settings → API**: copy the **Project URL** and the
   **anon / public** key.
2. In this folder: copy `.env.example` to `.env.local` and fill both in.
3. ⚠️ **Never copy the `service_role` key anywhere** — not into this repo,
   not into chat. This app does not need it: the anon key + Row Level
   Security is the whole security model. (The anon key is safe in the
   browser by design; it still lives in `.env.local`, which is git-ignored.)

### 4. Run it
```bash
npm install
npm test        # checkRegistration unit tests
npm run dev     # http://localhost:3000 — shows the seeded event + seats left
```

## Project structure

```
app/                  Next.js App Router pages (public, /login, /organiser)
lib/checkRegistration.js   server-side validation (pure, unit-tested)
lib/supabase/         server / browser / middleware Supabase clients
supabase/schema.sql   tables, RLS policies, atomic registration functions
test/                 node:test unit tests
tests/e2e/            Playwright full-journey test
```

## Security model in one paragraph

Visitors use the anon key. RLS lets them read published events and seat
*counts* (`event_availability()`), but registrations are organiser-only
and there is no insert policy at all — the only way to register is the
`register_for_event()` function, which enforces capacity under a row
lock. Organisers sign in with Supabase Auth, and `is_organiser()` checks
their email against the `organisers` allowlist inside every policy, so
merely having an account grants nothing.
