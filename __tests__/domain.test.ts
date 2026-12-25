import { comparableRanges, accountBalance, budgetUsage, buckets, goalProgress, spendByCategory, totals } from '../src/domain/finance';
import { periodRange, toDayKey } from '../src/domain/dates';
import { formatCompact, formatMoney, formatPercent, parseMoney, toInput, percentChange } from '../src/domain/money';
import { occurrence } from '../src/domain/recurrence';
import { EMPTY_FILTER, queryTransactions } from '../src/domain/query';
import { transactionsToCsv } from '../src/domain/csv';
import { validateTransaction } from '../src/domain/validation';
import type { Account, Transaction } from '../src/domain/models';

const account = (id: string, openingBalance = 0): Account => ({ id, name: id, type: 'savings', openingBalance, institution: '', color: '#000', createdAt: '' });
const tx = (patch: Partial<Transaction>): Transaction => ({
  id: 't', type: 'expense', amount: 100, title: 'x', merchant: '', description: '', notes: '', tags: [],
  categoryId: 'food', accountId: 'a', toAccountId: null, date: new Date(2026, 4, 10, 12).toISOString(),
  recurringKey: null, createdAt: '', updatedAt: '', ...patch,
});

describe('money', () => {
  it('parses to exact paise', () => {
    expect(parseMoney('0.29')).toBe(29);
    expect(parseMoney('1,25,000')).toBe(12500000);
    expect(parseMoney('.5')).toBe(50);
    expect(parseMoney('-10', true)).toBe(-1000);
  });
  it('rejects bad input', () => {
    for (const bad of ['', '.', 'abc', '1.234', '-5', '1e9', '9999999999999']) {
      expect(parseMoney(bad)).toBeNull();
    }
  });
  it('round-trips through the input format', () => {
    for (const value of [1, 29, 100, 150050, -99]) {
      expect(parseMoney(toInput(value), true)).toBe(value);
    }
  });
  it('uses Indian grouping for rupees only', () => {
    expect(formatMoney(12500000)).toBe('₹1,25,000.00');
    expect(formatMoney(1234567890)).toBe('₹1,23,45,678.90');
    expect(formatMoney(-99)).toBe('−₹0.99');
    expect(formatMoney(12500000, 'USD')).toBe('$125,000.00');
    expect(formatCompact(12500000)).toBe('₹1.3L');
  });
  it('has no percentage without a previous value', () => {
    expect(percentChange(5, 0)).toBeNull();
    expect(percentChange(112, 100)).toBe(12);
  });
});

describe('balances and totals', () => {
  const list = [
    tx({ id: '1', type: 'income', amount: 1000 }),
    tx({ id: '2', amount: 300 }),
    tx({ id: '3', type: 'transfer', amount: 200, toAccountId: 'b', categoryId: null }),
  ];
  it('moves transfers between accounts', () => {
    expect(accountBalance(account('a', 50), list)).toBe(550);
    expect(accountBalance(account('b'), list)).toBe(200);
  });
  it('never counts transfers as income or expense', () => {
    expect(totals(list)).toEqual({ income: 1000, expense: 300, net: 700, savingsRate: 70 });
    expect(spendByCategory(list)).toEqual([{ categoryId: 'food', amount: 300, count: 1, percent: 100 }]);
  });
  it('handles no data', () => {
    expect(totals([]).savingsRate).toBe(0);
  });
});

describe('budgets and goals', () => {
  const budget = { id: 'b', categoryId: 'food', limit: 1000 };
  it('classifies usage', () => {
    expect(budgetUsage(budget, [tx({ amount: 500 })]).status).toBe('normal');
    expect(budgetUsage(budget, [tx({ amount: 800 })]).status).toBe('warning');
    expect(budgetUsage(budget, [tx({ amount: 1000 })]).status).toBe('warning');
    expect(budgetUsage(budget, [tx({ amount: 1001 })])).toMatchObject({ status: 'exceeded', remaining: -1 });
  });
  it('tracks contributions and withdrawals', () => {
    const goal = { id: 'g', name: 'g', icon: '', color: '', target: 1000, targetDate: '2026-12-01', createdAt: '', contributions: [{ id: '1', amount: 600, date: '' }, { id: '2', amount: -100, date: '' }] };
    expect(goalProgress(goal, new Date(2026, 6, 1))).toMatchObject({ saved: 500, percent: 50, monthlyNeeded: 100, complete: false });
  });
});

describe('periods and recurrence', () => {
  it('starts months at midnight and weeks on Monday', () => {
    expect(periodRange('month', new Date(2026, 4, 1, 0, 0)).start).toEqual(new Date(2026, 4, 1));
    expect(toDayKey(periodRange('week', new Date(2026, 4, 10)).start)).toBe('2026-05-04');
  });
  it('compares the same number of elapsed days', () => {
    const { previous } = comparableRanges('month', new Date(2026, 4, 10));
    expect(toDayKey(previous.end)).toBe('2026-04-11');
    // 31 March against February stops at the end of February.
    expect(toDayKey(comparableRanges('month', new Date(2026, 2, 31)).previous.end)).toBe('2026-03-01');
  });
  it('buckets cover the whole period once', () => {
    const range = periodRange('month', new Date(2026, 4, 10));
    const result = buckets([tx({ date: new Date(2026, 4, 31, 23).toISOString() })], 'month', range);
    expect(result.map(b => b.label)).toEqual(['1–7', '8–14', '15–21', '22–28', '29–31']);
    expect(result[4].expense).toBe(100);
  });
  it('keeps the anchor day across short months', () => {
    expect([0, 1, 2].map(i => occurrence('2026-01-31', 'monthly', i))).toEqual(['2026-01-31', '2026-02-28', '2026-03-31']);
    expect(occurrence('2024-02-29', 'yearly', 1)).toBe('2025-02-28');
    expect(occurrence('2026-12-28', 'weekly', 1)).toBe('2027-01-04');
  });
});

describe('search, filters, export and validation', () => {
  const list = [tx({ id: '1', title: 'Dinner', merchant: 'Swiggy', amount: 500 }), tx({ id: '2', title: 'Cab', amount: 900, accountId: 'b', date: new Date(2026, 3, 1).toISOString() })];
  const ids = (patch: object) => queryTransactions(list, [], { ...EMPTY_FILTER, ...patch }).map(t => t.id);
  it('filters and sorts', () => {
    expect(ids({})).toEqual(['1', '2']);
    expect(ids({ sort: 'highest' })).toEqual(['2', '1']);
    expect(ids({ search: 'swig' })).toEqual(['1']);
    expect(ids({ accountId: 'b' })).toEqual(['2']);
    expect(ids({ range: periodRange('month', new Date(2026, 3, 5)) })).toEqual(['2']);
  });
  it('escapes CSV text and defuses formulas', () => {
    const csv = transactionsToCsv({ accounts: [], categories: [], budgets: [], goals: [], recurring: [], transactions: [tx({ title: '=HYPERLINK("x")', notes: 'a,b' })] });
    expect(csv).toContain('"\'=HYPERLINK(""x"")"');
    expect(csv).toContain('"a,b"');
  });
  it('requires the fields that matter per type', () => {
    const base = { amount: '10', title: 't', accountId: 'a', categoryId: null, toAccountId: null };
    expect(validateTransaction({ ...base, type: 'expense' })).toHaveProperty('category');
    expect(validateTransaction({ ...base, type: 'transfer', toAccountId: 'a' })).toHaveProperty('toAccount');
    expect(validateTransaction({ ...base, type: 'transfer', toAccountId: 'b' })).toEqual({});
  });
});

describe('formatPercent', () => {
  it('caps runaway ratios in both directions', () => {
    expect(formatPercent(81)).toBe('81%');
    expect(formatPercent(-40)).toBe('−40%');
    expect(formatPercent(20000000)).toBe('999%+');
    expect(formatPercent(-9999999900)).toBe('−999%+');
  });
});
