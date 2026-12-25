import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { importLegacy, LEGACY_STORAGE_KEY } from '../data/legacy';
import { repository } from '../data/repository';
import { buildEmptyData, buildSeedData } from '../data/seed';
import { fromDayKey } from '../domain/dates';
import type {
  Account,
  Budget,
  Category,
  FinanceData,
  Goal,
  Money,
  Preferences,
  Profile,
  Recurring,
  Transaction,
} from '../domain/models';
import { isRecorded, nextDue, recurringKey } from '../domain/recurrence';
import { createId } from './ids';
import { accountDeletionBlock, removeCategory } from './integrity';

export type SessionMode = 'demo' | 'local';
/** A record to save: without an id it is created, with one it replaces. */
export type Draft<T extends { id: string }, K extends keyof T = never> = Omit<T, 'id' | K> & { id?: string };
export type TransactionInput = Draft<Transaction, 'createdAt' | 'updatedAt' | 'recurringKey'>;

interface State extends FinanceData {
  onboarded: boolean;
  session: { active: boolean; mode: SessionMode | null };
  profile: Profile;
  preferences: Preferences;
}

interface Actions {
  completeOnboarding(): void;
  /** Loads a fresh dataset and signs in. */
  start(mode: SessionMode, withSamples: boolean, profile: Profile): void;
  resume(): void;
  signOut(): void;
  eraseEverything(): void;
  updateProfile(patch: Partial<Profile>): void;
  updatePreferences(patch: Partial<Preferences>): void;

  saveTransaction(input: TransactionInput): string;
  deleteTransaction(id: string): void;
  saveAccount(input: Draft<Account, 'createdAt'>): void;
  deleteAccount(id: string): string | null;
  saveCategory(input: Draft<Category>): void;
  deleteCategory(id: string): void;
  saveBudget(input: Draft<Budget>): void;
  deleteBudget(id: string): void;
  saveGoal(input: Draft<Goal, 'createdAt' | 'contributions'>): string;
  deleteGoal(id: string): void;
  addContribution(goalId: string, amount: Money): void;
  saveRecurring(input: Draft<Recurring, 'processed'>): void;
  deleteRecurring(id: string): void;
  /** Creates the transaction for the next due date. */
  recordRecurring(id: string): void;
  skipRecurring(id: string): void;
}

export type AppState = State & Actions;

const EMPTY_PROFILE: Profile = { name: '', email: '', avatar: '' };
const DEFAULT_PREFERENCES: Preferences = {
  currency: 'INR',
  theme: 'system',
  hideBalances: false,
  budgetAlerts: true,
  billReminders: false,
};

const initialState = (): State => ({
  accounts: [],
  categories: [],
  transactions: [],
  budgets: [],
  goals: [],
  recurring: [],
  onboarded: false,
  session: { active: false, mode: null },
  profile: EMPTY_PROFILE,
  preferences: DEFAULT_PREFERENCES,
});

function upsert<T extends { id: string }>(items: T[], item: T): T[] {
  return items.some(i => i.id === item.id)
    ? items.map(i => (i.id === item.id ? item : i))
    : [...items, item];
}

const without = <T extends { id: string }>(items: T[], id: string) => items.filter(i => i.id !== id);

export const STORAGE_KEY = 'spendlyst-v2';

export const useStore = create<AppState>()(
  persist(
    (set, get) => ({
      ...initialState(),

      completeOnboarding: () => set({ onboarded: true }),

      start(mode, withSamples, profile) {
        const now = new Date();
        const data = withSamples ? buildSeedData(now) : buildEmptyData(now);
        const legacy = repository.getItem(LEGACY_STORAGE_KEY) ?? undefined;
        set({ ...importLegacy(legacy, data, now), profile, session: { active: true, mode } });
        repository.removeItem(LEGACY_STORAGE_KEY);
      },
      resume: () => set(s => ({ session: { ...s.session, active: true } })),
      signOut: () => set(s => ({ session: { ...s.session, active: false } })),
      eraseEverything() {
        repository.removeItem(LEGACY_STORAGE_KEY);
        set(s => ({ ...initialState(), onboarded: s.onboarded }));
      },
      updateProfile: patch => set(s => ({ profile: { ...s.profile, ...patch } })),
      updatePreferences: patch => set(s => ({ preferences: { ...s.preferences, ...patch } })),

      saveTransaction(input) {
        const existing = get().transactions.find(t => t.id === input.id);
        const stamp = new Date().toISOString();
        const id = existing?.id ?? createId('txn');
        const transfer = input.type === 'transfer';
        set(s => ({
          transactions: upsert(s.transactions, {
            ...input,
            id,
            title: input.title.trim(),
            categoryId: transfer ? null : input.categoryId,
            toAccountId: transfer ? input.toAccountId : null,
            recurringKey: existing?.recurringKey ?? null,
            createdAt: existing?.createdAt ?? stamp,
            updatedAt: stamp,
          }),
        }));
        return id;
      },
      deleteTransaction: id => set(s => ({ transactions: without(s.transactions, id) })),

      saveAccount: input =>
        set(s => ({
          accounts: upsert(s.accounts, {
            ...input,
            id: input.id ?? createId('acc'),
            createdAt: s.accounts.find(a => a.id === input.id)?.createdAt ?? new Date().toISOString(),
          }),
        })),
      deleteAccount(id) {
        const block = accountDeletionBlock(get(), id);
        if (!block) {
          set(s => ({ accounts: without(s.accounts, id) }));
        }
        return block;
      },

      saveCategory: input =>
        set(s => ({ categories: upsert(s.categories, { ...input, id: input.id ?? createId('cat') }) })),
      deleteCategory: id => set(s => removeCategory(s, id)),

      saveBudget: input =>
        set(s => {
          // One budget per category, so saving a duplicate replaces it.
          const rest = s.budgets.filter(b => b.categoryId !== input.categoryId || b.id === input.id);
          return { budgets: upsert(rest, { ...input, id: input.id ?? createId('bud') }) };
        }),
      deleteBudget: id => set(s => ({ budgets: without(s.budgets, id) })),

      saveGoal(input) {
        const existing = get().goals.find(g => g.id === input.id);
        const id = existing?.id ?? createId('goal');
        set(s => ({
          goals: upsert(s.goals, {
            ...input,
            id,
            contributions: existing?.contributions ?? [],
            createdAt: existing?.createdAt ?? new Date().toISOString(),
          }),
        }));
        return id;
      },
      deleteGoal: id => set(s => ({ goals: without(s.goals, id) })),
      addContribution: (goalId, amount) =>
        set(s => ({
          goals: s.goals.map(g =>
            g.id === goalId
              ? { ...g, contributions: [...g.contributions, { id: createId('con'), amount, date: new Date().toISOString() }] }
              : g,
          ),
        })),

      saveRecurring: input =>
        set(s => {
          const existing = s.recurring.find(r => r.id === input.id);
          // A new schedule or first due date restarts the count.
          const restart = !existing || existing.anchor !== input.anchor || existing.frequency !== input.frequency;
          return {
            recurring: upsert(s.recurring, {
              ...input,
              id: input.id ?? createId('rec'),
              processed: restart ? 0 : existing.processed,
            }),
          };
        }),
      deleteRecurring: id => set(s => ({ recurring: without(s.recurring, id) })),
      recordRecurring(id) {
        const item = get().recurring.find(r => r.id === id);
        if (!item || !item.active) {
          return;
        }
        if (!isRecorded(item, get().transactions)) {
          const now = new Date();
          const due = fromDayKey(nextDue(item));
          due.setHours(9);
          const date = (due > now ? now : due).toISOString();
          const transaction: Transaction = {
            id: createId('txn'),
            type: item.type,
            amount: item.amount,
            title: item.name,
            merchant: '',
            description: '',
            notes: '',
            tags: ['recurring'],
            categoryId: item.categoryId,
            accountId: item.accountId,
            toAccountId: null,
            date,
            recurringKey: recurringKey(item),
            createdAt: now.toISOString(),
            updatedAt: now.toISOString(),
          };
          set(s => ({ transactions: [...s.transactions, transaction] }));
        }
        get().skipRecurring(id);
      },
      skipRecurring: id =>
        set(s => ({
          recurring: s.recurring.map(r => (r.id === id ? { ...r, processed: r.processed + 1 } : r)),
        })),
    }),
    {
      name: STORAGE_KEY,
      version: 1,
      storage: createJSONStorage(() => repository),
    },
  ),
);
