// summarise.test.js — unit tests for the money maths.
// Run with: npm test   (Vitest)
//
// These tests are the proof the brief asks for: the calculations
// live in their own function and every number is checked.

import { describe, it, expect } from 'vitest';
import { summarise } from './summarise.js';

// Fixed example data, December 2026 (+ one November entry that
// must never leak into December's numbers).
const entries = [
  { id: '1', type: 'income', amount: 1500, category: 'Salary', date: '2026-12-01', note: 'December salary' },
  { id: '2', type: 'income', amount: 200.5, category: 'Freelance', date: '2026-12-10', note: 'Logo job' },
  { id: '3', type: 'spending', amount: 120.25, category: 'Food', date: '2026-12-03', note: 'Market' },
  { id: '4', type: 'spending', amount: 79.75, category: 'Food', date: '2026-12-15', note: 'Groceries' },
  { id: '5', type: 'spending', amount: 60, category: 'Transport', date: '2026-12-05', note: 'Taxi' },
  { id: '6', type: 'spending', amount: 40, category: 'Data', date: '2026-12-20', note: 'Internet' },
  { id: '7', type: 'income', amount: 999, category: 'Salary', date: '2026-11-01', note: 'November salary' },
];

describe('summarise(entries, month)', () => {
  it('totals income, spending and balance for the month', () => {
    const result = summarise(entries, '2026-12');
    expect(result.totalIncome).toBe(1700.5); // 1500 + 200.50
    expect(result.totalSpending).toBe(300); // 120.25 + 79.75 + 60 + 40
    expect(result.balance).toBe(1400.5);
  });

  it('excludes entries from other months', () => {
    const december = summarise(entries, '2026-12');
    expect(december.entries.map((e) => e.id)).not.toContain('7');

    const november = summarise(entries, '2026-11');
    expect(november.totalIncome).toBe(999);
    expect(november.totalSpending).toBe(0);
    expect(november.balance).toBe(999);
  });

  it('groups spending by category, biggest first, with percentages', () => {
    const { byCategory } = summarise(entries, '2026-12');
    expect(byCategory).toEqual([
      { category: 'Food', total: 200, percentage: 66.7 },
      { category: 'Transport', total: 60, percentage: 20 },
      { category: 'Data', total: 40, percentage: 13.3 },
    ]);
  });

  it('counts income, spending and total entries', () => {
    expect(summarise(entries, '2026-12').counts).toEqual({
      income: 2,
      spending: 4,
      total: 6,
    });
  });

  it('returns this month\'s entries newest first', () => {
    const dates = summarise(entries, '2026-12').entries.map((e) => e.date);
    expect(dates).toEqual([
      '2026-12-20',
      '2026-12-15',
      '2026-12-10',
      '2026-12-05',
      '2026-12-03',
      '2026-12-01',
    ]);
  });

  it('returns zeroes for an empty month', () => {
    const result = summarise(entries, '2027-01');
    expect(result.totalIncome).toBe(0);
    expect(result.totalSpending).toBe(0);
    expect(result.balance).toBe(0);
    expect(result.byCategory).toEqual([]);
    expect(result.counts).toEqual({ income: 0, spending: 0, total: 0 });
    expect(result.entries).toEqual([]);
  });

  it('handles an empty entries array', () => {
    const result = summarise([], '2026-12');
    expect(result.balance).toBe(0);
    expect(result.byCategory).toEqual([]);
  });

  it('allows a negative balance when spending beats income', () => {
    const result = summarise(
      [
        { id: 'a', type: 'income', amount: 100, category: 'Salary', date: '2026-12-01' },
        { id: 'b', type: 'spending', amount: 150.75, category: 'Rent', date: '2026-12-02' },
      ],
      '2026-12',
    );
    expect(result.balance).toBe(-50.75);
  });

  it('adds money in cents, so float errors never appear', () => {
    const result = summarise(
      [
        { id: 'a', type: 'spending', amount: 0.1, category: 'Food', date: '2026-12-01' },
        { id: 'b', type: 'spending', amount: 0.2, category: 'Food', date: '2026-12-02' },
        { id: 'c', type: 'spending', amount: 19.99, category: 'Data', date: '2026-12-03' },
        { id: 'd', type: 'spending', amount: 0.01, category: 'Data', date: '2026-12-04' },
      ],
      '2026-12',
    );
    expect(result.totalSpending).toBe(20.3); // not 20.300000000000004
    expect(result.byCategory[0]).toEqual({ category: 'Data', total: 20, percentage: 98.5 });
  });

  it('ignores invalid entries instead of crashing', () => {
    const result = summarise(
      [
        { id: 'ok', type: 'income', amount: 500, category: 'Salary', date: '2026-12-01' },
        { id: 'bad1', type: 'gift', amount: 1000, category: 'Other', date: '2026-12-01' },
        { id: 'bad2', type: 'spending', amount: -50, category: 'Food', date: '2026-12-01' },
        { id: 'bad3', type: 'spending', amount: 0, category: 'Food', date: '2026-12-01' },
        { id: 'bad4', type: 'spending', amount: Number.NaN, category: 'Food', date: '2026-12-01' },
        { id: 'bad5', type: 'spending', amount: 30, category: 'Food', date: 'not-a-date' },
        null,
        'nonsense',
      ],
      '2026-12',
    );
    expect(result.totalIncome).toBe(500);
    expect(result.totalSpending).toBe(0);
    expect(result.counts.total).toBe(1);
  });

  it('puts spending with no category under "Other"', () => {
    const result = summarise(
      [
        { id: 'a', type: 'spending', amount: 25, category: '', date: '2026-12-01' },
        { id: 'b', type: 'spending', amount: 25, date: '2026-12-02' },
      ],
      '2026-12',
    );
    expect(result.byCategory).toEqual([
      { category: 'Other', total: 50, percentage: 100 },
    ]);
  });

  it('throws a clear error for a malformed month', () => {
    expect(() => summarise(entries, 'December 2026')).toThrow(TypeError);
    expect(() => summarise(entries, '2026-13')).toThrow(TypeError);
    expect(() => summarise(entries, '')).toThrow(TypeError);
  });

  it('does not mutate the input array', () => {
    const copy = [...entries];
    summarise(entries, '2026-12');
    expect(entries).toEqual(copy);
  });
});
