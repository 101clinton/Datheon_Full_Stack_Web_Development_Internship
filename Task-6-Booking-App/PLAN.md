# Task 6 — Booking App plan

**Concept:** SHASHA — consultation bookings (Web consultation /
Portfolio review / Project planning). Mon–Sat, hourly slots 09:00–16:00
(closes 17:00), closed Sunday, book up to 60 days ahead.

## Steps
1. ✅ **Engine + API/database core** — Express + SQLite (`node:sqlite`,
   Node 24 built-in, no native dependency), `UNIQUE(date, time)`,
   server-side validation, availability/book/cancel routes, tests incl.
   simultaneous double-booking proof. Minimal proof page.
2. ✅ **Design** — navy blue + white (Clinton's direction), brand renamed SHASHA at his request, — professional booking page (date picker, slot grid,
   form, confirmation, cancel), dark/light, Clinton approves look.
3. ✅ **Polish + walkthrough** — 409 race UX, accessibility, past-slot
   validation, JSON error handling, WALKTHROUGH.md, full curl docs
   incl. simultaneous proof, 11 tests.
4. ✅ **Push** — Datheon repo, root README 7/8. Hosting note: needs a
   long-running Node host with a persistent disk for SQLite
   (Render/Railway/Fly); Vercel serverless filesystem is ephemeral.

## The defendable core
Application code checking "is this slot free?" then inserting has a
race: two requests can both pass the check. `UNIQUE(date, time)`
moves the guarantee into the database — the second INSERT fails,
whoever clicks first wins, the loser gets a clean 409.
