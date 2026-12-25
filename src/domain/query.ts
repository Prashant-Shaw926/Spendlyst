import { inRange, type Range } from './dates';
import type { Category, Transaction, TransactionType } from './models';

export type SortKey = 'newest' | 'oldest' | 'highest' | 'lowest';

export interface TransactionFilter {
  type: TransactionType | 'all';
  search: string;
  categoryId: string | null;
  accountId: string | null;
  range: Range | null;
  sort: SortKey;
}

export const EMPTY_FILTER: TransactionFilter = {
  type: 'all',
  search: '',
  categoryId: null,
  accountId: null,
  range: null,
  sort: 'newest',
};

const time = (t: Transaction) => new Date(t.date).getTime();

const COMPARE: Record<SortKey, (a: Transaction, b: Transaction) => number> = {
  newest: (a, b) => time(b) - time(a),
  oldest: (a, b) => time(a) - time(b),
  highest: (a, b) => b.amount - a.amount || time(b) - time(a),
  lowest: (a, b) => a.amount - b.amount || time(b) - time(a),
};

export function queryTransactions(
  transactions: Transaction[],
  categories: Category[],
  filter: TransactionFilter,
): Transaction[] {
  const needle = filter.search.trim().toLowerCase();
  const names = new Map(categories.map(c => [c.id, c.name]));
  return transactions
    .filter(t => {
      if (filter.type !== 'all' && t.type !== filter.type) {
        return false;
      }
      if (filter.categoryId && t.categoryId !== filter.categoryId) {
        return false;
      }
      if (
        filter.accountId &&
        t.accountId !== filter.accountId &&
        t.toAccountId !== filter.accountId
      ) {
        return false;
      }
      if (filter.range && !inRange(t.date, filter.range)) {
        return false;
      }
      return (
        !needle ||
        [t.title, t.merchant, t.notes, t.description, names.get(t.categoryId ?? '') ?? '', ...t.tags]
          .some(text => text.toLowerCase().includes(needle))
      );
    })
    .sort(COMPARE[filter.sort]);
}
