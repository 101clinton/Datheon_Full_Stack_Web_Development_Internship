// summarise.js — the money maths for the finance dashboard.
//
// WHY THIS FILE EXISTS ON ITS OWN:
// The brief asks for calculations in a separate, tested function.
// Keeping the maths here (pure: same input -> same output, no React,
// no browser, no localStorage) means we can unit-test every number
// the dashboard shows, without rendering a single component.
//
// ENTRY SHAPE (one income or spending record):
//   {
//     id:       string,                 // unique id
//     type:     'income' | 'spending',
//     amount:   number,                 // always positive, e.g. 49.99
//     category: string,                 // e.g. 'Food', 'Transport', 'Salary'
//     date:     'YYYY-MM-DD',           // e.g. '2026-12-05'
//     note:     string,                 // optional free text
//   }
//
// MONEY RULE: amounts are converted to whole cents before adding,
// so 0.1 + 0.2 style floating-point errors can never reach the UI.

const MONTH_PATTERN = /^\d{4}-(0[1-9]|1[0-2])$/;
const DATE_PATTERN = /^\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/;

function toCents(amount) {
  return Math.round(amount * 100);
}

function fromCents(cents) {
  return cents / 100;
}

// An entry only counts if it is well-formed. Bad data (missing type,
// zero/negative/NaN amount, malformed date) is ignored rather than
// crashing the dashboard — the form will validate too, this is the
// second line of defence.
function isValidEntry(entry) {
  return (
    entry !== null &&
    typeof entry === 'object' &&
    (entry.type === 'income' || entry.type === 'spending') &&
    typeof entry.amount === 'number' &&
    Number.isFinite(entry.amount) &&
    entry.amount > 0 &&
    typeof entry.date === 'string' &&
    DATE_PATTERN.test(entry.date)
  );
}

/**
 * Summarise one month of entries.
 *
 * @param {Array} entries  all entries (any month)
 * @param {string} month   'YYYY-MM', e.g. '2026-12'
 * @returns {{
 *   month: string,
 *   totalIncome: number,
 *   totalSpending: number,
 *   balance: number,              // income - spending (can be negative)
 *   byCategory: Array<{category: string, total: number, percentage: number}>,
 *   counts: {income: number, spending: number, total: number},
 *   entries: Array,               // this month's valid entries, newest first
 * }}
 */
export function summarise(entries, month) {
  if (typeof month !== 'string' || !MONTH_PATTERN.test(month)) {
    throw new TypeError(`summarise: month must be 'YYYY-MM', got ${JSON.stringify(month)}`);
  }
  if (!Array.isArray(entries)) {
    throw new TypeError('summarise: entries must be an array');
  }

  // 1. Keep only valid entries inside the chosen month.
  const monthEntries = entries
    .filter(isValidEntry)
    .filter((entry) => entry.date.startsWith(`${month}-`))
    .sort((a, b) => b.date.localeCompare(a.date)); // newest first for the list

  // 2. Add everything up in cents.
  let incomeCents = 0;
  let spendingCents = 0;
  let incomeCount = 0;
  let spendingCount = 0;
  const categoryCents = new Map(); // spending only — this feeds the chart

  for (const entry of monthEntries) {
    const cents = toCents(entry.amount);
    if (entry.type === 'income') {
      incomeCents += cents;
      incomeCount += 1;
    } else {
      spendingCents += cents;
      spendingCount += 1;
      const category =
        typeof entry.category === 'string' && entry.category.trim() !== ''
          ? entry.category.trim()
          : 'Other';
      categoryCents.set(category, (categoryCents.get(category) ?? 0) + cents);
    }
  }

  // 3. Category breakdown for the chart: biggest first,
  //    percentage = share of the month's spending (1 decimal place).
  const byCategory = [...categoryCents.entries()]
    .map(([category, cents]) => ({
      category,
      total: fromCents(cents),
      percentage:
        spendingCents === 0 ? 0 : Math.round((cents / spendingCents) * 1000) / 10,
    }))
    .sort((a, b) => b.total - a.total || a.category.localeCompare(b.category));

  return {
    month,
    totalIncome: fromCents(incomeCents),
    totalSpending: fromCents(spendingCents),
    balance: fromCents(incomeCents - spendingCents),
    byCategory,
    counts: {
      income: incomeCount,
      spending: spendingCount,
      total: incomeCount + spendingCount,
    },
    entries: monthEntries,
  };
}

export default summarise;
