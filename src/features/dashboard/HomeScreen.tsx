import { useNavigation } from '@react-navigation/native';
import { ScrollView, StyleSheet, View } from 'react-native';
import { IncomeExpenseChart } from '../../components/charts/Charts';
import { Button, IconButton } from '../../components/ui/Button';
import { Card, EmptyState, ListRow, Screen, SectionHeader } from '../../components/ui/Layout';
import { ProgressBar } from '../../components/ui/Progress';
import { Text } from '../../components/ui/Text';
import { MONTHS, periodRange } from '../../domain/dates';
import { budgetUsage, comparableRanges, insights, spendByCategory, totalBalance, totals, transactionsIn, type Bucket } from '../../domain/finance';
import { percentChange, formatPercent } from '../../domain/money';
import { queryTransactions, EMPTY_FILTER } from '../../domain/query';
import { useMoney } from '../../hooks/useMoney';
import { useStore } from '../../store/useStore';
import { space } from '../../theme/tokens';
import { useTheme } from '../../theme/useTheme';
import { AccountCard } from '../accounts/AccountCard';
import { buildAlerts } from '../notifications/alerts';
import { GoalCard } from '../savings/GoalCard';
import { TransactionItem } from '../transactions/TransactionItem';

const HISTORY = 6;

function Change({ current, previous, goodWhenUp }: { current: number; previous: number; goodWhenUp: boolean }) {
  const change = percentChange(current, previous);
  if (change === null) {
    return (
      <Text variant="caption" style={styles.heroMuted}>
        No earlier data
      </Text>
    );
  }
  const good = change === 0 || change > 0 === goodWhenUp;
  return (
    <Text variant="caption" style={good ? styles.good : styles.bad}>
      {change > 0 ? '▲ ' : change < 0 ? '▼ ' : ''}
      {formatPercent(Math.abs(change))} vs last month
    </Text>
  );
}

export function HomeScreen() {
  const navigation = useNavigation();
  const { colors } = useTheme();
  const money = useMoney();
  const state = useStore();
  const { accounts, transactions, categories, budgets, goals, profile, preferences } = state;

  const now = new Date();
  const ranges = comparableRanges('month', now);
  const month = totals(transactionsIn(transactions, ranges.current));
  const previous = totals(transactionsIn(transactions, ranges.previous));
  const monthAll = transactionsIn(transactions, periodRange('month', now));
  const balance = totalBalance(accounts, transactions, now);
  const trend: Bucket[] = Array.from({ length: HISTORY }, (_, i) => {
    const range = periodRange('month', now, i - HISTORY + 1);
    const { income, expense } = totals(transactionsIn(transactions, range));
    return { label: MONTHS[range.start.getMonth()], income, expense };
  });
  const overall = budgets.find(b => b.categoryId === null);
  const usage = overall ? budgetUsage(overall, monthAll) : null;
  const top = spendByCategory(monthAll).slice(0, 4);
  const recent = queryTransactions(transactions, categories, EMPTY_FILTER).slice(0, 5);
  const tips = insights({ transactions, categories, budgets }, now, v => money(v, { decimals: false }));
  const alerts = buildAlerts(state, preferences, money, now);
  const hour = now.getHours();

  return (
    <Screen
      tab
      title={profile.name ? `Hi, ${profile.name.split(' ')[0]}` : 'Home'}
      subtitle={hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening'}
      actions={<IconButton icon="bell" label={`Notifications, ${alerts.length} ${alerts.length === 1 ? 'alert' : 'alerts'}`} badge={alerts.length > 0} onPress={() => navigation.navigate('Notifications')} />}
    >
      <View style={[styles.hero, { backgroundColor: colors.hero }]}>
        <View style={styles.between}>
          <Text variant="label" style={styles.heroMuted}>
            Total balance
          </Text>
          <IconButton
            icon={preferences.hideBalances ? 'eyeOff' : 'eye'}
            label={preferences.hideBalances ? 'Show amounts' : 'Hide amounts'}
            color="#FFFFFF"
            onPress={() => state.updatePreferences({ hideBalances: !preferences.hideBalances })}
          />
        </View>
        <Text variant="display" style={styles.white} numberOfLines={1} adjustsFontSizeToFit>
          {money(balance)}
        </Text>
        <View style={styles.heroRow}>
          {(
            [
              ['Income', month.income, previous.income, true],
              ['Expenses', month.expense, previous.expense, false],
            ] as const
          ).map(([label, value, before, up]) => (
            <View key={label} style={styles.flex}>
              <Text variant="caption" style={styles.heroMuted}>
                {label} this month
              </Text>
              <Text variant="value" style={styles.white} numberOfLines={1} adjustsFontSizeToFit>
                {money(value)}
              </Text>
              <Change current={value} previous={before} goodWhenUp={up} />
            </View>
          ))}
        </View>
        <View style={styles.savings}>
          <Text variant="label" style={styles.heroMuted}>
            Saved this month
          </Text>
          <Text variant="value" style={month.net < 0 ? styles.bad : styles.good} numberOfLines={1}>
            {money(month.net)}
            {month.income > 0 ? `  ·  ${formatPercent(month.savingsRate)}` : ''}
          </Text>
        </View>
      </View>

      {tips.length > 0 ? (
        <Card>
          {tips.slice(0, 3).map(tip => (
            <View key={tip.id} style={styles.tip}>
              <View style={[styles.dot, { backgroundColor: tip.tone === 'positive' ? colors.incomeChart : tip.tone === 'negative' ? colors.expenseChart : colors.primary }]} />
              <Text variant="label" style={styles.flex}>
                {tip.text}
              </Text>
            </View>
          ))}
        </Card>
      ) : null}

      <SectionHeader title="Accounts" action="Manage" onAction={() => navigation.navigate('Accounts')} />
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.bleed} contentContainerStyle={styles.carousel}>
        {accounts.map(account => (
          <AccountCard key={account.id} account={account} compact onPress={() => navigation.navigate('AccountDetail', { id: account.id })} />
        ))}
      </ScrollView>

      <SectionHeader title="Monthly budget" action="Budgets" onAction={() => navigation.navigate('Tabs', { screen: 'Budgets' })} />
      {usage ? (
        <Card onPress={() => navigation.navigate('BudgetDetail', { id: usage.budget.id })} label="Monthly budget details">
          <View style={styles.between}>
            <Text variant="valueLarge">{money(usage.spent)}</Text>
            <Text variant="caption" tone="textSecondary">
              of {money(usage.budget.limit)}
            </Text>
          </View>
          <ProgressBar percent={usage.percent} label="Monthly budget used" color={usage.status === 'exceeded' ? colors.expenseChart : usage.status === 'warning' ? colors.warningFill : undefined} />
          <Text variant="label" tone={usage.remaining < 0 ? 'expense' : 'textSecondary'}>
            {usage.remaining < 0 ? `${money(-usage.remaining)} over budget` : `${money(usage.remaining)} left · ${formatPercent(usage.percent)} used`}
          </Text>
        </Card>
      ) : (
        <Card>
          <Text tone="textSecondary">Set a monthly limit to see how much you have left to spend.</Text>
          <Button label="Create budget" variant="secondary" onPress={() => navigation.navigate('BudgetForm')} />
        </Card>
      )}

      {top.length > 0 ? (
        <>
          <SectionHeader title="Top spending" action="Analytics" onAction={() => navigation.navigate('Tabs', { screen: 'Analytics' })} />
          <Card>
            {top.map(item => {
              const category = categories.find(c => c.id === item.categoryId);
              return (
                <ListRow
                  key={item.categoryId}
                  icon={category?.icon}
                  color={category?.color}
                  title={category?.name ?? 'Other'}
                  subtitle={`${item.percent}% of this month`}
                  value={money(item.amount)}
                  onPress={() => navigation.navigate('CategoryDetail', { categoryId: item.categoryId })}
                />
              );
            })}
          </Card>
        </>
      ) : null}

      <SectionHeader title="Income vs expenses" />
      <Card>
        {trend.some(t => t.income || t.expense) ? (
          <IncomeExpenseChart data={trend} currency={preferences.currency} hidden={preferences.hideBalances} />
        ) : (
          <EmptyState icon="chart" title="Nothing to chart yet" message="Your monthly comparison appears after your first transaction." />
        )}
      </Card>

      <SectionHeader title="Recent transactions" action="See all" onAction={() => navigation.navigate('Tabs', { screen: 'Transactions' })} />
      <Card>
        {recent.length ? (
          recent.map(t => <TransactionItem key={t.id} transaction={t} showDate />)
        ) : (
          <EmptyState icon="list" title="No transactions yet" message="Add your first one with the + button." />
        )}
      </Card>

      <SectionHeader title="Savings goals" action="All goals" onAction={() => navigation.navigate('Goals')} />
      {goals.length ? (
        goals.slice(0, 2).map(goal => <GoalCard key={goal.id} goal={goal} />)
      ) : (
        <Card>
          <Text tone="textSecondary">Name something you are saving for and track it here.</Text>
          <Button label="Create goal" variant="secondary" onPress={() => navigation.navigate('GoalForm')} />
        </Card>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  hero: { borderRadius: 20, padding: space.xl, gap: space.sm },
  between: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  heroRow: { flexDirection: 'row', gap: space.lg, marginTop: space.md },
  savings: { flexDirection: 'row', justifyContent: 'space-between', borderTopWidth: 1, borderColor: 'rgba(255,255,255,0.12)', paddingTop: space.md, marginTop: space.sm },
  white: { color: '#FFFFFF' },
  heroMuted: { color: '#A6AEC4' },
  good: { color: '#4ADBA0' },
  bad: { color: '#FF9AA0' },
  flex: { flex: 1 },
  tip: { flexDirection: 'row', alignItems: 'flex-start', gap: space.md },
  dot: { width: 8, height: 8, borderRadius: 4, marginTop: 5 },
  bleed: { marginHorizontal: -space.xl },
  carousel: { paddingHorizontal: space.xl, gap: space.md },
});
