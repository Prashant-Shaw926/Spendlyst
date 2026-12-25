import type { Category, CategoryKind } from '../domain/models';

const make = (
  id: string,
  name: string,
  kind: CategoryKind,
  icon: string,
  color: string,
): Category => ({ id, name, kind, icon, color });

/** Receive the records of deleted categories, so they cannot be removed. */
export const FALLBACK_CATEGORY: Record<CategoryKind, string> = {
  expense: 'cat-other',
  income: 'cat-other-income',
};

export const DEFAULT_CATEGORIES: Category[] = [
  make('cat-food', 'Food & Dining', 'expense', 'food', '#E9783B'),
  make('cat-groceries', 'Groceries', 'expense', 'basket', '#3BA55C'),
  make('cat-shopping', 'Shopping', 'expense', 'bag', '#C451B8'),
  make('cat-transport', 'Transportation', 'expense', 'car', '#4285E8'),
  make('cat-entertainment', 'Entertainment', 'expense', 'play', '#8B5CF6'),
  make('cat-bills', 'Bills & Utilities', 'expense', 'bolt', '#D99A1E'),
  make('cat-rent', 'Rent', 'expense', 'home', '#64748B'),
  make('cat-health', 'Health', 'expense', 'heart', '#E45D65'),
  make('cat-education', 'Education', 'expense', 'book', '#0E9AA7'),
  make('cat-travel', 'Travel', 'expense', 'plane', '#2563A8'),
  make('cat-investments', 'Investments', 'expense', 'trend', '#635BFF'),
  make('cat-other', 'Other', 'expense', 'dots', '#8A91A5'),
  make('cat-salary', 'Salary', 'income', 'wallet', '#16A36A'),
  make('cat-freelance', 'Freelance', 'income', 'briefcase', '#0E9AA7'),
  make('cat-returns', 'Investment Returns', 'income', 'trend', '#635BFF'),
  make('cat-other-income', 'Other Income', 'income', 'dots', '#8A91A5'),
];
