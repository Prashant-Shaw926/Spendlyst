import { toDayKey } from './dates';
import type { FinanceData } from './models';
import { toInput } from './money';

function cell(value: string): string {
  // A leading =, +, - or @ would be run as a formula by spreadsheet apps.
  const safe = /^[=+\-@\t\r]/.test(value) ? `'${value}` : value;
  return /[",\n\r]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe;
}

export function transactionsToCsv({ transactions, accounts, categories }: FinanceData): string {
  const account = new Map(accounts.map(a => [a.id, a.name]));
  const category = new Map(categories.map(c => [c.id, c.name]));
  const header = 'Date,Type,Title,Merchant,Category,Account,To account,Amount,Notes,Tags';
  const rows = [...transactions]
    .sort((a, b) => b.date.localeCompare(a.date))
    .map(t =>
      [
        toDayKey(new Date(t.date)),
        t.type,
        cell(t.title),
        cell(t.merchant),
        cell(category.get(t.categoryId ?? '') ?? ''),
        cell(account.get(t.accountId) ?? ''),
        cell(account.get(t.toAccountId ?? '') ?? ''),
        toInput(t.amount),
        cell(t.notes),
        cell(t.tags.join('; ')),
      ].join(','),
    );
  return [header, ...rows].join('\n');
}
