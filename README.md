# Datheon Full Stack Web Development Internship

**Clinton Likuka** — Full Stack Developer, Buea, Cameroon

This repository contains my completed tasks for the Datheon Full Stack Web Development Internship. The internship requires completing at least 2 of the 8 tasks — **all 8 tasks are complete in this repository (8 of 8).** Tasks 1–4 are complete, self-contained web applications built with semantic HTML5, modern CSS3 and vanilla JavaScript (ES6+). Task 5 is a React + Vite application with unit-tested calculation logic. Task 6 is a Node.js + Express + SQLite booking API where a database `UNIQUE(date, time)` rule makes double booking impossible. Task 7 is a Node.js + Express live poll using Server-Sent Events. Task 8 is a Next.js + Supabase event website with limited seats, a waiting list, organiser login and an atomic database seat limit, deployed live.

## Tasks

| # | Task | Status | Live demo |
| --- | --- | --- | --- |
| 1 | [Developer Portfolio](Task-1-Developer-Portfolio/) — responsive portfolio with dark/light theme, project modals, printable résumé and a working contact form | ✅ Complete | [101clinton.github.io/developer-portfolio](https://101clinton.github.io/developer-portfolio/) ([source repo](https://github.com/101clinton/developer-portfolio)) |
| 2 | [Productivity App (TaskFlow)](Task-2-Productivity-App/) — task CRUD with categories, due dates, filters, search, drag-and-drop reordering and `localStorage` persistence | ✅ Complete | Open `Task-2-Productivity-App/index.html` |
| 3 | [Weather App (SkyCast)](Task-3-Weather-App/) — live weather search for any city, current conditions with dynamic icons and sky themes, humidity/wind/pressure, 5-day forecast, loading and error states. Uses the free, keyless [Open-Meteo](https://open-meteo.com/) API so no secret key is exposed in this public repository | ✅ Complete | Open `Task-3-Weather-App/index.html` |
| 4 | [E-Commerce Store (ShopStack)](Task-4-E-Commerce-Store/) — live product catalog from FakeStoreAPI with search, category filtering, sorting, ratings/badges, a persistent slide-out cart drawer with quantity controls, tax/shipping/subtotal calculations and a simulated checkout confirmation | ✅ Complete | Open `Task-4-E-Commerce-Store/index.html` |
| 5 | [Finance Dashboard (NorthLedger)](Task-5-Finance-Dashboard/) — React + Vite dashboard: add income/spending, choose a month, balance, category donut chart and entries list. Calculations live in a separate tested `summarise()` function (22 unit tests), data saved in `localStorage`, dark/light mode | ✅ Complete | [northledger-livid.vercel.app](https://northledger-livid.vercel.app) |
| 6 | [Booking App (SHASHA)](Task-6-Booking-App/) — navy-and-white consultation booking website with its own Node/Express API and SQLite database: free/booked slot grid, book and cancel, every value checked on the server, and a `UNIQUE(date, time)` database rule that makes double booking impossible even when two people book at the same moment (proven by automated tests), dark/light mode, 11 automated tests | ✅ Complete | Run locally (see below) — needs a long-running Node host with a persistent disk, see Task 6 README hosting note |
| 7 | [Live Poll (LivePulse)](Task-7-Live-Poll/) — voting page where results change on every screen instantly via Server-Sent Events, one vote per browser (cookie), Live/Reconnecting status with automatic recovery, dark/light mode, 8 automated tests | ✅ Complete | Run locally (see below) — SSE needs a long-running Node host, see Task 7 README hosting note |
| 8 | [Event Website (Buea Builders Meetup)](Task-8-Event-Website/) — Next.js + Supabase (PostgreSQL + Auth): public event page with limited seats (30) and waiting list, registration validated on the server, seat limit enforced atomically inside a database function (`register_for_event()` row lock) so concurrent registrations cannot oversell the last seat, Row Level Security, private organiser page behind login + allowlist, Playwright full-journey test, 7 unit tests. Event: Saturday 30 January 2027, 10:00 WAT, Molyko, Buea | ✅ Complete | [buea-builders-meetup.vercel.app](https://buea-builders-meetup.vercel.app) |

## Folder structure

```text
Datheon_Full_Stack_Web_Development_Internship/
├── README.md                        # This file
├── .gitignore
├── Task-1-Developer-Portfolio/
│   ├── index.html                   # Home: hero, about, skills, projects, résumé, contact
│   ├── resume.html                  # Clean printable résumé
│   ├── README.md
│   ├── css/styles.css
│   ├── js/script.js
│   └── assets/images/               # Favicon and tech-stack panels (SVG)
├── Task-2-Productivity-App/
│   ├── index.html                   # TaskFlow app
│   ├── README.md
│   ├── WALKTHROUGH.md               # How the app works, step by step
│   ├── css/styles.css
│   └── js/script.js
├── Task-3-Weather-App/
│   ├── index.html                   # SkyCast live weather app
│   ├── README.md
│   ├── WALKTHROUGH.md               # How the app works, step by step
│   ├── css/styles.css
│   └── js/script.js
├── Task-4-E-Commerce-Store/
│   ├── index.html                   # ShopStack e-commerce store
│   ├── README.md
│   ├── WALKTHROUGH.md               # How the app works, step by step
│   ├── css/styles.css
│   └── js/script.js
├── Task-5-Finance-Dashboard/
│   ├── index.html                   # Vite entry
│   ├── package.json                 # React 19 + Vite + Vitest
│   ├── README.md
│   ├── WALKTHROUGH.md               # How the app works, step by step
│   └── src/
│       ├── App.jsx                  # Owns entries + month state
│       ├── components/              # EntryForm, MonthPicker, SummaryCards, CategoryChart, EntryList
│       └── lib/
│           ├── summarise.js         # Pure tested calculations
│           └── summarise.test.js    # Unit tests (npm test)
├── Task-6-Booking-App/
│   ├── server.js                    # Express API + SQLite, UNIQUE(date, time)
│   ├── package.json                 # Express only (node:sqlite built into Node)
│   ├── README.md                    # API routes + curl examples + double-booking proof
│   ├── WALKTHROUGH.md               # How the app works, step by step
│   ├── public/                      # SHASHA booking page (index.html, styles.css, app.js)
│   └── test/                        # 11 automated tests incl. simultaneous booking race
├── Task-7-Live-Poll/
│   ├── server.js                    # Express server: vote API + Server-Sent Events stream
│   ├── package.json                 # Express only
│   ├── README.md
│   ├── WALKTHROUGH.md               # How the app works, step by step
│   ├── public/                      # LivePulse page (index.html, styles.css, app.js)
│   └── test/                        # 8 automated tests incl. kill/restart resilience
└── Task-8-Event-Website/
    ├── app/                         # Next.js App Router: public page, /login, /organiser
    ├── lib/checkRegistration.js     # Server-side validation (pure, unit-tested)
    ├── lib/supabase/                # Server / browser / middleware Supabase clients
    ├── supabase/schema.sql          # Tables, RLS policies, atomic registration functions
    ├── package.json                 # Next.js 15 + React 19 + Supabase + Playwright
    ├── README.md                    # Setup (Supabase project, schema, organiser, env)
    ├── WALKTHROUGH.md               # How the app works, step by step
    ├── test/                        # 7 unit tests (checkRegistration)
    └── tests/e2e/                   # Playwright full-journey test
```


## How to run

**Tasks 1–4:** no installation or build step is needed.

1. Clone this repository, or download it as a ZIP from GitHub.
2. Open a task folder and double-click `index.html` — or serve it with the VS Code **Live Server** extension for the best experience.
3. Task 1 is also deployed live: https://101clinton.github.io/developer-portfolio/

**Task 5 (React + Vite):**

```bash
cd Task-5-Finance-Dashboard
npm install
npm run dev     # local development server
npm test        # 22 unit tests (summarise + validation)
npm run build   # production build
```

**Task 6 (Node.js + Express + SQLite booking app):**

```bash
cd Task-6-Booking-App
npm install
npm start       # http://localhost:3000 — pick a date, book a free slot
npm test        # 11 automated tests incl. simultaneous double-booking proof
```

Requires Node.js 22.5+ (uses the built-in `node:sqlite` module; Express is
the only dependency). Bookings persist in a local SQLite database file
(created automatically, git-ignored).

**Task 7 (Node.js + Express live poll):**

```bash
cd Task-7-Live-Poll
npm install
npm start       # http://localhost:3000 — open in 3 windows, vote in one
npm test        # 8 automated tests incl. kill/restart resilience
```

Phone on the same Wi-Fi: open `http://<your-PC-IP>:3000` on the phone and
vote — every screen updates instantly.

**Task 8 (Next.js + Supabase event website):** live at
https://buea-builders-meetup.vercel.app — register for the Buea Builders
Meetup, or log in as the organiser to manage registrations. To run your
own copy (full setup in the Task 8 README):

```bash
cd Task-8-Event-Website
# 1. Create a free Supabase project, run supabase/schema.sql in its SQL Editor,
#    add yourself to the organisers table + Authentication users
# 2. Copy .env.example to .env.local and fill in Project URL + anon key
npm install
npm test        # 7 unit tests (checkRegistration)
npm run dev     # http://localhost:3000
npm run test:e2e  # Playwright full journey (set E2E_BASE_URL for the live site)
```

## Submission summary

All **8 of 8** Datheon tasks are complete in this repository (the
requirement is at least 2 of 8). Live demos: Task 1 portfolio
(https://101clinton.github.io/developer-portfolio/), Task 5 NorthLedger
(https://northledger-livid.vercel.app) and Task 8 Buea Builders Meetup
(https://buea-builders-meetup.vercel.app). Tasks 6 and 7 run locally with
`npm start` (they need long-running Node hosts — see their README hosting
notes). Every task folder has its own README with run instructions, and
Tasks 2–8 include automated tests.

> Note on Task 1 images: the portrait and project-screenshot JPGs are served from the live portfolio site, so the copy in this repository displays exactly like the deployed version. All code, styles and SVG assets are included here in full.

## Tech used

- **HTML5** — semantic structure, accessible markup, native `<dialog>` modals
- **CSS3** — custom properties, Flexbox, Grid, mobile-first responsive design, transitions and animations, dark/light themes
- **JavaScript (ES6+)** — DOM manipulation, state management with plain arrays/objects, `localStorage` persistence, `IntersectionObserver`, event handling, drag-and-drop, `fetch` with async/await and try/catch (Open-Meteo API in Task 3, FakeStoreAPI in Task 4)
- **React 19 + Vite** — component architecture, `useState`, props, controlled forms with validation (Task 5)
- **Vitest** — unit tests for pure calculation and validation logic (Task 5)
- **Node.js + Express + SQLite** — booking API with server-side validation of every value and a `UNIQUE(date, time)` constraint that makes double booking impossible, even under simultaneous requests (Task 6)
- **Node.js + Express + Server-Sent Events** — vote API with cookie-based one-vote-per-browser, live broadcast to every connected screen, automatic reconnection (Task 7)
- **Next.js 15 + Supabase (PostgreSQL, Auth, Row Level Security)** — server components/actions, atomic seat-limit database function, organiser allowlist, Playwright end-to-end test (Task 8)

## Contact

- Portfolio: https://101clinton.github.io/developer-portfolio/
- GitHub: https://github.com/101clinton
- LinkedIn: https://www.linkedin.com/in/clintonlikuka
- Email: clintonlikuka@gmail.com
