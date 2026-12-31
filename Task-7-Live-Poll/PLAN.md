# Task 7 — Live Poll · Plan

Brief: voting page where results change on **all screens instantly, no reload**.
Server-Sent Events, one vote per browser, connection status, recover when the
connection is lost. Node + Express + SSE.

## The engine in one picture

```
 Browser A ──POST /api/vote──┐
 Browser B ──POST /api/vote──┤   ┌──────────────────────────────┐
 Phone     ──POST /api/vote──┼──▶│ Express server (server.js)   │
                             │   │  poll in memory              │
 Browser A ◀──GET /events────┤   │  voters Set (cookie ids)     │
 Browser B ◀──GET /events────┼───│  clients Set (open streams)  │
 Phone     ◀──GET /events────┘   │  broadcastResults()          │
                                 └──────────────────────────────┘
```

Votes go **up** as normal POSTs. Results come **down** as one SSE stream per
screen. That one-way flow is exactly what SSE was made for — no WebSocket
library, and `EventSource` reconnects by itself.

## Routes

| Route | Job |
|---|---|
| `GET /api/poll` | Question, options, counts, percentages + `hasVoted` for this browser |
| `POST /api/vote` | Validate option → check cookie voter → count → broadcast. `201` ok · `400` bad option · `409` already voted |
| `GET /events` | SSE stream: initial results immediately, then a `results` event after every vote, heartbeat every 25s |

## One vote per browser

First visit: server sets a random `voter_id` cookie (`HttpOnly`, 1 year).
Server keeps a `Map` of id -> chosen option (so a returning browser
sees its choice marked "Your vote"). Reloading, editing the page, or
POSTing with curl cannot vote twice from the same browser. A different
browser/private window is a different voter — the brief's exact rule.

## Steps

- **Step 1 (this step) — engine + server core.** `server.js`, minimal proof
  page in `public/` (EventSource + vote buttons + status line), automated
  tests proving valid vote / duplicate refused / invalid refused / SSE
  broadcast / late joiner. No polished UI, nothing pushed.
- **Step 2 — design (done).** LivePulse page: entire page background deep burgundy with white cards (Clinton rebrand correction 2026-12-31)
  identity, results hidden until you vote, animated bars updated in place,
  Your vote/Leading marks, presence count, dark/light toggle.
- **Step 3 — resilience + proof (done).** Kill/restart server and watch screens
  show “Reconnecting…” then recover; 3-window test; phone on same Wi-Fi
  (`http://<PC-IP>:3000`); README + WALKTHROUGH with reviewer Q&A.
- **Step 4 — push + publish (done).** Push to Datheon repo, root README → 6/8.
  Publish note: SSE needs a long-running Node server (not static hosting);
  free tiers that sleep will drop streams — EventSource reconnect covers
  it, and the README will say so honestly. Clinton pulls, `npm install`,
  `npm start`, `npm test`.

## Decisions to defend

- **SSE over WebSockets:** results flow one way; votes are plain POSTs.
  Built-in browser reconnection, plain HTTP, zero extra dependencies.
- **Poll in memory:** brief says so; a restart resets a live demo poll.
  Durable storage would be Task 6/8 territory (SQLite/Postgres).
- **Percentages computed on the server:** every screen renders identical
  numbers; clients never do maths (same rule as NorthLedger).
- **Cookie is HttpOnly:** page JS cannot read/forge the voter id; the
  server reports `hasVoted` instead.
