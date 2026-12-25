import type { ScreenProps } from '../../app/routes';
import { SpendTrendChart } from '../../components/charts/Charts';
import { Card, EmptyState, Screen, SectionHeader } from '../../components/ui/Layout';
import { Text } from '../../components/ui/Text';
import { MONTHS, periodRange } from '../../domain/dates';
import { sumMoney } from '../../domain/money';
import { EMPTY_FILTER, queryTransactions } from '../../domain/query';
import { useMoney } from '../../hooks/useMoney';
import { useStore } from '../../store/useStore';
import { TransactionItem } from '../transactions/TransactionItem';

export function CategoryDetailScreen({ route }: ScreenProps<'CategoryDetail'>) {
  const { transactions, categories, preferences } = useStore();
  const money = useMoney();
  const { categoryId } = route.params;
  const category = categories.find(c => c.id === categoryId);
  const all = queryTransactions(transactions, categories, { ...EMPTY_FILTER, categoryId });
  const months = Array.from({ length: 6 }, (_, i) => {
    const range = periodRange('month', new Date(), i - 5);
    const items = queryTransactions(all, categories, { ...EMPTY_FILTER, range });
    return { label: MONTHS[range.start.getMonth()], value: sumMoney(items, t => t.amount), items };
  });
  const thisMonth = months[months.length - 1];

  return (
    <Screen back title={category?.name ?? 'Category'}>
      <Card>
        <Text variant="label" tone="textSecondary">
          This month
        </Text>
        <Text variant="display" numberOfLines={1} adjustsFontSizeToFit>
          {money(thisMonth.value)}
        </Text>
        <Text variant="caption" tone="textSecondary">
          6-month average {money(Math.round(sumMoney(months, m => m.value) / months.length))}
        </Text>
        <SpendTrendChart data={months} currency={preferences.currency} hidden={preferences.hideBalances} />
      </Card>
      <SectionHeader title="Recent" />
      <Card>
        {all.length ? (
          all.slice(0, 20).map(t => <TransactionItem key={t.id} transaction={t} showDate />)
        ) : (
          <EmptyState icon="list" title="No transactions" message="Nothing recorded in this category yet." />
        )}
      </Card>
    </Screen>
  );
}
