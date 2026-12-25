import { Share } from 'react-native';
import { transactionsToCsv } from '../domain/csv';
import type { FinanceData } from '../domain/models';

/** Shares the CSV as text through the system share sheet. */
export async function exportTransactions(data: FinanceData) {
  await Share.share({ title: 'Spendlyst transactions.csv', message: transactionsToCsv(data) });
}
