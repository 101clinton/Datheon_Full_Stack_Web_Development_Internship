'use strict';

/**
 * Step 1 proof tests — real HTTP against the real server.
 * Run: npm test
 *
 * They prove the brief's engine claims:
 *   1. a valid vote counts
 *   2. the same browser cannot vote twice (cookie rule)
 *   3. an invalid option is refused
 *   4. an SSE listener receives the broadcast when someone votes
 *   5. a late SSE joiner immediately receives current results
 */

const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');
const { app } = require('../server');

let server;
let base;

before(async () => {
  server = app.listen(0); // random free port
  await new Promise((resolve) => server.once('listening', resolve));
  base = `http://127.0.0.1:${server.address().port}`;
});

after(() => server.close());

/** Vote like a browser: keep the voter cookie between calls. */
function makeBrowser() {
  let cookie = '';
  return async function request(path, options = {}) {
    const res = await fetch(base + path, {
      ...options,
      headers: { 'Content-Type': 'application/json', ...(cookie ? { Cookie: cookie } : {}) },
    });
    const setCookie = res.headers.get('set-cookie');
    if (setCookie) cookie = setCookie.split(';')[0];
    return { status: res.status, body: await res.json() };
  };
}

const vote = (browser, optionId) =>
  browser('/api/vote', { method: 'POST', body: JSON.stringify({ optionId }) });

/** Open an SSE stream; resolves with a function to await the next
 *  "results" event payload. */
function listenForResults() {
  return new Promise((resolve, reject) => {
    const req = http.get(`${base}/events`, (res) => {
      assert.equal(res.headers['content-type'], 'text/event-stream');
      let buffer = '';
      const waiters = [];
      const events = [];
      res.on('data', (chunk) => {
        buffer += chunk;
        let split;
        while ((split = buffer.indexOf('\n\n')) !== -1) {
          const raw = buffer.slice(0, split);
          buffer = buffer.slice(split + 2);
          const dataLine = raw.split('\n').find((l) => l.startsWith('data: '));
          if (!dataLine) continue; // heartbeat comment
          const payload = JSON.parse(dataLine.slice(6));
          if (waiters.length) waiters.shift()(payload);
          else events.push(payload);
        }
      });
      resolve({
        next: () =>
          events.length
            ? Promise.resolve(events.shift())
            : new Promise((r) => waiters.push(r)),
        close: () => req.destroy(),
      });
    });
    req.on('error', reject);
  });
}

test('GET /api/poll returns question, options and hasVoted=false', async () => {
  const browser = makeBrowser();
  const { status, body } = await browser('/api/poll');
  assert.equal(status, 200);
  assert.match(body.question, /learn programming/);
  assert.equal(body.options.length, 4);
  assert.equal(body.hasVoted, false);
});

test('a valid vote counts and returns updated results', async () => {
  const browser = makeBrowser();
  const before = (await browser('/api/poll')).body;
  const buildBefore = before.options.find((o) => o.id === 'build').votes;

  const { status, body } = await vote(browser, 'build');
  assert.equal(status, 201);
  assert.equal(body.hasVoted, true);
  assert.equal(body.options.find((o) => o.id === 'build').votes, buildBefore + 1);
  assert.equal(body.totalVotes, before.totalVotes + 1);
});

test('the same browser cannot vote twice', async () => {
  const browser = makeBrowser();
  assert.equal((await vote(browser, 'docs')).status, 201);

  const second = await vote(browser, 'pair');
  assert.equal(second.status, 409);
  assert.match(second.body.error, /already voted/);
  assert.equal(second.body.hasVoted, true);

  // And /api/poll now reports this browser as voted.
  assert.equal((await browser('/api/poll')).body.hasVoted, true);
});

test('a different browser can still vote', async () => {
  const other = makeBrowser();
  assert.equal((await vote(other, 'tutorials')).status, 201);
});

test('an invalid option is refused and does not use up the vote', async () => {
  const browser = makeBrowser();
  const bad = await vote(browser, 'cheat-option');
  assert.equal(bad.status, 400);
  assert.match(bad.body.error, /choose one of the poll options/);

  const missing = await browser('/api/vote', { method: 'POST', body: '{}' });
  assert.equal(missing.status, 400);

  // The browser can still cast its real vote afterwards.
  assert.equal((await vote(browser, 'pair')).status, 201);
});

test('SSE: late joiner gets current results, then live broadcast on vote', async () => {
  const screen = await listenForResults();
  try {
    // Initial event arrives immediately with current totals.
    const initial = await screen.next();
    assert.match(initial.question, /learn programming/);
    const totalBefore = initial.totalVotes;

    // Someone else votes -> this screen is pushed the new results.
    const voter = makeBrowser();
    assert.equal((await vote(voter, 'build')).status, 201);

    const broadcast = await screen.next();
    assert.equal(broadcast.totalVotes, totalBefore + 1);
  } finally {
    screen.close();
  }
});

test('percentages add up sensibly', async () => {
  const browser = makeBrowser();
  const { body } = await browser('/api/poll');
  const sum = body.options.reduce((s, o) => s + o.percentage, 0);
  assert.ok(Math.abs(sum - 100) <= 0.2, `percentages sum to ${sum}`);
});
