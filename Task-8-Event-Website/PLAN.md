# Task 8 — Event website plan

**Concept:** a public event page with limited seats. Visitors register;
when the seats are gone they join a waiting list instead of being turned
away. The organiser logs in to a private page listing every registration.
Working event name (seeded, rename freely): *Buea Builders Meetup*, 30 seats.

## Steps
1. 🔄 **Architecture + scaffold + core logic + SQL** — Next.js App Router
   skeleton, `checkRegistration()` server validation with unit tests,
   `supabase/schema.sql` (tables, RLS, atomic `register_for_event()`),
   `.env.example`, placeholder pages that compile without keys.
   Clinton creates the free Supabase project in parallel.
2. ✅ **Design + wiring (sky blue + white, Clinton approved colours)** — public event page + registration form, Clinton approves
   the look (colours/brand his call, like burgundy LivePulse / navy SHASHA).
3. 🔄 **Live verification on Clinton PC/Vercel** (sandbox cannot reach supabase.co; mock-mode screenshots) — form → Server Action → `checkRegistration()` →
   `register_for_event()` RPC; confirmed/waitlist/already-registered
   states; organiser login (Supabase Auth) + server-protected `/organiser`;
   cancel + waitlist promotion.
4. ⏳ **Proof + publish + push** — Playwright full-journey E2E, concurrent
   last-seat proof, deploy live on Vercel (env vars set there), push to the
   Datheon repo, root README 8/8.

## Architecture

```
Visitor ──► Next.js public page (Server Component)
              │  reads events + event_availability()   [anon key, RLS]
              ▼
            Registration form ──► Server Action
                                    │  checkRegistration()  (server checks)
                                    ▼
                                  supabase.rpc('register_for_event')
                                    │  locks event row, counts, inserts
                                    ▼
            Supabase Postgres: events / registrations / organisers + RLS

Organiser ─► /login (Supabase Auth) ─► /organiser (server-checked session
              + organisers allowlist) ─► registrations list, cancel,
              promote_waitlist()
```

- **No service_role key anywhere.** The app only ever uses the anon key;
  RLS + SECURITY DEFINER functions decide what is allowed. A leaked anon
  key gains an attacker nothing the public page doesn't already show.
- **One registration = one seat.** Keeps the atomic rule simple and
  defendable; groups register individually.
- **Organiser = allowlisted email**, not just "any logged-in user":
  `is_organiser()` checks the auth email against the `organisers` table
  inside every RLS policy.

## The defendable core

Counting seats in JavaScript then inserting races: two people after the
last seat can both count "1 left" and both insert. Instead the decision
is one database function, `register_for_event()`:

1. `SELECT ... FOR UPDATE` locks the event row — registrations for that
   event serialise behind the lock.
2. Inside the lock it counts confirmed seats; that count cannot change
   underneath it.
3. It inserts `confirmed` if a seat is free, else `waitlist` (position =
   waitlist count under the same lock, so nobody slips ahead).

Result: simultaneous registrations for the last seat yield exactly one
confirmed, one waitlisted. Same lesson as Task 6's `UNIQUE(date, time)`,
one level up: when the rule is "at most N", the count and the insert must
happen inside one lock.

Supporting guarantees:
- Partial unique index `(event_id, lower(email)) WHERE status <> 'cancelled'`
  — one active place per email, re-registering after cancellation allowed.
- No INSERT policy on `registrations` — the RPC is the only way in, so the
  anon key cannot forge a confirmed row.
- `event_availability()` returns counts only — the public sees "3 seats
  left", never who took them.
- `promote_waitlist()` takes the same event lock, so a cancellation
  promotion can't race a fresh registration for the freed seat.
