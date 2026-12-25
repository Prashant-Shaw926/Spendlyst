import { buildSeedData } from '../src/data/seed';
import { importLegacy } from '../src/data/legacy';
import { repository } from '../src/data/repository';
import { accountBalance, totalBalance } from '../src/domain/finance';
import { nextDue } from '../src/domain/recurrence';
import { STORAGE_KEY, useStore } from '../src/store/useStore';

const PROFILE = { name: 'Test', email: 't@example.com', avatar: '' };
const state = () => useStore.getState();
const balanceOf = (id: string) => accountBalance(state().accounts.find(a => a.id === id)!, state().transactions);

beforeEach(() => {
  state().eraseEverything();
  state().start('demo', true, PROFILE);
});

describe('seed data', () => {
  // Several run dates, including month ends and the first of a month.
  const dates = [new Date(2026, 0, 1, 8), new Date(2026, 1, 28, 23), new Date(2026, 4, 17, 12), new Date(2026, 11, 31, 23)];

  it.each(dates)('is consistent when first run on %s', now => {
    const data = buildSeedData(now);
    expect(buildSeedData(now)).toEqual(data);
    const ids = data.transactions.map(t => t.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const t of data.transactions) {
      expect(new Date(t.date).getTime()).toBeLessThanOrEqual(now.getTime());
      expect(data.accounts.some(a => a.id === t.accountId)).toBe(true);
      expect(t.type === 'transfer' || data.categories.some(c => c.id === t.categoryId)).toBe(true);
    }
    for (const account of data.accounts) {
      const balance = accountBalance(account, data.transactions);
      if (account.type !== 'credit') {
        expect(balance).toBeGreaterThan(0);
      } else {
        expect(balance).toBeLessThanOrEqual(0);
      }
    }
  });

  it('schedules only future occurrences', () => {
    const now = new Date(2026, 4, 17, 12);
    for (const item of buildSeedData(now).recurring) {
      expect(nextDue(item) > '2026-05-17').toBe(true);
    }
  });
});

describe('store', () => {
  const input = { type: 'expense' as const, amount: 12345, title: ' Lunch ', merchant: '', description: '', notes: '', tags: [], categoryId: 'cat-food', accountId: 'acc-hdfc', toAccountId: null, date: new Date().toISOString() };

  it('updates balances on add, edit and delete', () => {
    const start = balanceOf('acc-hdfc');
    const id = state().saveTransaction(input);
    expect(balanceOf('acc-hdfc')).toBe(start - 12345);
    state().saveTransaction({ ...input, id, amount: 5000 });
    expect(balanceOf('acc-hdfc')).toBe(start - 5000);
    expect(state().transactions.find(t => t.id === id)?.title).toBe('Lunch');
    state().deleteTransaction(id);
    expect(balanceOf('acc-hdfc')).toBe(start);
  });

  it('keeps net worth unchanged by a transfer', () => {
    const before = totalBalance(state().accounts, state().transactions);
    state().saveTransaction({ ...input, type: 'transfer', toAccountId: 'acc-cash' });
    expect(totalBalance(state().accounts, state().transactions)).toBe(before);
  });

  it('records a recurring item once per due date', () => {
    const item = state().recurring[0];
    const count = state().transactions.length;
    state().recordRecurring(item.id);
    expect(state().transactions).toHaveLength(count + 1);
    expect(nextDue(state().recurring[0])).not.toBe(nextDue(item));
    // A schedule wound back to an already recorded date does not duplicate it.
    state().saveRecurring({ ...state().recurring[0], frequency: 'weekly' });
    state().saveRecurring({ ...state().recurring[0], frequency: item.frequency });
    state().recordRecurring(item.id);
    expect(state().transactions).toHaveLength(count + 1);
  });

  it('does nothing when recording a paused schedule', () => {
    const item = state().recurring[0];
    state().saveRecurring({ ...item, active: false });
    const count = state().transactions.length;
    state().recordRecurring(item.id);
    expect(state().transactions).toHaveLength(count);
  });

  it('protects used accounts and reassigns deleted categories', () => {
    expect(state().deleteAccount('acc-hdfc')).toMatch(/transactions/);
    state().deleteCategory('cat-food');
    expect(state().transactions.some(t => t.categoryId === 'cat-food')).toBe(false);
    expect(state().budgets.some(b => b.categoryId === 'cat-food')).toBe(false);
    state().deleteCategory('cat-other');
    expect(state().categories.some(c => c.id === 'cat-other')).toBe(true);
  });

  it('allows one budget per category', () => {
    state().saveBudget({ categoryId: 'cat-food', limit: 100 });
    expect(state().budgets.filter(b => b.categoryId === 'cat-food')).toHaveLength(1);
  });

  it('does not bring deleted records back', () => {
    [...state().goals].forEach(g => state().deleteGoal(g.id));
    state().signOut();
    state().resume();
    expect(state().goals).toHaveLength(0);
  });

  it('persists to storage', () => {
    state().updatePreferences({ theme: 'dark' });
    const saved = JSON.parse(repository.getItem(STORAGE_KEY)!).state;
    expect(saved.preferences.theme).toBe('dark');
    expect(saved.transactions.length).toBe(state().transactions.length);
  });
});

describe('legacy import', () => {
  it('keeps only what the user typed and converts to paise', () => {
    const raw = JSON.stringify({ state: { transactionsById: {
      txn_1: { id: 'txn_1', title: 'Sample', category: 'Rent', amount: 1, type: 'expense', occurredAt: '2026-01-01T00:00:00Z' },
      txn_1700000000000_abc: { id: 'txn_1700000000000_abc', title: 'Mine', category: 'Food', amount: 12.34, type: 'expense', occurredAt: '2026-01-01T00:00:00Z' },
    } } });
    const data = buildSeedData(new Date());
    const added = importLegacy(raw, data, new Date()).transactions.slice(data.transactions.length);
    expect(added).toHaveLength(1);
    expect(added[0].amount).toBe(1234);
    expect(importLegacy('not json', data, new Date())).toBe(data);
  });
});
