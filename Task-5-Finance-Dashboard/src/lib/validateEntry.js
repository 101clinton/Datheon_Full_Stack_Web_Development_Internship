// validateEntry.js — pure form validation for one finance entry.
//
// Same idea as summarise.js: no React, no DOM, so every rule can be
// unit-tested (validateEntry.test.js). The form component only shows
// the errors this function returns; it makes no decisions itself.

export const INCOME_CATEGORIES = ['Salary', 'Freelance', 'Business', 'Other'];
export const SPENDING_CATEGORIES = [
  'Food',
  'Transport',
  'Data',
  'Rent',
  'Utilities',
  'Health',
  'Education',
  'Entertainment',
  'Other',
];

export function categoriesFor(type) {
  return type === 'income' ? INCOME_CATEGORIES : SPENDING_CATEGORIES;
}

const DATE_PATTERN = /^\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/;

// A date string can match the pattern and still not exist
// (2026-02-30). Rebuild it and check the parts survive the round trip.
function isRealDate(iso) {
  if (!DATE_PATTERN.test(iso)) return false;
  const [y, m, d] = iso.split('-').map(Number);
  const date = new Date(Date.UTC(y, m - 1, d));
  return (
    date.getUTCFullYear() === y &&
    date.getUTCMonth() === m - 1 &&
    date.getUTCDate() === d
  );
}

/**
 * Validate raw form input.
 *
 * @param {{type, amount, category, date, note}} input
 *   amount may be a string (straight from the input field).
 * @returns {{ valid: boolean, errors: Object, entry?: Object }}
 *   entry is the cleaned record (without id — App adds that),
 *   amount rounded to cents.
 */
export function validateEntry(input = {}) {
  const errors = {};

  const type = input.type;
  if (type !== 'income' && type !== 'spending') {
    errors.type = 'Choose income or spending.';
  }

  const amount =
    typeof input.amount === 'string'
      ? Number(input.amount.replace(/,/g, '').trim())
      : Number(input.amount);
  if (input.amount === '' || input.amount == null || Number.isNaN(amount)) {
    errors.amount = 'Enter an amount.';
  } else if (!Number.isFinite(amount) || amount <= 0) {
    errors.amount = 'Amount must be more than $0.';
  } else if (amount > 10000000) {
    errors.amount = 'That amount looks too large — check it.';
  }

  const category = typeof input.category === 'string' ? input.category.trim() : '';
  if (!category) {
    errors.category = 'Choose a category.';
  } else if (!errors.type && !categoriesFor(type).includes(category)) {
    errors.category = `“${category}” is not a ${type} category.`;
  }

  const date = typeof input.date === 'string' ? input.date.trim() : '';
  if (!date) {
    errors.date = 'Choose a date.';
  } else if (!isRealDate(date)) {
    errors.date = 'That date does not exist.';
  }

  const note = typeof input.note === 'string' ? input.note.trim() : '';
  if (note.length > 80) {
    errors.note = 'Keep the note under 80 characters.';
  }

  if (Object.keys(errors).length > 0) {
    return { valid: false, errors };
  }

  return {
    valid: true,
    errors: {},
    entry: {
      type,
      amount: Math.round(amount * 100) / 100, // exact cents
      category,
      date,
      note,
    },
  };
}

export default validateEntry;
