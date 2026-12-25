import { addDays, addMonths, fromDayKey, toDayKey } from './dates';
import type { DayKey, Frequency, Recurring, Transaction } from './models';

const STEP: Record<Frequency, { days?: number; months?: number }> = {
  daily: { days: 1 },
  weekly: { days: 7 },
  monthly: { months: 1 },
  quarterly: { months: 3 },
  yearly: { months: 12 },
};

export function occurrence(anchor: DayKey, frequency: Frequency, index: number): DayKey {
  const { days, months } = STEP[frequency];
  const start = fromDayKey(anchor);
  return toDayKey(
    days ? addDays(start, days * index) : addMonths(start, (months ?? 1) * index),
  );
}

export const nextDue = (item: Recurring): DayKey =>
  occurrence(item.anchor, item.frequency, item.processed);

export const recurringKey = (item: Recurring) => `${item.id}:${nextDue(item)}`;

/** Average cost per month, for totals across different frequencies. */
export function monthlyEquivalent({ amount, frequency }: Recurring): number {
  const perYear = { daily: 365, weekly: 52, monthly: 12, quarterly: 4, yearly: 1 };
  return Math.round((amount * perYear[frequency]) / 12);
}

/** Whether the next occurrence already exists as a transaction. */
export const isRecorded = (item: Recurring, transactions: Transaction[]) =>
  transactions.some(t => t.recurringKey === recurringKey(item));
