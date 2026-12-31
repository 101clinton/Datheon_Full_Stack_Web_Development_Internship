# Task 7 — LivePulse · Walkthrough

Plain-English explanation of how the live poll works, the decisions
behind it, and how to demo it. Written so the project can be defended
to a reviewer without reading every line first.

## The idea in one sentence

Votes go **up** to the server as normal POST requests; results come
**down** to every open screen through one Server-Sent Events (SSE)
stream per screen, so all screens change the instant anyone votes —
no reload, no polling.

## How a vote travels (step by step)

1. **Page opens.** The browser asks `GET /api/poll` for the question,
   options, current counts, and "has this browser voted?" — then opens
   `new EventSource('/events')` and keeps that connection open.
2. **Server answers the stream immediately** with the current results,
   so a late joiner (or a reconnected screen) is correct from the
   first second.
3. **Someone clicks an option.** The page sends `POST /api/vote`.
4. **Server checks everything** (never trust the page — anyone can POST
   with curl): the option must exist (`400` if not), and this browser
   must not have voted before (`409` if it has).
5. **Vote counts, server broadcasts.** The new snapshot (counts +
   percentages computed once, on the server) is written to **every**
   open `/events` stream at once.
6. **Every screen re-renders in place.** Bars animate to their new
   widths via CSS transitions; the DOM is updated, never rebuilt, so
   the animation never restarts from zero.
7. **Heartbeat.** Every 25 seconds the server writes a comment line
   (`: heartbeat`) so proxies don't kill the idle connection.
   `EventSource` ignores comment lines.

## Connection status and recovery

The status pill is honest, driven by `EventSource` events:

- **Live** — stream open, results pushed in real time.
- **Reconnecting…** — stream dropped (server restart, network loss).
  `EventSource` retries by itself; no page code is needed to reconnect.
- **Offline** — the browser itself reports no network.

When the stream reopens, the page re-asks `GET /api/poll` and syncs
its "has voted" state from the server. That matters after a server
restart: the in-memory poll and voter list reset (see below), so the
page must not keep believing a stale "you already voted".

**Proven in Step 3** (real Chromium, 3 separate browser contexts,
real server process):

- 3 windows open → all show **Live**, presence count **3 screens watching**
- Window 1 votes *Build projects* → all 3 totals move 0 → 1, no reload
- Window 2 votes *Build projects*, Window 3 votes *Read the docs* →
  all totals 3, Build projects **66.7%**
- Duplicate vote POST from the same browser → **409 refused**
- Server killed while pages open → pill shows **Reconnecting…**
- Server restarted → pages return to **Live** by themselves
  (~2.2s in the proof run), totals correctly reset to 0
- Vote after recovery (*Pair programming*) → all 3 windows update to 1

Automated tests (`npm test`, 8 tests) cover the engine plus a
kill-and-restart resilience test against a real server process.

## Decisions to defend

### SSE instead of WebSockets
Results flow one way (server → screens); votes are ordinary POSTs.
That is exactly what SSE was designed for. It is plain HTTP, the
browser reconnects automatically, and it needs no extra library —
Express is the only dependency. WebSockets would add a protocol and
a library to solve a two-way problem this app does not have.

### One vote per browser, via cookie — and its honest limit
On first contact the server sets a random `voter_id` cookie
(`HttpOnly`, so page JavaScript cannot read or forge it) and remembers
which ids voted, and for what (so "Your vote" survives a reload).
Reloading, editing the page, or POSTing with curl cannot vote twice
from the same browser. **Honest limit:** a different browser, a
private/incognito window, or clearing cookies is a different voter.
That is the brief's exact rule — "one vote for each browser" — not
one vote per person. Real elections need accounts/identity; this poll
deliberately does not pretend to be one.

### Poll in memory
The brief says "create the poll in memory". A restart therefore
resets votes and the voter list. For a live demo poll that is correct
and simple; durable storage is what Tasks 6 (SQLite) and 8
(Postgres/Supabase) demonstrate. The README and this walkthrough state
the reset openly instead of hiding it.

### Percentages computed on the server
Every screen renders the identical snapshot, so numbers can never
disagree between screens. Clients render; they never do maths
(the same rule as the NorthLedger dashboard).

### Results hidden until you vote
Showing live percentages first would bias the vote. Options are
buttons first; bars, percentages and the Leading tag appear after
voting — while total votes and screens-watching stay visible.

## Reviewer Q&A

**Q: How do results update without reloading?**
A: Each screen holds an open SSE stream (`GET /events`). After every
accepted vote the server writes the new snapshot to every stream;
the page listens for `results` events and re-renders.

**Q: What stops double voting?**
A: A random HttpOnly cookie id per browser, tracked server-side in a
Map. Second vote from the same browser → `409`. Invalid option →
`400`, and it does not use up the vote.

**Q: What happens if the server dies mid-poll?**
A: Screens show Reconnecting…; `EventSource` retries automatically.
When the server returns, screens go Live, re-sync from `/api/poll`,
and voting works again. Votes reset because the poll is in memory —
by design, per the brief.

**Q: Why not WebSockets / Socket.IO?**
A: Data flows one way. SSE gives push + automatic reconnection over
plain HTTP with zero extra dependencies.

**Q: How do you know it works?**
A: `npm test` — 8 automated tests against the real server, including
duplicate/invalid refusal, SSE broadcast to a late joiner, and a
kill-and-restart resilience test. Plus the 3-window browser proof
above.

**Q: Can it scale?**
A: For a demo poll, easily — one small JSON snapshot per vote to each
connected screen. A production version would move the poll/voters to
a database and put the streams behind a load balancer with a shared
pub/sub; the route shapes would stay the same.

## 60-second demo order

1. `npm install && npm start` → open http://localhost:3000
2. Open the same address in **two more windows** (use a private
   window for at least one, so each counts as its own browser).
   Point at **3 screens watching** and the **Live** pill.
3. Vote in window 1 → watch totals/bars move in all three, no reload.
4. Try to vote again in window 1 → refused (already voted).
5. Stop the server (Ctrl+C in its terminal) → pills show
   **Reconnecting…**. Start it again (`npm start`) → pills return to
   **Live** by themselves; vote again to show recovery.
6. `npm test` → 8 passing tests.

### Phone on the same Wi-Fi

1. PC and phone on the same Wi-Fi network.
2. On the PC: `npm start` (server listens on port 3000).
3. Find the PC's local IP: Windows `ipconfig` → IPv4 Address
   (e.g. `192.168.1.20`); macOS/Linux `ifconfig` / `ip addr`.
4. On the phone browser open `http://<PC-IP>:3000`
   (e.g. `http://192.168.1.20:3000`). Allow Node through the PC
   firewall if prompted.
5. Vote on the phone → the PC screens update instantly, and the
   screens-watching count includes the phone.

Built by Clinton Likuka · Datheon Full Stack Internship, Task 7.
