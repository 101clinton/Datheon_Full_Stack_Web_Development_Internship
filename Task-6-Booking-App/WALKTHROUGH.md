# SHASHA Booking — Walkthrough (Datheon Task 6)

Plain-English guide to how this app works and how to defend it.

## The 30-second version

SHASHA takes consultation bookings, Monday–Saturday, hourly slots
09:00–16:00. The page asks the server which slots are free, you pick
one and book. The whole task exists to prove one thing: **two people
booking the same slot at the same moment cannot both succeed** — the
database itself refuses the second booking.

## Why `UNIQUE(date, time)` is the answer (the race)

The obvious code is:

1. Check: "Is Friday 10:00 free?" → yes.
2. Insert the booking.

That has a race condition. Two requests arriving together can both
pass step 1 before either reaches step 2 — both see "free", both
insert, Friday 10:00 is double-booked. No amount of careful checking
in application code fully closes that gap, because the check and the
insert are two separate moments.

The fix is to move the guarantee into the database schema:

```sql
UNIQUE(date, time)
```

Now the insert itself is the check. SQLite enforces the rule
atomically: the first INSERT wins, the second fails with a UNIQUE
constraint error, and the server turns that into a clean
`409 That slot is already booked`. Whoever clicks first wins; the
loser is told politely to pick another time. The page then refreshes
the slot grid so the taken slot shows as Booked.

This is proven, not promised: the test suite fires two bookings at
the same slot with `Promise.all` and asserts exactly one `201`, one
`409`, and exactly one row in the database.

## How a booking flows

1. Page loads → `GET /api/info` (services, slots, hours) and
   `GET /api/availability?date=…` (each slot free/booked/passed).
2. You pick a date → availability reloads. Sundays and past dates
   return `closed: true` with a reason; today's earlier slots are
   marked passed.
3. You pick a free slot, fill name/contact/service, submit →
   `POST /api/bookings`.
4. Server validates **everything** (below), then inserts. The
   browser's checks are only for instant feedback — a hand-crafted
   request that skips the page gets exactly the same validation.
5. Success → `201` + confirmation panel with booking ref.
   Slot taken in the meantime → `409`, toast, grid refreshes,
   focus moves to the first free slot.
6. Cancel → `DELETE /api/bookings/:id` with your name; the slot
   becomes free again immediately.

## Server-side validation (every value, every time)

- Name 2–60 characters; contact 5–80 (phone or email, required).
- Date must be a real calendar date (`2027-02-30` is refused),
  not in the past, at most 60 days ahead, not a Sunday.
- Time must be one of the hourly slots 09:00–16:00 (17:00 is closing
  time — no slot starts then), and today's already-passed slots are
  refused.
- Service must be one of the three SHASHA services.
- All problems are reported together in one `400` with `details`,
  so the user fixes everything in one pass.
- Malformed JSON gets a JSON `400`, unknown API routes a JSON `404`
  — the API never answers with an HTML error page.

## Cancel and its honest limits

Cancelling needs the booking id **and** the exact name on the booking
(case-insensitive). Wrong name → `403`, unknown id → `404`.

Honest limits, stated plainly:

- A name is not a password. Anyone who knows your name and booking
  ref could cancel your booking. That is acceptable for this brief
  (no accounts), but a production system would use a secret
  cancellation link/token sent to the contact, or real login.
- `GET /api/bookings` (the studio list) is unauthenticated and shows
  names/contacts. In production it would sit behind organiser login.
  It exists here so reviewers can inspect the database state.
- One studio, one slot per hour: the UNIQUE rule is on
  `(date, time)` only. Two different services cannot share an hour —
  correct for a single consultant. Multiple staff would make it
  `UNIQUE(staff_id, date, time)`.
- Times are studio-local wall-clock strings, not timezone-aware
  instants. Fine for one studio in Buea; a multi-timezone product
  would store UTC timestamps.

## Decisions worth defending

- **`node:sqlite` over better-sqlite3:** Node 24 ships SQLite built
  in, so there is no native module to compile on the reviewer's
  machine. Express is the only dependency. Same SQL, same UNIQUE
  guarantee.
- **SQLite over a hosted database:** one file, zero setup, the
  reviewer runs `npm install && npm start`. The schema and API would
  move to Postgres unchanged in shape.
- **409, not 400, for a taken slot:** the request was valid; it
  conflicts with current state. That is exactly what HTTP 409 means,
  and the page handles it differently from validation errors.
- **Availability computed from the bookings table** every request —
  there is no separate "slots" table to drift out of sync.

## Reviewer Q&A

**Q: How do you stop double booking?**
`UNIQUE(date, time)` in the schema. The insert is the check, enforced
atomically by SQLite. Simultaneous test proves one 201 + one 409.

**Q: Why not just check availability before inserting?**
Because check-then-insert races: two requests can both pass the
check. The unique constraint cannot race.

**Q: What if I bypass the page and POST directly?**
Same validation, same 400/409 responses. Try the curl examples in
the README — including firing two at once.

**Q: Can I book yesterday / Sunday / 17:00 / Feb 30?**
No — all refused server-side with specific messages. Today's passed
slots too.

**Q: How does cancel work, and is it secure?**
Id + matching name frees the slot. Honestly: a name is weak proof;
production would use a secret token or login. Stated, not hidden.

**Q: Where is the data?**
`bookings.db` SQLite file beside `server.js` (git-ignored). Delete
it and the studio starts empty; the schema recreates itself.

## 60-second demo

1. `npm install && npm start` → open http://localhost:3000
2. Pick tomorrow, click 10:00, book as yourself → confirmation + ref.
3. Grid now shows 10:00 **Booked**. Open a second window — same.
4. Pick a Sunday → "SHASHA closed" state.
5. Cancel from the confirmation → 10:00 is Free again.
6. Terminal: run the simultaneous curl proof from the README →
   one `201`, one `409`. Or just `npm test` (11 tests).
