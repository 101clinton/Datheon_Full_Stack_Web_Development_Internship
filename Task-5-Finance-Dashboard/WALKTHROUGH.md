# NorthLedger — Walkthrough (Task 5)

Plain-English tour of how the dashboard works, for learning and for
defending it to a reviewer.

## The one idea

**One source of truth:** `App` holds `entries[]` and `month` in
`useState`. Everything on screen — cards, chart, list — is calculated
from those two values by one pure function, `summarise(entries, month)`.
Components never do maths; they receive finished numbers as props.
Same lesson as Tasks 2–4, now in React.

## Flow

1. **First visit** — `storage.js` finds no saved key, so it seeds six
   labelled sample entries (December 2026) and saves them. The
   "Sample data" chip shows while any sample remains, and sample rows
   are marked "· sample". Delete or clear them and they **never come
   back**: once the storage key exists — even as `[]` — it is respected.
2. **Opening month** — the month you last viewed (saved), otherwise
   the month of the newest entry, so the first view shows real numbers
   (December 2026) instead of an empty current month. No entries at
   all → current month.
3. **Add entry** — the form collects type/amount/category/date/note.
   Rules live in pure `validateEntry()`: amount > $0 (rounded to exact
   cents), category must belong to the type (Salary is income-only,
   Food is spending-only), date must be a real calendar date
   (2026-02-30 is rejected), note optional ≤ 80 chars. Errors appear
   inline under each field. On success the form keeps type, category
   and date for fast repeat entry, and the view jumps to the entry's
   month so you see it land.
4. **Month switching** — arrows or the month input change `month`;
   `summarise()` recomputes; cards, donut and list update together.
   The form date follows the viewed month. An empty month shows $0.00
   cards and friendly empty states, not a broken chart.
5. **Delete** — one click, no confirm dialog; a toast offers **Undo**
   for 6 seconds. **Clear all** does ask for confirmation, because it
   is bulk and has no undo.
6. **Persistence** — every change saves entries to `localStorage`;
   viewed month and theme are saved too. Reload and everything is
   exactly where you left it.
7. **Theme** — an inline script in `index.html` sets the theme before
   first paint (saved choice, else system preference), so there is no
   light/dark flash. The toggle saves only explicit choices.

## Numbers you can verify by hand

Sample December 2026: income $1,500 + $200.50 = **$1,700.50**;
spending $120.25 + $79.75 + $60 + $40 = **$300.00**;
balance **$1,400.50**. Food $200 = 66.7% of spending.
Add $49.99 Food → spending **$349.99**, balance **$1,350.51**.
Money is summed in cents, so 0.1 + 0.2 style errors are impossible.

## Defendable decisions

- **Tested pure functions** (`summarise`, `validateEntry`) — 22 Vitest
  unit tests, no DOM needed. Correctness is proven, not eyeballed.
- **Hand-rolled SVG donut** instead of Recharts — one small chart
  does not justify a library; SVG keeps it light and theme-aware.
  The brief recommends a library, it does not require one.
- **Seed-once samples** — reviewers see a working dashboard instantly,
  users are never haunted by demo data after clearing it.
- **Undo instead of confirm** for single deletes — faster, and the
  mistake is recoverable; confirm reserved for clear-all.
- **USD formatting** via `Intl.NumberFormat`, tabular numerals so
  amounts align like a real finance tool.

## Likely reviewer questions

- *Where are the calculations?* `src/lib/summarise.js`, pure and
  unit-tested (`npm test` → 22 passing).
- *How does month filtering work?* Entries carry `YYYY-MM-DD` dates;
  `summarise` keeps only the chosen `YYYY-MM` prefix.
- *What if storage is corrupted?* Load is wrapped in try/catch;
  bad data falls back safely instead of crashing.
- *Why does it open on December 2026?* Last-viewed month, else newest
  entry's month — first view shows numbers, not emptiness.
- *Can spending exceed income?* Yes — balance goes negative, tested.

## 60-second demo order

1. December overview: $1,700.50 / $300.00 / $1,400.50, donut, samples.
2. Add spending $49.99 Food → balance $1,350.51, chart moves, toast.
3. Next month → empty January, $0.00, empty states.
4. Add income $800 Salary → January balance $800.00.
5. Back to December, delete the $49.99, Undo it.
6. Reload → everything persisted. Toggle dark mode.
