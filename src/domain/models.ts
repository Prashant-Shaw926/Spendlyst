/** Money is always an integer number of minor units (paise). */
export type Money = number;
/** Local calendar day, `YYYY-MM-DD`. */
export type DayKey = string;

export type AccountType = 'savings' | 'current' | 'cash' | 'credit' | 'other';
export type CategoryKind = 'income' | 'expense';
export type TransactionType = 'income' | 'expense' | 'transfer';
export type Frequency = 'daily' | 'weekly' | 'monthly' | 'quarterly' | 'yearly';
export type CurrencyCode = 'INR' | 'USD' | 'EUR' | 'GBP' | 'AED';
export type ThemePreference = 'system' | 'light' | 'dark';

export interface Account {
  id: string;
  name: string;
  type: AccountType;
  /** Negative for money already owed, e.g. on a credit card. */
  openingBalance: Money;
  institution: string;
  color: string;
  createdAt: string;
}

export interface Category {
  id: string;
  name: string;
  kind: CategoryKind;
  icon: string;
  color: string;
}

export interface Transaction {
  id: string;
  type: TransactionType;
  /** Always positive; `type` gives the direction. */
  amount: Money;
  title: string;
  merchant: string;
  description: string;
  notes: string;
  tags: string[];
  /** Null only for transfers. */
  categoryId: string | null;
  accountId: string;
  /** Destination account, transfers only. */
  toAccountId: string | null;
  date: string;
  /** `scheduleId:dueDay` when recorded from a recurring schedule. */
  recurringKey: string | null;
  createdAt: string;
  updatedAt: string;
}

/** A monthly limit. A null category means the overall monthly budget. */
export interface Budget {
  id: string;
  categoryId: string | null;
  limit: Money;
}

export interface Contribution {
  id: string;
  /** Negative for a withdrawal. */
  amount: Money;
  date: string;
}

export interface Goal {
  id: string;
  name: string;
  icon: string;
  color: string;
  target: Money;
  targetDate: DayKey;
  contributions: Contribution[];
  createdAt: string;
}

export interface Recurring {
  id: string;
  name: string;
  type: CategoryKind;
  amount: Money;
  categoryId: string;
  accountId: string;
  frequency: Frequency;
  /** First due day. Later due days are counted from it so month ends don't drift. */
  anchor: DayKey;
  /** Occurrences already recorded or skipped. */
  processed: number;
  active: boolean;
}

export interface Profile {
  name: string;
  email: string;
  /** `data:` URI, or empty. */
  avatar: string;
}

export interface Preferences {
  currency: CurrencyCode;
  theme: ThemePreference;
  hideBalances: boolean;
  budgetAlerts: boolean;
  billReminders: boolean;
}

export interface FinanceData {
  accounts: Account[];
  categories: Category[];
  transactions: Transaction[];
  budgets: Budget[];
  goals: Goal[];
  recurring: Recurring[];
}
