import type { CurrencyCode, Money } from './models';

/** Largest accepted entry: 100 crore. Keeps totals well inside safe integers. */
export const MAX_AMOUNT: Money = 100_00_00_000 * 100;

export const CURRENCIES: Record<CurrencyCode, { symbol: string; name: string }> = {
  INR: { symbol: '₹', name: 'Indian Rupee' },
  USD: { symbol: '$', name: 'US Dollar' },
  EUR: { symbol: '€', name: 'Euro' },
  GBP: { symbol: '£', name: 'British Pound' },
  AED: { symbol: 'AED ', name: 'UAE Dirham' },
};

/** Parses user text into paise without float arithmetic. Returns null if invalid. */
export function parseMoney(input: string, allowNegative = false): Money | null {
  const match = /^(-)?(\d*)(?:\.(\d{0,2}))?$/.exec(input.replace(/[,\s]/g, ''));
  if (!match) {
    return null;
  }
  const [, sign, whole, fraction = ''] = match;
  if ((!whole && !fraction) || (sign && !allowNegative)) {
    return null;
  }
  const value = Number(whole || '0') * 100 + Number(fraction.padEnd(2, '0'));
  if (value > MAX_AMOUNT) {
    return null;
  }
  return sign && value !== 0 ? -value : value;
}

/** Text for an amount input, e.g. 150050 -> "1500.50". */
export function toInput(value: Money): string {
  const abs = Math.abs(value);
  const paise = abs % 100;
  const fraction = paise ? `.${String(paise).padStart(2, '0')}` : '';
  return `${value < 0 ? '-' : ''}${Math.floor(abs / 100)}${fraction}`;
}

function group(digits: string, currency: CurrencyCode): string {
  if (currency !== 'INR') {
    return digits.replace(/\B(?=(\d{3})+$)/g, ',');
  }
  // Indian grouping: last three digits, then pairs.
  const head = digits.slice(0, -3).replace(/\B(?=(\d{2})+$)/g, ',');
  return head ? `${head},${digits.slice(-3)}` : digits;
}

export function formatMoney(
  value: Money,
  currency: CurrencyCode = 'INR',
  { decimals = true, signed = false } = {},
): string {
  const abs = Math.abs(Math.round(value));
  const rounded = decimals ? abs : Math.round(abs / 100) * 100;
  const fraction = decimals ? `.${String(rounded % 100).padStart(2, '0')}` : '';
  const sign = value < 0 && rounded > 0 ? '−' : signed && value > 0 ? '+' : '';
  return `${sign}${CURRENCIES[currency].symbol}${group(
    String(Math.floor(rounded / 100)),
    currency,
  )}${fraction}`;
}

/** Short axis/legend form: ₹1.2L, ₹45K, $1.2M. */
export function formatCompact(value: Money, currency: CurrencyCode = 'INR'): string {
  const units = Math.abs(value) / 100;
  const steps: [number, string][] =
    currency === 'INR'
      ? [[1e7, 'Cr'], [1e5, 'L'], [1e3, 'K']]
      : [[1e9, 'B'], [1e6, 'M'], [1e3, 'K']];
  const step = steps.find(([size]) => units >= size);
  const text = step
    ? `${Number((units / step[0]).toFixed(1))}${step[1]}`
    : String(Math.round(units));
  return `${value < 0 ? '−' : ''}${CURRENCIES[currency].symbol}${text}`;
}

export const sumMoney = <T>(items: T[], pick: (item: T) => Money): Money =>
  items.reduce((total, item) => total + pick(item), 0);

export const percentOf = (part: number, whole: number): number =>
  whole > 0 ? Math.round((part / whole) * 100) : 0;

/** Null when there is nothing to compare against. */
export const percentChange = (current: number, previous: number): number | null =>
  previous === 0
    ? null
    : Math.round(((current - previous) / Math.abs(previous)) * 100);

const MAX_SHOWN_PERCENT = 999;

/** Keeps runaway ratios readable: 20000000 is shown as "999%+". */
export const formatPercent = (value: number): string =>
  Math.abs(value) > MAX_SHOWN_PERCENT
    ? `${value < 0 ? '−' : ''}${MAX_SHOWN_PERCENT}%+`
    : `${value < 0 ? '−' : ''}${Math.abs(value)}%`;
