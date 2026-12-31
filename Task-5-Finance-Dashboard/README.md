# Task 5 — NorthLedger Finance Dashboard (React)

Datheon Full Stack Internship, Task 5. A React dashboard to track
income and spending by month: add entries, choose a month, and see
the balance, a spending-by-category chart and the entry list.
Calculations live in a separate tested function, entries persist in
the browser, and the app is published live (Step 4).

> Status: **Step 3** — fully wired (state, form validation, month
> switching, delete/undo, localStorage). Publishing + push in Step 4.
> See [PLAN.md](./PLAN.md) and [WALKTHROUGH.md](./WALKTHROUGH.md).

## Features

- **Add income / spending** — type toggle, amount, category, date,
  optional note, with inline validation errors
- **Monthly filter** — previous/next arrows + month picker; summary,
  chart and list all follow the chosen month
- **Balance cards** — income, spending and balance for the month,
  in USD with tabular numbers
- **Category chart** — donut + legend bars showing where spending went
- **Entry list** — newest first, one-click delete with **Undo** toast,
  clear-all with confirmation
- **Persistence** — entries, viewed month and theme survive reload
  (`localStorage`); sample data seeds on first visit only and never
  comes back after being cleared
- **Dark / light mode** — toggle in the top bar, follows the system
  on first visit, remembers your choice, no flash on load

## The tested core

All money maths lives in [`src/lib/summarise.js`](./src/lib/summarise.js):
a pure function `summarise(entries, month)` returning totals, balance,
category breakdown and the month's entries. Money is added in whole
cents, so floating-point errors never reach the screen. Form rules
live in [`src/lib/validateEntry.js`](./src/lib/validateEntry.js),
also pure. Components never do maths — `App` holds state, calls
`summarise()` once, and passes finished numbers down as props.

```bash
npm test   # 22 unit tests: 13 summarise + 9 validateEntry
```

## Chart decision

The brief recommends a chart library. The category breakdown is one
small donut, so it is hand-rolled SVG (~30 lines in
`src/components/CategoryChart.jsx`) instead of adding Recharts:
dependency-light, theme-aware via CSS variables, and fully under our
control. A library would earn its place with interactive tooltips or
many chart types; here it would be weight without benefit.

## Run it

```bash
npm install
npm run dev     # local dashboard
npm test        # unit tests
npm run build   # production build
```

## Structure

```
src/
  App.jsx                 state owner: entries, month, theme, toast
  components/
    MonthPicker.jsx       prev/next + month input
    SummaryCards.jsx      income / spending / balance
    CategoryChart.jsx     SVG donut + legend
    EntryList.jsx         entries, delete, empty state
    EntryForm.jsx         controlled form, inline errors
  lib/
    summarise.js          pure tested money maths
    summarise.test.js     13 tests
    validateEntry.js      pure form rules + category lists
    validateEntry.test.js 9 tests
    storage.js            localStorage load/save + seed-once rule
    sampleData.js         labelled December 2026 seed
    format.js             USD money / month / day formatting
```

Built by Clinton Likuka · Full Stack Developer
