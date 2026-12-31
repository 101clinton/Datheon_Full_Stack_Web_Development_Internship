# Task 5 — React Finance Dashboard · Plan (Step 1)

Brief: React dashboard where users add income and spending, choose a
month, and see the balance, a category chart and a list of entries.
Calculations in a separate tested function, data saved in the browser,
app published. Deliverable: live dashboard with entry form, monthly
filter, chart, tests and a public repository.

## Component diagram (drawn on paper, circled — brief step 2)

```
┌──────────────────────────────────────────────────────────────┐
│ App  (owns state: entries[], month)                          │
│   summary = summarise(entries, month)   ← pure, tested       │
│                                                              │
│  ┌─────────────┐  ┌──────────────────────────────────────┐   │
│  │ MonthPicker │  │ SummaryCards                         │   │
│  │  2026-12 ▾  │  │  Income $1,700.50  Spending $300.00  │   │
│  └─────────────┘  │  Balance $1,400.50                   │   │
│                   └──────────────────────────────────────┘   │
│  ┌─────────────┐  ┌──────────────────────────────────────┐   │
│  │ EntryForm   │  │ CategoryChart (spending by category) │   │
│  │ type/amount │  │  Food ████████████ 66.7%             │   │
│  │ category/   │  │  Transport ████ 20%                  │   │
│  │ date/note   │  │  Data ██ 13.3%                       │   │
│  └─────────────┘  └──────────────────────────────────────┘   │
│  ┌────────────────────────────────────────────────────────┐  │
│  │ EntryList — this month, newest first, delete button    │  │
│  └────────────────────────────────────────────────────────┘  │
└──────────────────────────────────────────────────────────────┘
        │ save/load
        ▼
  localStorage (storage.js)      summarise.js + tests (lib/)
```

Rule that keeps this clean: **components never do maths.** App holds
`entries` + `month` in `useState`, calls `summarise()` once, and hands
finished numbers down as props. Same lesson as Tasks 2–4 (one source
of truth), now in React.

## Data model

```js
entry = {
  id: string,                    // crypto.randomUUID()
  type: 'income' | 'spending',
  amount: number,                // always positive
  category: string,              // Salary, Food, Transport, Data, ...
  date: 'YYYY-MM-DD',
  note: string,                  // optional
}
month = 'YYYY-MM'                // the filter, e.g. '2026-12'
```

`summarise(entries, month)` returns `{ totalIncome, totalSpending,
balance, byCategory: [{category, total, percentage}], counts,
entries }` — money added in cents so float errors never show.

## Steps

- **Step 1 (this one):** plan + Vite/React scaffold + `summarise()`
  in its own file with Vitest tests. Fixed example data proves wiring.
- **Step 2:** dashboard design with the example data — MonthPicker,
  SummaryCards, EntryList, layout. Clinton approves the look first
  (professional, not template — lesson from ShopStack).
- **Step 3:** make it real — `useState` entries + month, EntryForm
  with validation, CategoryChart, localStorage save/load, delete.
- **Step 4:** polish, README/WALKTHROUGH, push to Datheon repo
  (root README updated), publish live (Vercel — note: Vercel GitHub
  App needed repo access last time; GitHub Pages is the fallback),
  Clinton pulls, runs `npm install && npm run dev`, tests himself.

## How to run (once pulled)

```bash
npm install
npm run dev     # local dashboard
npm test        # summarise() unit tests
npm run build   # production build for publishing
```
