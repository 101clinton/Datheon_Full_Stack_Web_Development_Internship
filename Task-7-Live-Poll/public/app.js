'use strict';

/**
 * LivePulse page logic (Step 2 design, wired to the Step 1 engine).
 *
 * Flow:
 *   1. GET /api/poll  -> first paint + "has this browser voted?"
 *   2. EventSource('/events') -> every later result is PUSHED here;
 *      the page never reloads and never polls.
 *   3. Clicking an option POSTs /api/vote; the server validates,
 *      counts, and broadcasts — this screen updates from the same
 *      broadcast as everyone else, so all screens agree.
 *
 * The option elements are built ONCE and then updated in place.
 * Rebuilding the DOM on every broadcast would restart the bar
 * animation from zero; updating widths lets CSS transition them.
 */

// Friendly one-liners + icons per option id (server owns the labels
// and numbers; presentation lives here).
const OPTION_META = {
  build: {
    desc: 'Learn by shipping real things',
    icon: '<path d="M4.5 16.5c-1.5 1.3-2 5-2 5s3.7-.5 5-2c.7-.8.7-2.1-.1-2.9a2.18 2.18 0 0 0-2.9-.1z"/><path d="M12 15l-3-3a22 22 0 0 1 2-3.9A12.8 12.8 0 0 1 22 2c0 2.7-.9 7.5-6 11a22.4 22.4 0 0 1-4 2z"/><path d="M9 12H4s.6-3 2-4c1.6-1.1 5 0 5 0"/><path d="M12 15v5s3-.6 4-2c1.1-1.6 0-5 0-5"/>',
  },
  tutorials: {
    desc: 'Follow guided lessons step by step',
    icon: '<rect x="2.5" y="5" width="19" height="14" rx="3"/><path d="M10 9.5l5 2.5-5 2.5z"/>',
  },
  docs: {
    desc: 'Go straight to the source',
    icon: '<path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20V2H6.5A2.5 2.5 0 0 0 4 4.5z"/><path d="M4 19.5A2.5 2.5 0 0 0 6.5 22H20v-5"/>',
  },
  pair: {
    desc: 'Learn alongside another developer',
    icon: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.9"/><path d="M16 3.1a4 4 0 0 1 0 7.8"/>',
  },
};

const els = {
  question: document.getElementById('question'),
  lede: document.getElementById('lede'),
  options: document.getElementById('options'),
  totalVotes: document.getElementById('total-votes'),
  totalLabel: document.getElementById('total-label'),
  watching: document.getElementById('watching'),
  watchingLabel: document.getElementById('watching-label'),
  updatedAt: document.getElementById('updated-at'),
  votedNote: document.getElementById('voted-note'),
  statusPill: document.getElementById('status-pill'),
  statusText: document.getElementById('status-text'),
  toast: document.getElementById('toast'),
  themeToggle: document.getElementById('theme-toggle'),
};

let hasVoted = false;
let yourOptionId = null;
let voting = false;
const optionEls = new Map(); // option id -> { root, fill, pct, count, yoursTag, leadingTag }
let toastTimer = null;

/* ---------- Theme ---------- */
function syncThemeToggle() {
  const dark = document.documentElement.dataset.theme === 'dark';
  els.themeToggle.setAttribute('aria-pressed', String(dark));
  els.themeToggle.setAttribute('aria-label', dark ? 'Switch to light mode' : 'Switch to dark mode');
}
els.themeToggle.addEventListener('click', () => {
  const next = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
  document.documentElement.dataset.theme = next;
  try { localStorage.setItem('livepulse-theme', next); } catch (e) { /* private mode */ }
  syncThemeToggle();
});
syncThemeToggle();

/* ---------- Toast ---------- */
function showToast(message, isError) {
  els.toast.textContent = message;
  els.toast.classList.toggle('is-error', Boolean(isError));
  els.toast.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { els.toast.hidden = true; }, 4200);
}

/* ---------- Connection status ---------- */
function setStatus(state, text) {
  els.statusPill.className = 'status-pill is-' + state;
  els.statusText.textContent = text;
}

/* ---------- Rendering ---------- */
function svgIcon(paths) {
  return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" ' +
    'stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + paths + '</svg>';
}

function buildOption(option) {
  const meta = OPTION_META[option.id] || { desc: '', icon: '<circle cx="12" cy="12" r="9"/>' };
  const root = document.createElement('button');
  root.type = 'button';
  root.className = 'option';
  root.dataset.optionId = option.id;
  root.setAttribute('aria-label', 'Vote for ' + option.label);
  root.innerHTML =
    '<span class="option-top">' +
      '<span class="option-icon">' + svgIcon(meta.icon) + '</span>' +
      '<span class="option-text">' +
        '<span class="option-label"><span class="option-name"></span>' +
          '<span class="tag tag-yours" hidden>' +
            svgIcon('<path d="M20 6L9 17l-5-5"/>') + 'Your vote</span>' +
          '<span class="tag tag-leading" hidden>Leading</span>' +
        '</span>' +
        '<span class="option-desc"></span>' +
      '</span>' +
      '<span class="option-arrow">' + svgIcon('<path d="M5 12h14M13 6l6 6-6 6"/>') + '</span>' +
    '</span>' +
    '<span class="option-result">' +
      '<span class="bar-track"><span class="bar-fill" style="display:block"></span></span>' +
      '<span class="result-line"><span class="result-pct">0%</span>' +
      '<span class="result-count">0 votes</span></span>' +
    '</span>';
  root.querySelector('.option-name').textContent = option.label;
  root.querySelector('.option-desc').textContent = meta.desc;
  root.addEventListener('click', () => vote(option.id));
  els.options.appendChild(root);
  optionEls.set(option.id, {
    root,
    fill: root.querySelector('.bar-fill'),
    pct: root.querySelector('.result-pct'),
    count: root.querySelector('.result-count'),
    yoursTag: root.querySelector('.tag-yours'),
    leadingTag: root.querySelector('.tag-leading'),
  });
}

function formatPct(p) {
  return (Number.isInteger(p) ? String(p) : p.toFixed(1)) + '%';
}

// updateWatching=false for the first /api/poll paint: that request can
// resolve AFTER the stream's first event and would overwrite the true
// presence count with a stale 0. Only stream/vote snapshots update it.
function render(poll, updateWatching = true) {
  els.question.textContent = poll.question;
  els.totalVotes.textContent = poll.totalVotes.toLocaleString();
  els.totalLabel.textContent = poll.totalVotes === 1 ? 'vote so far' : 'votes so far';
  if (updateWatching && typeof poll.watching === 'number') {
    els.watching.textContent = poll.watching.toLocaleString();
    els.watchingLabel.textContent = poll.watching === 1 ? 'screen watching' : 'screens watching';
  }
  els.updatedAt.textContent = new Date().toLocaleTimeString([], {
    hour: 'numeric', minute: '2-digit', second: '2-digit',
  });

  document.body.classList.toggle('has-voted', hasVoted);
  els.votedNote.hidden = !hasVoted;
  els.lede.textContent = hasVoted
    ? 'Results are live — every new vote moves these bars on every screen, instantly.'
    : 'One vote per browser. Results appear the moment you vote — and update on every screen, live.';

  // Leading = strictly highest vote count (no tag on a tie / zero).
  const maxVotes = Math.max(...poll.options.map((o) => o.votes));
  const leaders = poll.options.filter((o) => o.votes === maxVotes && maxVotes > 0);

  for (const option of poll.options) {
    if (!optionEls.has(option.id)) buildOption(option);
    const ui = optionEls.get(option.id);
    const isYours = hasVoted && option.id === yourOptionId;
    const isLeading = hasVoted && leaders.length === 1 && leaders[0].id === option.id;
    ui.root.classList.toggle('is-yours', isYours);
    ui.root.classList.toggle('is-leading', isLeading);
    ui.root.disabled = hasVoted || voting;
    ui.root.setAttribute('aria-label',
      (hasVoted ? option.label + ': ' + formatPct(option.percentage) + ', ' + option.votes + ' votes'
                : 'Vote for ' + option.label) + (isYours ? ' (your vote)' : ''));
    ui.yoursTag.hidden = !isYours;
    ui.leadingTag.hidden = !isLeading;
    // Width update only — CSS transition animates the bar.
    ui.fill.style.width = option.percentage + '%';
    ui.pct.textContent = formatPct(option.percentage);
    ui.count.textContent = option.votes.toLocaleString() + (option.votes === 1 ? ' vote' : ' votes');
  }
}

/* ---------- Voting ---------- */
async function vote(optionId) {
  if (hasVoted || voting) return;
  voting = true;
  for (const ui of optionEls.values()) ui.root.disabled = true;
  try {
    const res = await fetch('/api/vote', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ optionId }),
    });
    const data = await res.json();
    hasVoted = Boolean(data.hasVoted);
    yourOptionId = data.yourOptionId || yourOptionId;
    if (res.ok) {
      showToast('Vote counted — watch the bars move on every screen.');
    } else {
      // 409 duplicate / 400 bad option: server explains, we show it.
      showToast(data.error || 'Vote refused.', true);
    }
    render(data);
  } catch (err) {
    showToast('Could not reach the server. Check your connection and try again.', true);
  } finally {
    voting = false;
    if (!hasVoted) for (const ui of optionEls.values()) ui.root.disabled = false;
  }
}

/* ---------- First paint + live stream ---------- */
function syncFromServer() {
  return fetch('/api/poll')
    .then((res) => res.json())
    .then((data) => {
      hasVoted = Boolean(data.hasVoted);
      yourOptionId = data.yourOptionId || null;
      render(data, false);
    });
}
syncFromServer()
  .catch(() => showToast('Could not load the poll. Is the server running?', true));

// EventSource reconnects BY ITSELF when the connection drops —
// we only have to show the status honestly.
const events = new EventSource('/events');
events.addEventListener('open', () => {
  setStatus('live', 'Live');
  // Re-sync after a reconnect: if the server restarted, its in-memory
  // poll and voter list reset, so this browser may vote again. Asking
  // /api/poll keeps the page honest instead of trusting stale state.
  syncFromServer().catch(() => {});
});
events.addEventListener('results', (event) => {
  setStatus('live', 'Live');
  render(JSON.parse(event.data));
});
events.addEventListener('error', () => {
  if (events.readyState === EventSource.CLOSED) {
    setStatus('offline', 'Offline');
  } else {
    setStatus('reconnecting', 'Reconnecting…');
  }
});
window.addEventListener('offline', () => setStatus('offline', 'Offline'));
window.addEventListener('online', () => setStatus('reconnecting', 'Reconnecting…'));
