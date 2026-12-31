'use strict';

/**
 * Datheon Task 7 — Live Poll (engine + server core, Step 1;
 * designed page in public/, Step 2)
 * ----------------------------------------------------------
 * One Node/Express server holds ONE poll in memory and pushes every
 * new result to every open screen with Server-Sent Events (SSE).
 *
 * The three routes are the whole engine:
 *   GET  /api/poll   -> current question, options, counts (JSON)
 *   POST /api/vote   -> cast one vote (validated, one per browser)
 *   GET  /events     -> SSE stream; server broadcasts results here
 *
 * Why SSE and not WebSockets? Results only flow ONE way
 * (server -> screens). Votes travel as normal POST requests.
 * SSE is plain HTTP, the browser reconnects by itself
 * (EventSource), and there is no extra library to learn.
 */

const crypto = require('node:crypto');
const path = require('node:path');
const express = require('express');

const app = express();
const PORT = process.env.PORT || 3000;

// ------------------------------------------------------------------
// 1. The poll (in memory — a restart resets it; that is fine for a
//    live demo poll, and the brief says "create the poll in memory")
// ------------------------------------------------------------------
const poll = {
  question: 'What is the best way to learn programming?',
  options: [
    { id: 'build', label: 'Build projects', votes: 0 },
    { id: 'tutorials', label: 'Watch tutorials', votes: 0 },
    { id: 'docs', label: 'Read the docs', votes: 0 },
    { id: 'pair', label: 'Pair programming', votes: 0 },
  ],
};

// Browsers that have already voted: voter cookie id -> option id.
// A Map (not just a Set) so the server can tell a returning browser
// WHICH option it chose — the page marks it "Your vote" after reload.
const voters = new Map();

// Open SSE connections (one per screen/tab watching).
const clients = new Set();

/** The exact shape every screen renders. Percentages are computed
 *  here, once, so every client shows identical numbers. */
function pollSnapshot() {
  const totalVotes = poll.options.reduce((sum, o) => sum + o.votes, 0);
  return {
    question: poll.question,
    totalVotes,
    // Screens currently watching the live stream (presence count).
    watching: clients.size,
    options: poll.options.map((o) => ({
      id: o.id,
      label: o.label,
      votes: o.votes,
      percentage: totalVotes === 0 ? 0 : Math.round((o.votes / totalVotes) * 1000) / 10,
    })),
  };
}

/** Push the new results to EVERY connected screen at once.
 *  SSE message format: "event: <name>\ndata: <json>\n\n" */
function broadcastResults(except = null) {
  const message = `event: results\ndata: ${JSON.stringify(pollSnapshot())}\n\n`;
  for (const res of clients) {
    if (res !== except) res.write(message);
  }
}

// ------------------------------------------------------------------
// 2. Voter identity: a random id in a cookie
// ------------------------------------------------------------------
// The first time a browser talks to us we give it a random voter id.
// The server remembers which ids have voted, so the same browser
// cannot vote twice — even if it reloads or edits the page.
// (A different browser / private window is a different voter;
//  that is the brief's rule: "one vote for each browser".)
const VOTER_COOKIE = 'voter_id';

function readVoterId(req) {
  const header = req.headers.cookie || '';
  for (const part of header.split(';')) {
    const [name, ...rest] = part.trim().split('=');
    if (name === VOTER_COOKIE) return decodeURIComponent(rest.join('='));
  }
  return null;
}

/** Return this browser's voter id, creating + setting the cookie
 *  if it does not have one yet. httpOnly: page JS never needs to
 *  read it — the server tells the page "you have voted" instead. */
function ensureVoterId(req, res) {
  let voterId = readVoterId(req);
  if (!voterId) {
    voterId = crypto.randomUUID();
    res.setHeader(
      'Set-Cookie',
      `${VOTER_COOKIE}=${encodeURIComponent(voterId)}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${60 * 60 * 24 * 365}`
    );
  }
  return voterId;
}

// ------------------------------------------------------------------
// 3. Routes
// ------------------------------------------------------------------
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// Current results + whether THIS browser already voted.
app.get('/api/poll', (req, res) => {
  const voterId = ensureVoterId(req, res);
  res.json({ ...pollSnapshot(), hasVoted: voters.has(voterId), yourOptionId: voters.get(voterId) || null });
});

// Cast a vote. Every value is checked on the server — never trust
// what the page sends, anyone can POST with curl (our tests do!).
app.post('/api/vote', (req, res) => {
  const voterId = ensureVoterId(req, res);
  const optionId = req.body && req.body.optionId;

  // Check 1: the option must exist.
  const option = poll.options.find((o) => o.id === optionId);
  if (!option) {
    return res.status(400).json({
      error: 'Please choose one of the poll options.',
      ...pollSnapshot(),
      hasVoted: voters.has(voterId),
      yourOptionId: voters.get(voterId) || null,
    });
  }

  // Check 2: one vote per browser.
  if (voters.has(voterId)) {
    return res.status(409).json({
      error: 'This browser has already voted.',
      ...pollSnapshot(),
      hasVoted: true,
      yourOptionId: voters.get(voterId) || null,
    });
  }

  // Accept: record the voter, count the vote, tell every screen.
  voters.set(voterId, option.id);
  option.votes += 1;
  broadcastResults();

  return res.status(201).json({ ...pollSnapshot(), hasVoted: true, yourOptionId: option.id });
});

// The live stream. The browser opens this once with
// new EventSource('/events') and the server writes to it forever.
app.get('/events', (req, res) => {
  res.writeHead(200, {
    'Content-Type': 'text/event-stream',
    'Cache-Control': 'no-cache',
    Connection: 'keep-alive',
    // Stop proxies (nginx etc.) buffering the stream.
    'X-Accel-Buffering': 'no',
  });

  clients.add(res);
  // Tell the OTHER screens someone joined (presence count changed).
  // The new screen gets its own initial snapshot just below, so it
  // is excluded here to avoid a duplicate first event.
  broadcastResults(res);

  // Send current results immediately, so a late joiner (or a
  // reconnected screen) is correct from the first second.
  res.write(`event: results\ndata: ${JSON.stringify(pollSnapshot())}\n\n`);

  // Heartbeat comment every 25s keeps the connection alive through
  // proxies/timeouts. Lines starting with ":" are ignored by
  // EventSource — they exist only to keep the pipe warm.
  const heartbeat = setInterval(() => res.write(': heartbeat\n\n'), 25000);

  // Screen closed / connection lost: forget it, stop its heartbeat.
  req.on('close', () => {
    clearInterval(heartbeat);
    clients.delete(res);
    broadcastResults(); // presence count changed for everyone left
  });
});

// Unknown API routes answer JSON, not Express's HTML 404 page.
app.use('/api', (req, res) => res.status(404).json({ error: 'Not found.' }));

// Only listen when run directly (node server.js). Tests import the
// app and listen on a random free port themselves.
if (require.main === module) {
  app.listen(PORT, () => {
    console.log(`Live Poll running at http://localhost:${PORT}`);
    console.log('Open it in 3 windows, vote in one, watch all three change.');
  });
}

module.exports = { app, poll, voters, clients, pollSnapshot };
