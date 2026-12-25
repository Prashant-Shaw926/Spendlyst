import type { DayKey } from './models';

export const MONTHS = [
  'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
  'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec',
];
export const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export type Period = 'week' | 'month' | 'quarter' | 'year';
/** `start` inclusive, `end` exclusive, both at local midnight. */
export interface Range {
  start: Date;
  end: Date;
}

const pad = (n: number) => String(n).padStart(2, '0');

export const toDayKey = (date: Date): DayKey =>
  `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;

export function fromDayKey(key: DayKey): Date {
  const [year, month, day] = key.split('-').map(Number);
  return new Date(year, month - 1, day);
}

export const startOfDay = (d: Date) =>
  new Date(d.getFullYear(), d.getMonth(), d.getDate());

export const addDays = (d: Date, n: number) =>
  new Date(d.getFullYear(), d.getMonth(), d.getDate() + n, d.getHours(), d.getMinutes());

/** Adds months, clamping to the last day (31 Jan + 1 month = 28/29 Feb). */
export function addMonths(d: Date, n: number): Date {
  const last = new Date(d.getFullYear(), d.getMonth() + n + 1, 0).getDate();
  return new Date(
    d.getFullYear(),
    d.getMonth() + n,
    Math.min(d.getDate(), last),
    d.getHours(),
    d.getMinutes(),
  );
}

export const daysBetween = (from: Date, to: Date) =>
  Math.round((startOfDay(to).getTime() - startOfDay(from).getTime()) / 86_400_000);

/** The calendar period containing `date`, shifted by `offset` periods. Weeks start Monday. */
export function periodRange(period: Period, date: Date, offset = 0): Range {
  const year = date.getFullYear();
  const month = date.getMonth();
  if (period === 'week') {
    const monday = addDays(startOfDay(date), -((date.getDay() + 6) % 7) + offset * 7);
    return { start: monday, end: addDays(monday, 7) };
  }
  if (period === 'month') {
    return {
      start: new Date(year, month + offset, 1),
      end: new Date(year, month + offset + 1, 1),
    };
  }
  if (period === 'quarter') {
    const first = month - (month % 3) + offset * 3;
    return { start: new Date(year, first, 1), end: new Date(year, first + 3, 1) };
  }
  return { start: new Date(year + offset, 0, 1), end: new Date(year + offset + 1, 0, 1) };
}

export function inRange(iso: string, { start, end }: Range): boolean {
  const time = new Date(iso).getTime();
  return time >= start.getTime() && time < end.getTime();
}

export const formatDate = (d: Date, withYear = true) =>
  `${d.getDate()} ${MONTHS[d.getMonth()]}${withYear ? ` ${d.getFullYear()}` : ''}`;

export const formatDay = (key: DayKey) => formatDate(fromDayKey(key));

export const formatMonth = (d: Date) => `${MONTHS[d.getMonth()]} ${d.getFullYear()}`;

export function formatTime(d: Date): string {
  const hours = d.getHours();
  return `${hours % 12 || 12}:${pad(d.getMinutes())} ${hours < 12 ? 'am' : 'pm'}`;
}

export function relativeDay(d: Date, now = new Date()): string {
  const diff = daysBetween(now, d);
  if (diff === 0) {
    return 'Today';
  }
  if (diff === -1) {
    return 'Yesterday';
  }
  if (diff === 1) {
    return 'Tomorrow';
  }
  return formatDate(d, d.getFullYear() !== now.getFullYear());
}

export function periodLabel(period: Period, { start, end }: Range): string {
  if (period === 'week') {
    return `${formatDate(start, false)} – ${formatDate(addDays(end, -1))}`;
  }
  if (period === 'month') {
    return formatMonth(start);
  }
  if (period === 'quarter') {
    return `Q${start.getMonth() / 3 + 1} ${start.getFullYear()}`;
  }
  return String(start.getFullYear());
}
