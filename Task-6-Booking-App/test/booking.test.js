// Real HTTP tests against the real server + a temp SQLite file.
const { test, before, after } = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { createApp } = require('../server');

let server, base, dbFile;

// A future Monday–Saturday date (never Sunday, never past)
function futureOpenDate(daysAhead = 7) {
  const d = new Date(Date.now() + daysAhead * 864e5);
  while (d.getUTCDay() === 0) d.setDate(d.getDate() + 1);
  return d.toISOString().slice(0, 10);
}
function nextSunday() {
  const d = new Date(Date.now() + 864e5);
  while (d.getUTCDay() !== 0) d.setDate(d.getDate() + 1);
  return d.toISOString().slice(0, 10);
}
const DATE = futureOpenDate();
const valid = (over = {}) => ({
  name: 'Adaeze Obi', contact: 'adaeze@example.com',
  date: DATE, time: '10:00', service: 'Web consultation', ...over,
});
const post = (body) => fetch(base + '/api/bookings', {
  method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body),
});

before(async () => {
  dbFile = path.join(os.tmpdir(), `booking-test-${Date.now()}.db`);
  server = createApp(dbFile).listen(0);
  await new Promise((r) => server.once('listening', r));
  base = `http://127.0.0.1:${server.address().port}`;
});
after(() => { server.close(); try { fs.unlinkSync(dbFile); } catch {} });

test('health answers ok', async () => {
  const res = await fetch(base + '/api/health');
  assert.equal(res.status, 200);
  assert.deepEqual(await res.json(), { status: 'ok' });
});

test('valid booking succeeds 201 and availability reflects it', async () => {
  const res = await post(valid());
  assert.equal(res.status, 201);
  const { booking } = await res.json();
  assert.ok(booking.id >= 1);
  const avail = await (await fetch(`${base}/api/availability?date=${DATE}`)).json();
  assert.equal(avail.slots.find((s) => s.time === '10:00').available, false);
  assert.equal(avail.slots.find((s) => s.time === '11:00').available, true);
});

test('sequential duplicate is refused 409', async () => {
  const res = await post(valid({ name: 'Second Person' }));
  assert.equal(res.status, 409);
});

test('SIMULTANEOUS double booking: exactly one wins', async () => {
  const slot = valid({ time: '14:00' });
  const [a, b] = await Promise.all([
    post({ ...slot, name: 'Racer One' }),
    post({ ...slot, name: 'Racer Two' }),
  ]);
  assert.deepEqual([a.status, b.status].sort(), [201, 409]);
  const list = await (await fetch(`${base}/api/bookings?date=${DATE}`)).json();
  assert.equal(list.bookings.filter((x) => x.time === '14:00').length, 1);
});

test('server validation: bad name/contact/service/time refused 400', async () => {
  for (const body of [
    valid({ name: 'A', time: '09:00' }),
    valid({ contact: '', time: '09:00' }),
    valid({ service: 'Haircut', time: '09:00' }),
    valid({ time: '10:30' }),           // not an hourly slot
    valid({ time: '17:00' }),           // closing time, no slot starts
    valid({ time: '08:00' }),           // before opening
  ]) assert.equal((await post(body)).status, 400, JSON.stringify(body));
});

test('server validation: past date, fake date, Sunday, too far ahead refused', async () => {
  assert.equal((await post(valid({ date: '2020-01-06', time: '09:00' }))).status, 400);
  assert.equal((await post(valid({ date: '2027-02-30', time: '09:00' }))).status, 400);
  assert.equal((await post(valid({ date: nextSunday(), time: '09:00' }))).status, 400);
  const far = new Date(Date.now() + 90 * 864e5).toISOString().slice(0, 10);
  assert.equal((await post(valid({ date: far, time: '09:00' }))).status, 400);
});

test('Sunday availability reports closed', async () => {
  const avail = await (await fetch(`${base}/api/availability?date=${nextSunday()}`)).json();
  assert.equal(avail.closed, true);
  assert.deepEqual(avail.slots, []);
});

test('cancel needs matching name, then frees the slot for rebooking', async () => {
  const created = await (await post(valid({ name: 'Cancel Me', time: '15:00' }))).json();
  const id = created.booking.id;
  const wrong = await fetch(`${base}/api/bookings/${id}`, {
    method: 'DELETE', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name: 'Someone Else' }),
  });
  assert.equal(wrong.status, 403);
  const ok = await fetch(`${base}/api/bookings/${id}`, {
    method: 'DELETE', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name: 'cancel me' }),
  });
  assert.equal(ok.status, 200);
  assert.equal((await post(valid({ name: 'Rebooked', time: '15:00' }))).status, 201);
  const missing = await fetch(`${base}/api/bookings/99999`, {
    method: 'DELETE', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name: 'Nobody' }),
  });
  assert.equal(missing.status, 404);
});

test('info describes SHASHA, hours, slots, services', async () => {
  const res = await fetch(base + '/api/info');
  assert.equal(res.status, 200);
  const info = await res.json();
  assert.equal(info.business, 'SHASHA');
  assert.deepEqual(info.slots, ['09:00','10:00','11:00','12:00','13:00','14:00','15:00','16:00']);
  assert.equal(info.services.length, 3);
  assert.equal(info.maxAdvanceDays, 60);
});

test('malformed JSON and unknown API route get JSON errors', async () => {
  const bad = await fetch(base + '/api/bookings', {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{not json',
  });
  assert.equal(bad.status, 400);
  assert.match((await bad.json()).error, /valid JSON/);
  const unknown = await fetch(base + '/api/nope');
  assert.equal(unknown.status, 404);
  assert.match((await unknown.json()).error, /Unknown API route/);
});

test('same-day past slot refused; past date availability closed', async () => {
  const { validateBooking } = require('../server');
  // Fixed "now": a Monday at 15:30 — 10:00 today has passed, 16:00 has not.
  const monday = new Date(2027, 0, 4, 15, 30); // 4 Jan 2027 is a Monday
  const past = validateBooking(valid({ date: '2027-01-04', time: '10:00' }), monday);
  assert.ok(past.errors.some((e) => /already passed/.test(e)), past.errors.join(';'));
  const future = validateBooking(valid({ date: '2027-01-04', time: '16:00' }), monday);
  assert.deepEqual(future.errors, []);
  const avail = await (await fetch(base + '/api/availability?date=2020-01-06')).json();
  assert.equal(avail.closed, true);
  assert.equal(avail.past, true);
});
