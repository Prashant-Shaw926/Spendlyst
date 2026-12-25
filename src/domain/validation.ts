import type { TransactionType } from './models';
import { parseMoney } from './money';

export type Errors<K extends string> = Partial<Record<K, string>>;

export const hasErrors = (errors: object) => Object.keys(errors).length > 0;

export function amountError(text: string): string | undefined {
  const value = parseMoney(text);
  return value === null || value <= 0
    ? 'Enter an amount above zero, up to 100 crore, with at most 2 decimals.'
    : undefined;
}

export const requiredError = (text: string, label: string) =>
  text.trim() ? undefined : `Enter ${label}.`;

export const emailError = (email: string) =>
  /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()) ? undefined : 'Enter a valid email address.';

export const passwordError = (password: string) =>
  password.length >= 8 && /[A-Za-z]/.test(password) && /\d/.test(password)
    ? undefined
    : 'Use at least 8 characters with a letter and a number.';

export interface TransactionDraft {
  type: TransactionType;
  amount: string;
  title: string;
  categoryId: string | null;
  accountId: string | null;
  toAccountId: string | null;
}

export function validateTransaction(draft: TransactionDraft) {
  const errors: Errors<'amount' | 'title' | 'category' | 'account' | 'toAccount'> = {};
  const amount = amountError(draft.amount);
  const title = requiredError(draft.title, 'a title');
  if (amount) {
    errors.amount = amount;
  }
  if (title) {
    errors.title = title;
  }
  if (!draft.accountId) {
    errors.account = 'Choose an account.';
  }
  if (draft.type === 'transfer') {
    if (!draft.toAccountId) {
      errors.toAccount = 'Choose where the money goes.';
    } else if (draft.toAccountId === draft.accountId) {
      errors.toAccount = 'Choose a different account.';
    }
  } else if (!draft.categoryId) {
    errors.category = 'Choose a category.';
  }
  return errors;
}
