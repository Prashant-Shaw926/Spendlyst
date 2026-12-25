/** Converts what a user typed into the first Spendlyst release (float amounts). */
import { toDayKey } from '../domain/dates';
import type { FinanceData, Goal, Transaction } from '../domain/models';
import { FALLBACK_CATEGORY } from './categories';

export const LEGACY_STORAGE_KEY = 'spendlyst-store';

// Ids created by the user carried a timestamp; bundled sample ids did not.
const USER_ID = /^(txn|goal)_\d{10,}_/;

interface LegacyState {
  transactionsById?: Record<string, { id: string; title: string; notes?: string; category: string; amount: number; type: 'income' | 'expense'; occurredAt: string }>;
  goalsById?: Record<string, { id: string; title: string; targetAmount: number; savedAmount: number; deadline: string; createdAt?: string }>;
}

export function importLegacy(raw: string | undefined, data: FinanceData, now: Date): FinanceData {
  if (!raw) {
    return data;
  }
  let state: LegacyState;
  try {
    state = JSON.parse(raw)?.state ?? {};
  } catch {
    return data;
  }
  const account = data.accounts.find(a => a.type === 'cash') ?? data.accounts[0];
  const stamp = now.toISOString();

  const transactions: Transaction[] = Object.values(state.transactionsById ?? {})
    .filter(t => USER_ID.test(t.id) && Number.isFinite(t.amount) && !Number.isNaN(Date.parse(t.occurredAt)))
    .map(t => ({
      id: t.id,
      type: t.type,
      amount: Math.round(Math.abs(t.amount) * 100),
      title: t.title,
      merchant: '',
      description: '',
      notes: t.notes ?? '',
      tags: ['imported'],
      categoryId:
        data.categories.find(c => c.kind === t.type && c.name.toLowerCase() === t.category.toLowerCase())?.id ??
        FALLBACK_CATEGORY[t.type],
      accountId: account.id,
      toAccountId: null,
      date: t.occurredAt,
      recurringKey: null,
      createdAt: stamp,
      updatedAt: stamp,
    }));

  const goals: Goal[] = Object.values(state.goalsById ?? {})
    .filter(g => USER_ID.test(g.id) && Number.isFinite(g.targetAmount))
    .map(g => ({
      id: g.id,
      name: g.title,
      icon: 'target',
      color: '#635BFF',
      target: Math.round(g.targetAmount * 100),
      targetDate: toDayKey(Number.isNaN(Date.parse(g.deadline)) ? now : new Date(g.deadline)),
      contributions: g.savedAmount > 0 ? [{ id: `${g.id}-c1`, amount: Math.round(g.savedAmount * 100), date: stamp }] : [],
      createdAt: g.createdAt ?? stamp,
    }));

  return {
    ...data,
    transactions: [...data.transactions, ...transactions],
    goals: [...data.goals, ...goals],
  };
}
