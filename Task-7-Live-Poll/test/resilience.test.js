'use strict';

/**
 * Step 3 resilience proof — real server process, killed and restarted.
 * Run: npm test
 *
 * Proves: a vote counts, the server can be killed, a fresh server on
 * the same port answers again with the in-memory poll reset (honest:
 * memory does not survive a restart), SSE delivers initial results
 * after recovery, and voting works again. The browser half of
 * recovery (EventSource auto-reconnect + "Reconnecting…" pill) is
 * proven in the Step 3 three-window browser check; EventSource
 * retries by itself, this test proves the server side it returns to.
 */

const { test } = require('node:test');
const assert = require('node:assert/strict');
const { spawn } = require('node:child_process');
const http = require('node:http');
const path = require('node:path');

const PORT = 3200 + Math.floor(Math.random() * 500);
const base = `http://127.0.0.1:${PORT}`;

function startServer() {
  const child = spawn(process.execPath, [path.join(__dirname, '..', 'server.js')], {
    env: { ...process.env, PORT: String(PORT) },
    stdio: 'ignore',
  });
  return child;
}

async function waitForServer(up, timeoutMs = 8000) {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    try {
      const res = await fetch(`${base}/api/poll`);
      if (up && res.ok) return await res.json();
      if (!up) { /* still answering, keep waiting */ }
    } catch {
      if (!up) return null; // connection refused: server is down
    }
    await new Promise((r) => setTimeout(r, 150));
  }
  throw new Error(`server did not come ${up ? 'up' : 'down'} on ${base}`);
}

function firstSseEvent() {
  return new Promise((resolve, reject) => {
    const req = http.get(`${base}/events`, (res) => {
      let buffer = '';
      res.on('data', (chunk) => {
        buffer += chunk;
        const line = buffer.split('\n').find((l) => l.startsWith('data: '));
        if (line) {
          req.destroy();
          resolve(JSON.parse(line.slice(6)));
        }
      });
    });
    req.on('error', reject);
  });
}

test('kill + restart: poll resets honestly, SSE and voting recover', async () => {
  let server = startServer();
  try {
    await waitForServer(true);

    // Vote before the kill.
    const voteRes = await fetch(`${base}/api/vote`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ optionId: 'build' }),
    });
    assert.equal(voteRes.status, 201);
    assert.equal((await voteRes.json()).totalVotes, 1);

    // Kill the server outright, like a crash / deploy restart.
    server.kill('SIGKILL');
    await waitForServer(false);

    // Restart on the same port. In-memory poll resets to zero —
    // that is the brief's design, stated honestly in the README.
    server = startServer();
    const afterRestart = await waitForServer(true);
    assert.equal(afterRestart.totalVotes, 0);
    assert.equal(afterRestart.hasVoted, false);

    // SSE stream works again and immediately sends current results.
    const initial = await firstSseEvent();
    assert.equal(initial.totalVotes, 0);
    assert.match(initial.question, /learn programming/);

    // Voting works again after recovery.
    const revote = await fetch(`${base}/api/vote`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ optionId: 'docs' }),
    });
    assert.equal(revote.status, 201);
    assert.equal((await revote.json()).totalVotes, 1);
  } finally {
    server.kill('SIGKILL');
  }
});
