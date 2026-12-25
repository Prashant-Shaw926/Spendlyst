import { useNavigation } from '@react-navigation/native';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { DonutChart, IncomeExpenseChart, SpendTrendChart } from '../../components/charts/Charts';
import { IconButton } from '../../components/ui/Button';
import { Segmented } from '../../components/ui/Fields';
import { Card, EmptyState, ListRow, Screen, SectionHeader } from '../../components/ui/Layout';
import { Text } from '../../components/ui/Text';
import { periodLabel, periodRange, type Period } from '../../domain/dates';
import { buckets, comparableRanges, spendByCategory, totals, transactionsIn } from '../../domain/finance';
import { percentChange, formatPercent } from '../../domain/money';
import { useMoney } from '../../hooks/useMoney';
import { useStore } from '../../store/useStore';
import { space } from '../../theme/tokens';
import { useTheme } from '../../theme/useTheme';

const PREVIOUS: Record<Period, string> = { week: 'last week', month: 'last month', quarter: 'last quarter', year: 'last year' };
const TREND_POINTS = 6;

export function AnalyticsScreen() {
  const navigation = useNavigation();
  const { transactions, categories, preferences } = useStore();
  const money = useMoney();
  const { colors } = useTheme();
  const [period, setPeriod] = useState<Period>('month');
  const [offset, setOffset] = useState(0);

  const now = new Date();
  const range = periodRange(period, now, offset);
  const inPeriod = transactionsIn(transactions, range);
  const { current, previous } = comparableRanges(period, now, offset);
  const nowTotals = totals(transactionsIn(transactions, current));
  const before = totals(transactionsIn(transactions, previous));
  const summary = totals(inPeriod);
  const spend = spendByCategory(inPeriod);
  const category = (id: string) => categories.find(c => c.id === id);
  const data = buckets(transactions, period, range);

  const trend = Array.from({ length: TREND_POINTS }, (_, i) => {
    const r = periodRange(period, now, offset - TREND_POINTS + 1 + i);
    const label = periodLabel(period, r);
    return {
      label: period === 'week' ? `${r.start.getDate()}/${r.start.getMonth() + 1}` : period === 'month' ? label.slice(0, 3) : period === 'quarter' ? label.slice(0, 2) : label,
      value: totals(transactionsIn(transactions, r)).expense,
    };
  });

  const comparison = [
    ['Income', nowTotals.income, before.income, true],
    ['Expenses', nowTotals.expense, before.expense, false],
    ['Saved', nowTotals.net, before.net, true],
  ] as const;

  return (
    <Screen tab title="Analytics">
      <Segmented
        options={[
          { value: 'week', label: 'Weekly' },
          { value: 'month', label: 'Monthly' },
          { value: 'quarter', label: 'Quarterly' },
          { value: 'year', label: 'Yearly' },
        ]}
        value={period}
        onChange={next => {
          setPeriod(next);
          setOffset(0);
        }}
      />
      <View style={styles.nav}>
        <IconButton icon="chevronLeft" label="Previous period" onPress={() => setOffset(offset - 1)} />
        <Text variant="card">{periodLabel(period, range)}</Text>
        {offset < 0 ? <IconButton icon="chevron" label="Next period" onPress={() => setOffset(offset + 1)} /> : <View style={styles.spacer} />}
      </View>

      {inPeriod.length === 0 ? (
        <Card>
          <EmptyState icon="chart" title="No data for this period" message="Add transactions or pick another period to see your analysis." />
        </Card>
      ) : (
        <>
          <View style={styles.stats}>
            {(
              [
                ['Income', money(summary.income, { decimals: false }), 'income'],
                ['Expenses', money(summary.expense, { decimals: false }), 'expense'],
                ['Savings rate', summary.income > 0 ? formatPercent(summary.savingsRate) : '—', summary.savingsRate < 0 ? 'expense' : 'text'],
              ] as const
            ).map(([label, value, tone]) => (
              <Card key={label} style={styles.stat}>
                <Text variant="caption" tone="textSecondary">
                  {label}
                </Text>
                <Text variant="value" tone={tone} numberOfLines={1} adjustsFontSizeToFit>
                  {value}
                </Text>
              </Card>
            ))}
          </View>

          <SectionHeader title={period === 'week' ? 'Day by day' : period === 'month' ? 'Week by week' : 'Month by month'} />
          <Card>
            <IncomeExpenseChart key={`${period}${offset}`} data={data} currency={preferences.currency} hidden={preferences.hideBalances} />
          </Card>

          <SectionHeader title={`Compared with ${PREVIOUS[period]}`} />
          <Card>
            {offset === 0 ? (
              <Text variant="caption" tone="textMuted">
                Same number of days in each period.
              </Text>
            ) : null}
            {comparison.map(([label, value, prior, goodUp]) => {
              const change = percentChange(value, prior);
              const good = change === null || change === 0 || change > 0 === goodUp;
              return (
                <ListRow
                  key={label}
                  title={label}
                  subtitle={`Previously ${money(prior, { decimals: false })}`}
                  value={money(value, { decimals: false })}
                  detail={change === null ? 'No earlier data' : `${change > 0 ? '▲' : change < 0 ? '▼' : ''} ${formatPercent(Math.abs(change))} ${change === 0 ? '' : good ? 'better' : 'worse'}`}
                />
              );
            })}
          </Card>

          <SectionHeader title="Spending by category" />
          <Card>
            {spend.length === 0 ? (
              <Text tone="textSecondary" center>
                No expenses in this period.
              </Text>
            ) : (
              <>
                <DonutChart
                  data={spend.map(s => ({ value: s.amount, color: category(s.categoryId)?.color ?? colors.primary }))}
                  centerLabel="Spent"
                  centerValue={money(summary.expense, { decimals: false })}
                />
                {spend.map(item => (
                  <ListRow
                    key={item.categoryId}
                    icon={category(item.categoryId)?.icon}
                    color={category(item.categoryId)?.color}
                    title={category(item.categoryId)?.name ?? 'Other'}
                    subtitle={`${item.percent}% · ${item.count} transaction${item.count === 1 ? '' : 's'}`}
                    value={money(item.amount, { decimals: false })}
                    onPress={() => navigation.navigate('CategoryDetail', { categoryId: item.categoryId })}
                  />
                ))}
              </>
            )}
          </Card>
        </>
      )}

      {trend.some(t => t.value > 0) ? (
        <>
          <SectionHeader title="Spending trend" />
          <Card>
            <SpendTrendChart key={`${period}${offset}`} data={trend} currency={preferences.currency} hidden={preferences.hideBalances} />
          </Card>
        </>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  nav: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginVertical: -space.sm },
  spacer: { width: 44, height: 44 },
  stats: { flexDirection: 'row', gap: space.sm },
  stat: { flex: 1, padding: space.md, gap: space.xs },
});
