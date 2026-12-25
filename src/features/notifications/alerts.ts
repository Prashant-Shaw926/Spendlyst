import { daysBetween, formatDay, fromDayKey, periodRange } from '../../domain/dates';
import { formatPercent } from '../../domain/money';
import { budgetUsage, goalProgress, transactionsIn } from '../../domain/finance';
import type { FinanceData, Money, Preferences } from '../../domain/models';
import { nextDue } from '../../domain/recurrence';

export interface Alert {
  id: string;
  icon: string;
  tone: 'expense' | 'warning' | 'income';
  title: string;
  message: string;
  target: 'Recurring' | 'Goals' | 'Budgets';
}

const DUE_SOON_DAYS = 3;

/** Alerts are worked out from current data, so they never go stale. */
export function buildAlerts(data: FinanceData, preferences: Preferences, money: (v: Money) => string, now = new Date()): Alert[] {
  const alerts: Alert[] = [];
  for (const item of data.recurring) {
    const due = nextDue(item);
    const days = daysBetween(now, fromDayKey(due));
    if (item.active && days <= DUE_SOON_DAYS) {
      alerts.push({
        id: `due-${item.id}`,
        icon: 'repeat',
        tone: days < 0 ? 'expense' : 'warning',
        title: days < 0 ? `${item.name} is overdue` : days === 0 ? `${item.name} is due today` : `${item.name} is due soon`,
        message: `${money(item.amount)} · ${formatDay(due)}`,
        target: 'Recurring',
      });
    }
  }
  if (preferences.budgetAlerts) {
    const month = transactionsIn(data.transactions, periodRange('month', now));
    for (const budget of data.budgets) {
      const usage = budgetUsage(budget, month);
      if (usage.status !== 'normal') {
        const name = data.categories.find(c => c.id === budget.categoryId)?.name ?? 'Monthly';
        alerts.push({
          id: `budget-${budget.id}`,
          icon: 'alert',
          tone: usage.status === 'exceeded' ? 'expense' : 'warning',
          title: usage.status === 'exceeded' ? `${name} budget exceeded` : `${name} budget at ${formatPercent(usage.percent)}`,
          message: `${money(usage.spent)} of ${money(budget.limit)} used`,
          target: 'Budgets',
        });
      }
    }
  }
  for (const goal of data.goals) {
    if (goalProgress(goal, now).complete) {
      alerts.push({ id: `goal-${goal.id}`, icon: 'check', tone: 'income', title: `${goal.name} reached`, message: `You saved the full ${money(goal.target)}.`, target: 'Goals' });
    }
  }
  return alerts;
}
