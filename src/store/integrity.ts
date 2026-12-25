/** Rules that keep references between records valid. */
import { FALLBACK_CATEGORY } from '../data/categories';
import type { FinanceData } from '../domain/models';

/** Why an account cannot be deleted, or null if it can. */
export function accountDeletionBlock(data: FinanceData, id: string): string | null {
  if (data.accounts.length <= 1) {
    return 'Spendlyst needs at least one account.';
  }
  const used = data.transactions.filter(t => t.accountId === id || t.toAccountId === id).length;
  if (used > 0) {
    return `This account has ${used} transaction${used === 1 ? '' : 's'}. Delete or move them first.`;
  }
  if (data.recurring.some(r => r.accountId === id)) {
    return 'A recurring item pays from this account. Change or delete it first.';
  }
  return null;
}

export function isProtectedCategory(id: string) {
  return Object.values(FALLBACK_CATEGORY).includes(id);
}

/** Moves records to the fallback category and drops the category's budget. */
export function removeCategory(data: FinanceData, id: string): Partial<FinanceData> {
  const category = data.categories.find(c => c.id === id);
  if (!category || isProtectedCategory(id)) {
    return {};
  }
  const fallback = FALLBACK_CATEGORY[category.kind];
  return {
    categories: data.categories.filter(c => c.id !== id),
    transactions: data.transactions.map(t => (t.categoryId === id ? { ...t, categoryId: fallback } : t)),
    recurring: data.recurring.map(r => (r.categoryId === id ? { ...r, categoryId: fallback } : r)),
    budgets: data.budgets.filter(b => b.categoryId !== id),
  };
}
