# Task 7 — Live Poll

Voting page where results change on every screen the instant someone votes —
no reload. Node.js + Express + Server-Sent Events.

> Status: ✅ Complete — burgundy LivePulse design, 3-window live proof and
> kill/restart recovery proven (8 automated tests).

## Hosting note (honest)

LivePulse needs a **long-running Node server**: Server-Sent Events hold one
open HTTP connection per screen and push results down it. Serverless
platforms such as Vercel functions are built for short request/response
calls and cap how long a connection may stay open, so they are **not a
suitable host for the live stream** — deploying there would produce a page
that loads but cannot honestly guarantee instant updates or reconnection.

To publish it live, deploy this folder to a Node host that keeps the
process running, for example **Render**, **Railway** or **Fly.io**
(free tiers exist; sleeping free tiers drop the stream while asleep, and
the page's automatic reconnection covers the wake-up):

- Build command: `npm install`
- Start command: `npm start` (the server reads `PORT` from the host)
- Root directory: `Task-7-Live-Poll`

Until then it runs fully locally with the commands below, including the
phone-on-the-same-Wi-Fi demo.

## Run it

```bash
npm install
npm start        # http://localhost:3000
npm test         # automated proof tests
```

Open the page in 3 windows, vote in one, watch all three change.
Phone on the same Wi-Fi: `http://<your-PC-IP>:3000`.

## How it works

- `GET /api/poll` — question, options, counts, percentages, `hasVoted`
- `POST /api/vote` — validated vote; one per browser via a random
  `voter_id` cookie tracked server-side (`400` bad option, `409` duplicate)
- `GET /events` — Server-Sent Events stream; initial results immediately,
  then a broadcast after every vote, 25s heartbeat, automatic browser
  reconnection with a visible Live/Reconnecting/Offline status pill
- Page (`public/`) — LivePulse design: results hidden until you vote, then
  animated percentage bars, "Your vote" + "Leading" marks, total votes,
  screens-watching presence count, dark/light theme toggle (saved,
  follows system first visit), responsive mobile layout

## Proof

- `npm test` — 8 automated tests against the real server: valid vote,
  duplicate refused (`409`), invalid refused (`400`), SSE broadcast to a
  late joiner, percentages, and a kill-and-restart resilience test.
- Browser proof: 3 windows vote and watch each other update instantly;
  server killed → "Reconnecting…"; restarted → screens return to Live
  by themselves and voting works again. The poll is in memory (per the
  brief), so a restart resets votes — stated openly, not hidden.

See [WALKTHROUGH.md](WALKTHROUGH.md) for the plain-English flow,
defendable decisions, reviewer Q&A and demo order (including phone on
the same Wi-Fi), and [PLAN.md](PLAN.md) for architecture.

Built by Clinton Likuka · Datheon Full Stack Internship, Task 7.
