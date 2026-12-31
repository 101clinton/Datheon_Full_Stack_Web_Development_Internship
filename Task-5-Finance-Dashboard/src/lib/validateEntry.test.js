// validateEntry.test.js — unit tests for the form rules.
// Run with: npm test   (Vitest, alongside summarise.test.js)

import { describe, it, expect } from 'vitest';
import { validateEntry, categoriesFor } from './validateEntry.js';

const good = {
  type: 'spending',
  amount: '49.99',
  category: 'Food',
  date: '2026-12-31',
  note: '  Groceries  ',
};

describe('validateEntry(input)', () => {
  it('accepts a good entry and cleans it', () => {
    const result = validateEntry(good);
    expect(result.valid).toBe(true);
    expect(result.entry).toEqual({
      type: 'spending',
      amount: 49.99,
      category: 'Food',
      date: '2026-12-31',
      note: 'Groceries', // trimmed
    });
  });

  it('rounds the amount to exact cents', () => {
    expect(validateEntry({ ...good, amount: '10.005' }).entry.amount).toBe(10.01);
    expect(validateEntry({ ...good, amount: '1,250.50' }).entry.amount).toBe(1250.5);
  });

  it('rejects empty, zero and negative amounts', () => {
    expect(validateEntry({ ...good, amount: '' }).errors.amount).toBeTruthy();
    expect(validateEntry({ ...good, amount: '0' }).errors.amount).toBeTruthy();
    expect(validateEntry({ ...good, amount: '-5' }).errors.amount).toBeTruthy();
    expect(validateEntry({ ...good, amount: 'abc' }).errors.amount).toBeTruthy();
  });

  it('requires a real calendar date', () => {
    expect(validateEntry({ ...good, date: '' }).errors.date).toBeTruthy();
    expect(validateEntry({ ...good, date: '2026-02-30' }).errors.date).toBeTruthy();
    expect(validateEntry({ ...good, date: '31/12/2026' }).errors.date).toBeTruthy();
    expect(validateEntry({ ...good, date: '2024-02-29' }).valid).toBe(true); // leap day
  });

  it('requires a category that belongs to the type', () => {
    expect(validateEntry({ ...good, category: '' }).errors.category).toBeTruthy();
    // Salary is income-only, Food is spending-only:
    expect(validateEntry({ ...good, category: 'Salary' }).errors.category).toBeTruthy();
    expect(
      validateEntry({ type: 'income', amount: '100', category: 'Food', date: '2026-12-01' })
        .errors.category,
    ).toBeTruthy();
    expect(
      validateEntry({ type: 'income', amount: '100', category: 'Salary', date: '2026-12-01' })
        .valid,
    ).toBe(true);
  });

  it('rejects an unknown type', () => {
    expect(validateEntry({ ...good, type: 'gift' }).errors.type).toBeTruthy();
  });

  it('note is optional but capped at 80 characters', () => {
    expect(validateEntry({ ...good, note: '' }).valid).toBe(true);
    expect(validateEntry({ ...good, note: 'x'.repeat(81) }).errors.note).toBeTruthy();
  });

  it('reports every problem at once, not just the first', () => {
    const result = validateEntry({ type: 'spending', amount: '', category: '', date: '' });
    expect(result.valid).toBe(false);
    expect(Object.keys(result.errors).sort()).toEqual(['amount', 'category', 'date']);
  });

  it('categoriesFor returns sensible lists per type', () => {
    expect(categoriesFor('income')).toContain('Salary');
    expect(categoriesFor('spending')).toContain('Food');
    expect(categoriesFor('spending')).not.toContain('Salary');
  });
});
