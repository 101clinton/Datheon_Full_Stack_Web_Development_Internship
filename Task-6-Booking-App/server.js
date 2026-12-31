// ============================================================
// SHASHA — consultation bookings (Datheon Task 6, Step 1)
// Engine: Express API + SQLite database (Node's built-in
// node:sqlite — no native dependency to compile).
//
// THE core idea of this task:
//   UNIQUE(date, time) in the database schema.
// Two people can click "Book 10:00" in the same millisecond.
// Application code alone cannot stop both winning (race condition).
// The database rule can: the second INSERT is refused, always.
// ============================================================
const express = require('express');
const path = require('path');
const { DatabaseSync } = require('node:sqlite');

// ---- Business rules (server is the authority, never the browser) ----
const OPENING = { firstSlot: '09:00', lastSlot: '16:00' }; // closes 17:00
const SLOT_TIMES = ['09:00', '10:00', '11:00', '12:00', '13:00', '14:00', '15:00', '16:00'];
const SERVICES = ['Web consultation', 'Portfolio review', 'Project planning'];
const MAX_ADVANCE_DAYS = 60;

function createDb(dbPath) {
  const db = new DatabaseSync(dbPath);
  db.exec(`
    CREATE TABLE IF NOT EXISTS bookings (
      id         INTEGER PRIMARY KEY AUTOINCREMENT,
      name       TEXT NOT NULL,
      contact    TEXT NOT NULL,
      date       TEXT NOT NULL,            -- YYYY-MM-DD
      time       TEXT NOT NULL,            -- HH:MM, one of SLOT_TIMES
      service    TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      UNIQUE(date, time)                   -- <-- double booking impossible
    );
  `);
  return db;
}

// ---- Validation helpers (every value checked on the server) ----
function todayStr(now = new Date()) {
  // Local calendar date (the studio's day), not UTC.
  const pad = (n) => String(n).padStart(2, '0');
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}
function nowTimeStr(now = new Date()) {
  const pad = (n) => String(n).padStart(2, '0');
  return `${pad(now.getHours())}:${pad(now.getMinutes())}`;
}
function parseDate(date) {
  if (typeof date !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(date)) return null;
  const d = new Date(date + 'T12:00:00Z'); // noon UTC avoids TZ day-shift
  if (isNaN(d) || d.toISOString().slice(0, 10) !== date) return null; // e.g. Feb 30
  return d;
}
function validateBooking(body, now = new Date()) {
  const errors = [];
  const name = typeof body?.name === 'string' ? body.name.trim() : '';
  const contact = typeof body?.contact === 'string' ? body.contact.trim() : '';
  const { date, time, service } = body || {};

  if (name.length < 2 || name.length > 60) errors.push('Name must be 2–60 characters.');
  if (contact.length < 5 || contact.length > 80) errors.push('Contact (phone or email) is required.');
  const d = parseDate(date);
  if (!d) errors.push('Date must be a real date in YYYY-MM-DD format.');
  else {
    if (date < todayStr(now)) errors.push('Date cannot be in the past.');
    if (date === todayStr(now) && SLOT_TIMES.includes(time) && time <= nowTimeStr(now)) {
      errors.push('That time today has already passed — please choose a later slot.');
    }
    const maxDate = new Date(now); maxDate.setDate(maxDate.getDate() + MAX_ADVANCE_DAYS);
    const max = todayStr(maxDate);
    if (date > max) errors.push(`Bookings open at most ${MAX_ADVANCE_DAYS} days ahead.`);
    if (d.getUTCDay() === 0) errors.push('SHASHA is closed on Sundays.');
  }
  if (!SLOT_TIMES.includes(time)) {
    errors.push(`Time must be an hourly slot ${OPENING.firstSlot}–${OPENING.lastSlot} (closed 17:00).`);
  }
  if (!SERVICES.includes(service)) errors.push('Service must be one of: ' + SERVICES.join(', ') + '.');
  return { errors, value: { name, contact, date, time, service } };
}

function createApp(dbPath = path.join(__dirname, 'bookings.db')) {
  const db = createDb(dbPath);
  const app = express();
  app.use(express.json());
  // Malformed JSON must get a JSON 400, not Express's HTML error page.
  app.use((err, req, res, next) => {
    if (err.type === 'entity.parse.failed' || err instanceof SyntaxError) {
      return res.status(400).json({ error: 'Request body must be valid JSON.' });
    }
    return next(err);
  });
  app.use(express.static(path.join(__dirname, 'public')));

  // 1) Health — the brief's first route that answers "ok"
  app.get('/api/health', (req, res) => res.json({ status: 'ok' }));

  // Business info for the page (slots, services, hours)
  app.get('/api/info', (req, res) => res.json({
    business: 'SHASHA', openingHours: 'Mon–Sat 09:00–17:00, closed Sunday',
    slots: SLOT_TIMES, services: SERVICES, maxAdvanceDays: MAX_ADVANCE_DAYS,
  }));

  // 2) Free times for a date
  app.get('/api/availability', (req, res) => {
    const { date } = req.query;
    const d = parseDate(date);
    if (!d) return res.status(400).json({ error: 'Provide ?date=YYYY-MM-DD (a real date).' });
    if (d.getUTCDay() === 0) {
      return res.json({ date, closed: true, reason: 'Closed on Sundays', slots: [] });
    }
    if (date < todayStr()) {
      return res.json({ date, closed: true, past: true, reason: 'This date has passed', slots: [] });
    }
    const booked = new Set(
      db.prepare('SELECT time FROM bookings WHERE date = ?').all(date).map((r) => r.time)
    );
    res.json({
      date, closed: false,
      slots: SLOT_TIMES.map((time) => ({
        time,
        // Today's earlier slots are gone even if nobody booked them.
        available: !booked.has(time) && !(date === todayStr() && time <= nowTimeStr()),
        booked: booked.has(time),
        past: date === todayStr() && time <= nowTimeStr(),
      })),
    });
  });

  // 3) Book — validate everything, then let UNIQUE(date,time) decide races
  app.post('/api/bookings', (req, res) => {
    const { errors, value } = validateBooking(req.body);
    if (errors.length) return res.status(400).json({ error: 'Validation failed', details: errors });
    try {
      const info = db.prepare(
        'INSERT INTO bookings (name, contact, date, time, service) VALUES (?, ?, ?, ?, ?)'
      ).run(value.name, value.contact, value.date, value.time, value.service);
      res.status(201).json({ booking: { id: Number(info.lastInsertRowid), ...value } });
    } catch (err) {
      if (String(err.message).includes('UNIQUE constraint failed')) {
        return res.status(409).json({
          error: `That slot is already booked: ${value.date} at ${value.time}. Please choose another time.`,
        });
      }
      throw err;
    }
  });

  // 4) List bookings for a date (SHASHA view)
  app.get('/api/bookings', (req, res) => {
    const { date } = req.query;
    if (date !== undefined && !parseDate(date)) {
      return res.status(400).json({ error: 'Provide ?date=YYYY-MM-DD (a real date).' });
    }
    const rows = date
      ? db.prepare('SELECT * FROM bookings WHERE date = ? ORDER BY time').all(date)
      : db.prepare('SELECT * FROM bookings ORDER BY date, time').all();
    res.json({ bookings: rows });
  });

  // 5) Cancel — id + matching name, so strangers can't cancel others
  app.delete('/api/bookings/:id', (req, res) => {
    const id = Number(req.params.id);
    const name = typeof req.body?.name === 'string' ? req.body.name.trim() : '';
    if (!Number.isInteger(id) || id < 1) return res.status(400).json({ error: 'Invalid booking id.' });
    const row = db.prepare('SELECT * FROM bookings WHERE id = ?').get(id);
    if (!row) return res.status(404).json({ error: 'Booking not found.' });
    if (row.name.toLowerCase() !== name.toLowerCase()) {
      return res.status(403).json({ error: 'Name does not match this booking, so it was not cancelled.' });
    }
    db.prepare('DELETE FROM bookings WHERE id = ?').run(id);
    res.json({ cancelled: row });
  });

  app.use('/api', (req, res) => res.status(404).json({ error: 'Unknown API route.' }));
  // Last-resort JSON 500 (never leak a stack trace to the client).
  app.use((err, req, res, next) => { // eslint-disable-line no-unused-vars
    console.error(err);
    res.status(500).json({ error: 'Something went wrong on the server. Please try again.' });
  });
  app.locals.db = db;
  return app;
}

if (require.main === module) {
  const port = process.env.PORT || 3000;
  createApp().listen(port, () => console.log(`SHASHA bookings: http://localhost:${port}`));
}

module.exports = { createApp, validateBooking, SLOT_TIMES, SERVICES };
