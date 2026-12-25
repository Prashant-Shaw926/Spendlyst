import {
  addDays,
  daysBetween,
  inRange,
  MONTHS,
  periodRange,
  WEEKDAYS,
  type Period,
  type Range,
} from './dates';
import type {
  Account,
  Budget,
  Category,
  Goal,
  Money,
  Transaction,
} from './models';
import { formatPercent, percentOf, sumMoney } from './money';

/** Effect of one transaction on one account. */
export function accountEffect(t: Transaction, accountId: string): Money {
  if (t.type === 'transfer') {
    if (t.accountId === accountId) {
      return -t.amount;
    }
    return t.toAccountId === accountId ? t.amount : 0;
  }
  if (t.accountId !== accountId) {
    return 0;
  }
  return t.type === 'income' ? t.amount : -t.amount;
}

/** Balance after every transaction dated up to `asOf`. */
export function accountBalance(
  account: Account,
  transactions: Transaction[],
  asOf?: Date,
): Money {
  const limit = asOf?.getTime() ?? Infinity;
  return transactions.reduce(
    (total, t) =>
      new Date(t.date).getTime() <= limit
        ? total + accountEffect(t, account.id)
        : total,
    account.openingBalance,
  );
}

export const totalBalance = (
  accounts: Account[],
  transactions: Transaction[],
  asOf?: Date,
): Money => sumMoney(accounts, a => accountBalance(a, transactions, asOf));

export const transactionsIn = (transactions: Transaction[], range: Range) =>
  transactions.filter(t => inRange(t.date, range));

export interface Totals {
  income: Money;
  expense: Money;
  net: Money;
  /** Share of income not spent; 0 without income, negative when overspent. */
  savingsRate: number;
}

/** Transfers are deliberately excluded. */
export function totals(transactions: Transaction[]): Totals {
  const income = sumMoney(transactions, t => (t.type === 'income' ? t.amount : 0));
  const expense = sumMoney(transactions, t => (t.type === 'expense' ? t.amount : 0));
  const net = income - expense;
  return { income, expense, net, savingsRate: percentOf(net, income) };
}

/**
 * The current period up to now, and the same number of days of the previous one,
 * so a half-finished month is not compared with a whole one.
 */
export function comparableRanges(period: Period, now: Date, offset = 0) {
  const current = periodRange(period, now, offset);
  const previous = periodRange(period, now, offset - 1);
  if (offset !== 0) {
    return { current, previous };
  }
  const elapsed = daysBetween(current.start, now) + 1;
  const cut = addDays(previous.start, elapsed);
  return {
    current: { start: current.start, end: addDays(current.start, elapsed) },
    previous: {
      start: previous.start,
      end: cut < previous.end ? cut : previous.end,
    },
  };
}

export interface CategorySpend {
  categoryId: string;
  amount: Money;
  count: number;
  percent: number;
}

export function spendByCategory(
  transactions: Transaction[],
  type: 'income' | 'expense' = 'expense',
): CategorySpend[] {
  const groups = new Map<string, { amount: Money; count: number }>();
  for (const t of transactions) {
    if (t.type !== type || !t.categoryId) {
      continue;
    }
    const group = groups.get(t.categoryId) ?? { amount: 0, count: 0 };
    group.amount += t.amount;
    group.count += 1;
    groups.set(t.categoryId, group);
  }
  const total = sumMoney([...groups.values()], g => g.amount);
  return [...groups]
    .map(([categoryId, g]) => ({ categoryId, ...g, percent: percentOf(g.amount, total) }))
    .sort((a, b) => b.amount - a.amount);
}

export interface Bucket {
  label: string;
  income: Money;
  expense: Money;
}

/** Chart buckets: days of a week, weeks of a month, months of a quarter or year. */
export function buckets(
  transactions: Transaction[],
  period: Period,
  range: Range,
): Bucket[] {
  const slices: { label: string; range: Range }[] = [];
  let cursor = range.start;
  while (cursor < range.end) {
    let end: Date;
    let label: string;
    if (period === 'week') {
      end = addDays(cursor, 1);
      label = WEEKDAYS[cursor.getDay()];
    } else if (period === 'month') {
      const next = addDays(cursor, 7);
      end = next < range.end ? next : range.end;
      label = `${cursor.getDate()}–${addDays(end, -1).getDate()}`;
    } else {
      end = new Date(cursor.getFullYear(), cursor.getMonth() + 1, 1);
      label = MONTHS[cursor.getMonth()];
    }
    slices.push({ label, range: { start: cursor, end } });
    cursor = end;
  }
  return slices.map(slice => {
    const { income, expense } = totals(transactionsIn(transactions, slice.range));
    return { label: slice.label, income, expense };
  });
}

export type BudgetStatus = 'normal' | 'warning' | 'exceeded';
export const WARNING_PERCENT = 80;

export interface BudgetUsage {
  budget: Budget;
  spent: Money;
  remaining: Money;
  percent: number;
  status: BudgetStatus;
}

export function budgetUsage(
  budget: Budget,
  monthTransactions: Transaction[],
): BudgetUsage {
  const spent = sumMoney(monthTransactions, t =>
    t.type === 'expense' &&
    (budget.categoryId === null || t.categoryId === budget.categoryId)
      ? t.amount
      : 0,
  );
  const percent = percentOf(spent, budget.limit);
  return {
    budget,
    spent,
    remaining: budget.limit - spent,
    percent,
    status:
      spent > budget.limit
        ? 'exceeded'
        : percent >= WARNING_PERCENT
        ? 'warning'
        : 'normal',
  };
}

export function goalProgress(goal: Goal, now = new Date()) {
  const saved = sumMoney(goal.contributions, c => c.amount);
  const remaining = Math.max(0, goal.target - saved);
  const [year, month] = goal.targetDate.split('-').map(Number);
  const monthsLeft = Math.max(
    1,
    (year - now.getFullYear()) * 12 + (month - 1 - now.getMonth()),
  );
  return {
    saved,
    remaining,
    percent: percentOf(saved, goal.target),
    complete: saved >= goal.target,
    monthlyNeeded: Math.ceil(remaining / monthsLeft),
  };
}

export interface Insight {
  id: string;
  tone: 'positive' | 'negative' | 'neutral';
  text: string;
}

export function insights(
  data: { transactions: Transaction[]; categories: Category[]; budgets: Budget[] },
  now: Date,
  money: (value: Money) => string,
): Insight[] {
  const result: Insight[] = [];
  const { current, previous } = comparableRanges('month', now);
  const thisMonth = transactionsIn(data.transactions, current);
  const lastMonth = transactionsIn(data.transactions, previous);
  const name = (id: string) => data.categories.find(c => c.id === id)?.name ?? 'Other';

  const before = new Map(spendByCategory(lastMonth).map(s => [s.categoryId, s.amount]));
  const movers = spendByCategory(thisMonth)
    .filter(s => before.has(s.categoryId))
    .map(s => ({
      ...s,
      change: percentOf(s.amount - before.get(s.categoryId)!, before.get(s.categoryId)!),
      diff: s.amount - before.get(s.categoryId)!,
    }))
    .sort((a, b) => Math.abs(b.diff) - Math.abs(a.diff));
  if (movers[0] && movers[0].diff !== 0) {
    const up = movers[0].diff > 0;
    result.push({
      id: 'mover',
      tone: up ? 'negative' : 'positive',
      text: `${name(movers[0].categoryId)} spending is ${up ? 'up' : 'down'} ${formatPercent(Math.abs(movers[0].change))} on the same days last month.`,
    });
  }

  if (lastMonth.length > 0) {
    const delta = totals(thisMonth).net - totals(lastMonth).net;
    if (delta !== 0) {
      result.push({
        id: 'savings',
        tone: delta > 0 ? 'positive' : 'negative',
        text: `You have saved ${money(Math.abs(delta))} ${
          delta > 0 ? 'more' : 'less'
        } than by this day last month.`,
      });
    }
  }

  const overall = data.budgets.find(b => b.categoryId === null);
  if (overall) {
    const usage = budgetUsage(overall, thisMonth);
    result.push({
      id: 'budget',
      tone: usage.status === 'normal' ? 'neutral' : 'negative',
      text: `You have used ${formatPercent(usage.percent)} of your monthly budget.`,
    });
  }

  const top = spendByCategory(thisMonth)[0];
  if (top) {
    result.push({
      id: 'top',
      tone: 'neutral',
      text: `${name(top.categoryId)} is your largest expense this month at ${money(top.amount)}.`,
    });
  }
  return result;
}
