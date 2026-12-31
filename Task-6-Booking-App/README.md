# SHASHA — Booking App (Datheon Task 6)

Booking website with its own API and SQLite database. Free times,
book, cancel — and **double booking is impossible**, even when two
people book the same slot at the same moment, because the database
schema carries `UNIQUE(date, time)`.

> Status: Complete — navy blue + white design (Clinton's direction),
> brand SHASHA, dark/light mode, race-safe 409 handling in the UI,
> accessibility pass, 11 tests.
> Plain-English explanation: [WALKTHROUGH.md](WALKTHROUGH.md)

## Run
```bash
npm install
npm start        # http://localhost:3000
npm test         # 11 tests, real HTTP + temp SQLite file
```
Node 24+ (uses built-in `node:sqlite`, only dependency is Express).
Data lives in `bookings.db` (git-ignored, created on first run).

## Business rules (all enforced on the server)
- Mon–Sat, hourly slots 09:00–16:00, closes 17:00, **closed Sunday**
- No past dates, today's passed slots refused, at most 60 days ahead,
  real calendar dates only (`2027-02-30` is rejected)
- Services: Web consultation · Portfolio review · Project planning
- Name 2–60 chars, contact required — browser checks are never trusted

## API
| Route | What it does |
|---|---|
| `GET /api/health` | `{ "status": "ok" }` |
| `GET /api/info` | Business, hours, slots, services, max advance days |
| `GET /api/availability?date=YYYY-MM-DD` | Each slot `{time, available, booked, past}`; Sundays/past dates return `closed: true` + reason |
| `POST /api/bookings` | `{name, contact, date, time, service}` → `201` booking · `400` validation `details[]` · **`409` slot already booked** |
| `GET /api/bookings?date=YYYY-MM-DD` | SHASHA list for a date (all bookings if no date) |
| `DELETE /api/bookings/:id` | Body `{name}` must match the booking → `200` cancelled · `403` name mismatch · `404` not found |

Malformed JSON → JSON `400`. Unknown `/api/*` route → JSON `404`.

### Try it (curl)
Pick a Monday–Saturday date within the next 60 days. In bash:
```bash
DATE=$(date -d '+7 days' +%F)   # adjust if that lands on a Sunday
curl localhost:3000/api/health
curl localhost:3000/api/info
curl "localhost:3000/api/availability?date=$DATE"

# Book 10:00
curl -i -X POST localhost:3000/api/bookings -H 'Content-Type: application/json' \
  -d "{\"name\":\"Adaeze Obi\",\"contact\":\"adaeze@example.com\",\"date\":\"$DATE\",\"time\":\"10:00\",\"service\":\"Web consultation\"}"
# → 201 Created

# Same slot again → refused
curl -i -X POST localhost:3000/api/bookings -H 'Content-Type: application/json' \
  -d "{\"name\":\"Second Person\",\"contact\":\"second@example.com\",\"date\":\"$DATE\",\"time\":\"10:00\",\"service\":\"Portfolio review\"}"
# → 409 That slot is already booked

# Invalid values → one 400 listing every problem
curl -i -X POST localhost:3000/api/bookings -H 'Content-Type: application/json' \
  -d '{"name":"A","contact":"","date":"2027-02-30","time":"17:00","service":"Haircut"}'

# List the day, then cancel (use the id from the 201 response)
curl "localhost:3000/api/bookings?date=$DATE"
curl -i -X DELETE localhost:3000/api/bookings/1 \
  -H 'Content-Type: application/json' -d '{"name":"Adaeze Obi"}'
# → 200, and 10:00 is free again in availability
```

### Simultaneous double-booking proof (the heart of the task)
Fire two bookings for the **same fresh slot at the same moment** —
exactly one must win:
```bash
DATE=$(date -d '+8 days' +%F)   # a fresh Mon–Sat date
for NAME in "Racer One" "Racer Two"; do
  curl -s -o /dev/null -w "$NAME -> %{http_code}\n" -X POST localhost:3000/api/bookings \
    -H 'Content-Type: application/json' \
    -d "{\"name\":\"$NAME\",\"contact\":\"racer@example.com\",\"date\":\"$DATE\",\"time\":\"14:00\",\"service\":\"Project planning\"}" &
done
wait
# One line says 201, the other 409 — never two 201s.
curl "localhost:3000/api/bookings?date=$DATE"   # exactly one 14:00 row
```
The same proof runs automatically in `npm test`
(`Promise.all` → `[201, 409]`, one database row).

## Schema
```sql
CREATE TABLE bookings (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL, contact TEXT NOT NULL,
  date TEXT NOT NULL, time TEXT NOT NULL, service TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  UNIQUE(date, time)   -- the anti-double-booking guarantee
);
```

## Proof
`npm test` — 11/11: health, info, booking + availability, sequential
duplicate 409, **simultaneous double booking → exactly one 201 and
one 409, one row in the database**, validation
(name/contact/service/slot hours), past/fake/Sunday/too-far dates,
same-day passed slot, Sunday/past availability closed, malformed
JSON + unknown route JSON errors, cancel-with-name frees the slot
for rebooking.

## Hosting note
Needs a long-running Node host with a persistent disk for SQLite
(Render/Railway/Fly free tiers). Vercel serverless has an ephemeral
filesystem, so bookings would vanish — not used, honestly.

Built by Clinton Likuka · Datheon Full Stack Internship Task 6.
