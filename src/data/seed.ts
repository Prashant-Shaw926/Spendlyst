import { addDays, addMonths, startOfDay, toDayKey } from '../domain/dates';
import type {
  Account,
  Budget,
  CategoryKind,
  FinanceData,
  Frequency,
  Goal,
  Recurring,
  Transaction,
} from '../domain/models';
import { DEFAULT_CATEGORIES } from './categories';

/** Seeded generator so the sample data is identical on every run. */
function mulberry32(seed: number) {
  let a = seed;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const HISTORY_MONTHS = 9;
const rupees = (value: number) => Math.round(value * 100);

interface Spend {
  title: string;
  merchant: string;
  categoryId: string;
  accountId: string;
  min: number;
  max: number;
  /** Times per month. */
  count: number;
}

const HDFC = 'acc-hdfc';
const SBI = 'acc-sbi';
const CASH = 'acc-cash';
const CARD = 'acc-icici';

const VARIABLE: Spend[] = [
  { title: 'Dinner order', merchant: 'Swiggy', categoryId: 'cat-food', accountId: CARD, min: 220, max: 640, count: 6 },
  { title: 'Lunch order', merchant: 'Zomato', categoryId: 'cat-food', accountId: HDFC, min: 180, max: 480, count: 5 },
  { title: 'Chai and snacks', merchant: 'Chai Point', categoryId: 'cat-food', accountId: CASH, min: 60, max: 180, count: 8 },
  { title: 'Weekly groceries', merchant: 'BigBasket', categoryId: 'cat-groceries', accountId: HDFC, min: 900, max: 1900, count: 4 },
  { title: 'Cab ride', merchant: 'Uber', categoryId: 'cat-transport', accountId: CARD, min: 180, max: 520, count: 4 },
  { title: 'Bike ride', merchant: 'Rapido', categoryId: 'cat-transport', accountId: CASH, min: 60, max: 160, count: 8 },
  { title: 'Online order', merchant: 'Amazon', categoryId: 'cat-shopping', accountId: CARD, min: 400, max: 3200, count: 2 },
  { title: 'Clothing', merchant: 'Flipkart', categoryId: 'cat-shopping', accountId: CARD, min: 700, max: 2400, count: 1 },
  { title: 'Movie tickets', merchant: 'BookMyShow', categoryId: 'cat-entertainment', accountId: HDFC, min: 350, max: 900, count: 1 },
  { title: 'Pharmacy', merchant: 'Apollo Pharmacy', categoryId: 'cat-health', accountId: HDFC, min: 250, max: 1400, count: 1 },
];

interface Fixed {
  name: string;
  merchant: string;
  kind: CategoryKind;
  categoryId: string;
  accountId: string;
  day: number;
  amount: number;
  frequency: Frequency;
}

const FIXED: Fixed[] = [
  { name: 'Monthly Salary', merchant: 'Acme Technologies', kind: 'income', categoryId: 'cat-salary', accountId: HDFC, day: 1, amount: 92000, frequency: 'monthly' },
  { name: 'House Rent', merchant: 'Landlord', kind: 'expense', categoryId: 'cat-rent', accountId: HDFC, day: 3, amount: 22000, frequency: 'monthly' },
  { name: 'Index Fund SIP', merchant: 'Groww', kind: 'expense', categoryId: 'cat-investments', accountId: HDFC, day: 7, amount: 8000, frequency: 'monthly' },
  { name: 'Electricity Bill', merchant: 'BESCOM', kind: 'expense', categoryId: 'cat-bills', accountId: HDFC, day: 12, amount: 1840, frequency: 'monthly' },
  { name: 'Internet', merchant: 'ACT Fibernet', kind: 'expense', categoryId: 'cat-bills', accountId: HDFC, day: 15, amount: 999, frequency: 'monthly' },
  { name: 'Netflix', merchant: 'Netflix', kind: 'expense', categoryId: 'cat-entertainment', accountId: CARD, day: 18, amount: 649, frequency: 'monthly' },
  { name: 'Spotify', merchant: 'Spotify', kind: 'expense', categoryId: 'cat-entertainment', accountId: CARD, day: 22, amount: 119, frequency: 'monthly' },
];

export function buildSeedData(now: Date): FinanceData {
  const random = mulberry32(20240501);
  const today = startOfDay(now);
  const firstMonth = new Date(today.getFullYear(), today.getMonth() - (HISTORY_MONTHS - 1), 1);
  const createdAt = firstMonth.toISOString();
  const transactions: Transaction[] = [];
  let serial = 0;

  const at = (month: Date, day: number, hour: number) =>
    new Date(month.getFullYear(), month.getMonth(), day, hour, Math.floor(random() * 60));

  const add = (date: Date, entry: Partial<Transaction> & Pick<Transaction, 'type' | 'amount' | 'title' | 'accountId'>) => {
    serial += 1;
    // Consume the id and random numbers even for future entries, to stay stable.
    if (date.getTime() > now.getTime()) {
      return;
    }
    transactions.push({
      id: `txn-seed-${serial}`,
      merchant: '',
      description: '',
      notes: '',
      tags: [],
      categoryId: null,
      toAccountId: null,
      recurringKey: null,
      date: date.toISOString(),
      createdAt: date.toISOString(),
      updatedAt: date.toISOString(),
      ...entry,
    });
  };

  let cardDue = 0;
  for (let index = 0; index < HISTORY_MONTHS; index += 1) {
    const month = addMonths(firstMonth, index);
    const days = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate();
    const before = transactions.length;

    for (const bill of FIXED) {
      add(at(month, bill.day, 9), {
        type: bill.kind,
        amount: rupees(bill.amount),
        title: bill.name,
        merchant: bill.merchant,
        categoryId: bill.categoryId,
        accountId: bill.accountId,
      });
    }
    for (const spend of VARIABLE) {
      for (let n = 0; n < spend.count; n += 1) {
        // Spread across the month so every week has activity.
        const day = 1 + Math.floor(((n + random()) / spend.count) * days);
        add(at(month, Math.min(day, days), 10 + Math.floor(random() * 12)), {
          type: 'expense',
          amount: rupees(Math.round(spend.min + random() * (spend.max - spend.min))),
          title: spend.title,
          merchant: spend.merchant,
          categoryId: spend.categoryId,
          accountId: spend.accountId,
        });
      }
    }
    if (index % 3 === 1) {
      add(at(month, 20, 16), { type: 'income', amount: rupees(14500), title: 'Freelance project', merchant: 'Studio Nine', categoryId: 'cat-freelance', accountId: SBI, tags: ['side-work'] });
    }
    if (index % 4 === 2) {
      add(at(month, 9, 11), { type: 'expense', amount: rupees(2450), title: 'Train tickets', merchant: 'IRCTC', categoryId: 'cat-travel', accountId: HDFC, tags: ['trip'] });
      add(at(month, 14, 20), { type: 'expense', amount: rupees(1299), title: 'Online course', merchant: 'Udemy', categoryId: 'cat-education', accountId: HDFC });
    }
    add(at(month, 2, 18), { type: 'transfer', amount: rupees(10000), title: 'Move to savings', accountId: HDFC, toAccountId: SBI });
    add(at(month, 4, 19), { type: 'transfer', amount: rupees(3000), title: 'ATM withdrawal', accountId: HDFC, toAccountId: CASH });
    if (cardDue > 0) {
      add(at(month, 5, 8), { type: 'transfer', amount: cardDue, title: 'Credit card bill', accountId: HDFC, toAccountId: CARD });
    }
    cardDue = transactions
      .slice(before)
      .filter(t => t.type === 'expense' && t.accountId === CARD)
      .reduce((sum, t) => sum + t.amount, 0);
  }

  const account = (id: string, name: string, type: Account['type'], opening: number, institution: string, color: string): Account => ({
    id, name, type, openingBalance: rupees(opening), institution, color, createdAt,
  });

  const nextOn = (day: number) => {
    const thisMonth = new Date(today.getFullYear(), today.getMonth(), day);
    return toDayKey(thisMonth > today ? thisMonth : addMonths(thisMonth, 1));
  };

  const recurring: Recurring[] = [
    ...FIXED.map((bill, index) => ({
      id: `rec-${index + 1}`,
      name: bill.name,
      type: bill.kind,
      amount: rupees(bill.amount),
      categoryId: bill.categoryId,
      accountId: bill.accountId,
      frequency: bill.frequency,
      anchor: nextOn(bill.day),
      processed: 0,
      active: true,
    })),
    {
      id: 'rec-insurance', name: 'Health Insurance', type: 'expense', amount: rupees(14800),
      categoryId: 'cat-health', accountId: SBI, frequency: 'yearly',
      anchor: toDayKey(addDays(today, 45)), processed: 0, active: true,
    },
  ];

  const budget = (categoryId: string | null, limit: number): Budget => ({
    id: `bud-${categoryId ?? 'overall'}`, categoryId, limit: rupees(limit),
  });

  const goal = (id: string, name: string, icon: string, color: string, target: number, monthsAway: number, monthly: number, months: number): Goal => ({
    id, name, icon, color, target: rupees(target),
    targetDate: toDayKey(addMonths(today, monthsAway)),
    contributions: Array.from({ length: months }, (_, i) => ({
      id: `${id}-c${i + 1}`,
      amount: rupees(monthly),
      date: addMonths(today, i - months + 1).toISOString(),
    })),
    createdAt,
  });

  return {
    accounts: [
      account(HDFC, 'HDFC Savings', 'savings', 64000, 'HDFC Bank', '#635BFF'),
      account(SBI, 'SBI Savings', 'savings', 125000, 'State Bank of India', '#4285E8'),
      account(CASH, 'Cash Wallet', 'cash', 4200, '', '#16A36A'),
      account(CARD, 'ICICI Credit Card', 'credit', 0, 'ICICI Bank', '#E9783B'),
    ],
    categories: DEFAULT_CATEGORIES,
    transactions,
    budgets: [
      budget(null, 65000),
      budget('cat-food', 7500),
      budget('cat-groceries', 7000),
      budget('cat-shopping', 6000),
      budget('cat-transport', 3000),
      budget('cat-entertainment', 2000),
      budget('cat-bills', 3500),
      budget('cat-health', 2500),
      budget('cat-education', 2000),
      budget('cat-travel', 3000),
    ],
    goals: [
      goal('goal-emergency', 'Emergency Fund', 'shield', '#635BFF', 300000, 14, 10000, 9),
      goal('goal-laptop', 'New Laptop', 'laptop', '#4285E8', 120000, 6, 9000, 7),
      goal('goal-vacation', 'Vacation', 'plane', '#E9783B', 80000, 8, 6000, 5),
      goal('goal-phone', 'New Phone', 'phone', '#16A36A', 45000, 1, 9000, 5),
    ],
    recurring,
  };
}

export function buildEmptyData(now: Date): FinanceData {
  return {
    accounts: [
      { id: 'acc-cash', name: 'Cash Wallet', type: 'cash', openingBalance: 0, institution: '', color: '#16A36A', createdAt: now.toISOString() },
    ],
    categories: DEFAULT_CATEGORIES,
    transactions: [],
    budgets: [],
    goals: [],
    recurring: [],
  };
}
