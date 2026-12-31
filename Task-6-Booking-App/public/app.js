// SHASHA booking page (Datheon Task 6, Step 2)
// The page mirrors server validation for instant feedback, but the
// server is always the authority — its errors are shown as-is.
const $ = (s) => document.querySelector(s);
const state = { date: null, time: null, services: [], booking: null, closed: false, submitting: false, loadSeq: 0 };

// ---- Theme toggle (saved choice beats system) ----
const toggle = $('#theme-toggle');
function paintToggle() {
  const dark = document.documentElement.dataset.theme === 'dark';
  toggle.setAttribute('aria-pressed', String(dark));
  toggle.setAttribute('aria-label', dark ? 'Switch to light mode' : 'Switch to dark mode');
}
toggle.addEventListener('click', () => {
  const next = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
  document.documentElement.dataset.theme = next;
  try { localStorage.setItem('shasha-theme', next); } catch (e) {}
  paintToggle();
});
paintToggle();

// ---- Helpers ----
const fmtDate = (iso) => new Date(iso + 'T12:00:00').toLocaleDateString('en-GB',
  { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
const isoOf = (d) => {
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
};
let toastTimer;
function toast(msg) {
  const el = $('#toast'); el.textContent = msg; el.hidden = false;
  clearTimeout(toastTimer); toastTimer = setTimeout(() => { el.hidden = true; }, 4200);
}
function showErrors(list, focus = false) {
  const box = $('#form-errors');
  // Mark the fields the messages talk about, for screen readers + styling.
  const mark = (sel, bad) => { const el = $(sel); if (el) el.setAttribute('aria-invalid', String(bad)); };
  mark('#name-input', list.some((e) => /name/i.test(e)));
  mark('#contact-input', list.some((e) => /contact/i.test(e)));
  mark('#service-select', list.some((e) => /service/i.test(e)));
  if (!list.length) { box.hidden = true; box.textContent = ''; return; }
  box.hidden = false;
  box.textContent = '';
  list.forEach((e) => { const p = document.createElement('div'); p.textContent = '• ' + e; box.appendChild(p); });
  if (focus) box.focus();
}

// ---- Availability + slot grid ----
async function loadAvailability() {
  const date = state.date;
  if (!date) return;
  const seq = ++state.loadSeq; // stale-response guard for fast date changes
  const grid = $('#slot-grid'), closed = $('#closed-state');
  grid.textContent = ''; state.time = null; updateSelection();
  grid.setAttribute('aria-busy', 'true');
  $('#load-error').hidden = true;
  $('#date-summary').textContent = 'Loading times…';
  let data;
  try {
    const res = await fetch('/api/availability?date=' + encodeURIComponent(date));
    data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Could not load times.');
  } catch (err) {
    if (seq !== state.loadSeq) return;
    grid.setAttribute('aria-busy', 'false');
    grid.hidden = true; closed.hidden = true;
    $('#load-error').hidden = false;
    $('#date-summary').textContent = 'Times could not be loaded.';
    return;
  }
  if (seq !== state.loadSeq) return; // a newer date was picked meanwhile
  grid.setAttribute('aria-busy', 'false');
  state.closed = data.closed;
  if (data.closed) {
    closed.hidden = false; grid.hidden = true;
    $('#closed-reason').textContent = data.past
      ? 'This date has passed — please choose today or a future date.'
      : (data.reason || 'Closed') + ' — please choose Monday to Saturday.';
    $('#date-summary').innerHTML = '';
    const strong = document.createElement('strong'); strong.textContent = fmtDate(date);
    $('#date-summary').append(strong, document.createTextNode(data.past ? ' · date passed' : ' · SHASHA closed'));
    updateSelection(); return;
  }
  closed.hidden = true; grid.hidden = false;
  const free = data.slots.filter((s) => s.available).length;
  $('#date-summary').innerHTML = '';
  const strong = document.createElement('strong'); strong.textContent = fmtDate(date);
  $('#date-summary').append(strong, document.createTextNode(
    free ? ` · ${free} of ${data.slots.length} slots free` : ' · fully booked — try another day'));
  data.slots.forEach((slot) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'slot' + (slot.available ? '' : ' booked');
    btn.disabled = !slot.available;
    btn.setAttribute('aria-pressed', 'false');
    btn.setAttribute('aria-label', slot.time + (slot.available ? ' free' : slot.past ? ' already passed' : ' booked'));
    const t = document.createElement('span'); t.className = 'slot-time'; t.textContent = slot.time;
    const s = document.createElement('span'); s.className = 'slot-state';
    s.textContent = slot.available ? 'Free' : slot.past ? 'Passed' : 'Booked';
    s.dataset.label = s.textContent;
    btn.append(t, s);
    btn.addEventListener('click', () => {
      state.time = slot.time;
      grid.querySelectorAll('.slot').forEach((b) => {
        b.classList.toggle('selected', b === btn);
        b.setAttribute('aria-pressed', String(b === btn));
        b.querySelector('.slot-state').textContent =
          b === btn ? 'Selected' : (b.disabled ? b.querySelector('.slot-state').dataset.label : 'Free');
      });
      showErrors([]); updateSelection();
    });
    grid.appendChild(btn);
  });
  updateSelection();
}

function updateSelection() {
  const btn = $('#book-button'), summary = $('#selection-summary');
  if (state.closed) {
    summary.textContent = 'SHASHA is closed on this date — pick Monday to Saturday.';
    btn.disabled = true; return;
  }
  if (!state.time) {
    summary.textContent = 'Select a free slot to continue.';
    btn.disabled = true; return;
  }
  summary.innerHTML = '';
  const strong = document.createElement('strong');
  strong.textContent = `${fmtDate(state.date)} at ${state.time}`;
  summary.append(document.createTextNode('Your slot: '), strong,
    document.createTextNode(' (1 hour). Add your details and book.'));
  btn.disabled = false;
}

// ---- Booking ----
function clientValidate(body) {
  const errors = [];
  if (body.name.length < 2 || body.name.length > 60) errors.push('Name must be 2–60 characters.');
  if (body.contact.length < 5 || body.contact.length > 80) errors.push('Contact (phone or email) is required.');
  if (!state.time) errors.push('Please choose a free time slot.');
  if (!state.services.includes(body.service)) errors.push('Please choose a service.');
  return errors;
}

$('#booking-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  const body = {
    name: $('#name-input').value.trim(),
    contact: $('#contact-input').value.trim(),
    service: $('#service-select').value,
    date: state.date, time: state.time,
  };
  if (state.submitting) return; // double-click / Enter spam guard
  const errors = clientValidate(body);
  if (errors.length) { showErrors(errors, true); return; }
  state.submitting = true;
  const btn = $('#book-button');
  btn.disabled = true; btn.textContent = 'Booking…';
  try {
    const res = await fetch('/api/bookings', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
    const data = await res.json();
    if (!res.ok) {
      // Server is the authority: 400 details, 409 slot just taken.
      showErrors(data.details || [data.error || 'Booking failed.'], true);
      if (res.status === 409) {
        // The race loser path: someone booked it first. Refresh the grid
        // (slot now shows Booked) and put focus on the first free slot.
        toast('That slot was just taken — pick another time.');
        await loadAvailability();
        const firstFree = document.querySelector('.slot:not(:disabled)');
        if (firstFree) firstFree.focus();
      }
      return;
    }
    state.booking = data.booking;
    showConfirmation(data.booking);
    toast(`Booked: ${fmtDate(data.booking.date)} at ${data.booking.time}.`);
    await loadAvailability();
  } catch (err) {
    showErrors(['Network error — is the server running? Please try again.'], true);
  } finally {
    state.submitting = false;
    btn.textContent = 'Book this slot'; updateSelection();
  }
});

function showConfirmation(b) {
  $('#booking-form').hidden = true;
  const rows = [
    ['Service', b.service], ['Date', fmtDate(b.date)], ['Time', b.time + ' (1 hour)'],
    ['Name', b.name], ['Contact', b.contact], ['Booking ref', '#' + b.id],
  ];
  const dl = $('#confirm-details'); dl.textContent = '';
  rows.forEach(([k, v]) => {
    const div = document.createElement('div');
    const dt = document.createElement('dt'); dt.textContent = k;
    const dd = document.createElement('dd'); dd.textContent = v;
    div.append(dt, dd); dl.appendChild(div);
  });
  $('#confirmation').hidden = false;
  $('#confirm-heading').focus();
}

$('#cancel-button').addEventListener('click', async () => {
  if (!state.booking) return;
  const btn = $('#cancel-button'); btn.disabled = true; btn.textContent = 'Cancelling…';
  try {
    const res = await fetch('/api/bookings/' + state.booking.id, {
      method: 'DELETE', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: state.booking.name }),
    });
    const data = await res.json();
    if (!res.ok) { toast(data.error || 'Could not cancel.'); return; }
    toast('Booking cancelled — the slot is free again.');
    state.booking = null;
    $('#confirmation').hidden = true;
    $('#booking-form').hidden = false;
    await loadAvailability();
  } catch (err) { toast('Network error — please try again.'); }
  finally { btn.disabled = false; btn.textContent = 'Cancel this booking'; }
});

$('#again-button').addEventListener('click', () => {
  $('#confirmation').hidden = true;
  $('#booking-form').hidden = false;
  document.querySelector('.form-card').scrollIntoView({ behavior: 'smooth', block: 'start' });
});

$('#retry-button').addEventListener('click', loadAvailability);

// ---- Init ----
async function init() {
  const input = $('#date-input');
  const today = new Date();
  // Default: today, or Monday if today is Sunday.
  const start = new Date(today);
  if (start.getDay() === 0) start.setDate(start.getDate() + 1);
  input.min = isoOf(today);
  input.max = isoOf(new Date(Date.now() + 60 * 864e5));
  input.value = isoOf(start);
  state.date = input.value;
  input.addEventListener('change', () => { state.date = input.value; loadAvailability(); });
  try {
    const info = await (await fetch('/api/info')).json();
    state.services = info.services;
    const sel = $('#service-select');
    info.services.forEach((s) => {
      const o = document.createElement('option'); o.value = s; o.textContent = s; sel.appendChild(o);
    });
  } catch (e) {
    showErrors(['Could not load services — check the server is running, then refresh the page.']);
  }
  loadAvailability();
}
init();
