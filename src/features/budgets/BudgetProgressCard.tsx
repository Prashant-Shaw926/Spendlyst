import { StyleSheet, View } from 'react-native';
import { formatPercent } from '../../domain/money';
import { Card, IconTile } from '../../components/ui/Layout';
import { ProgressBar } from '../../components/ui/Progress';
import { Text } from '../../components/ui/Text';
import type { BudgetUsage } from '../../domain/finance';
import { useMoney } from '../../hooks/useMoney';
import { useStore } from '../../store/useStore';
import { space } from '../../theme/tokens';
import { useTheme } from '../../theme/useTheme';

export function useStatusStyle() {
  const { colors } = useTheme();
  return {
    normal: { color: colors.primary, tone: 'textSecondary' as const, label: 'On track' },
    warning: { color: colors.warningFill, tone: 'warning' as const, label: 'Near limit' },
    exceeded: { color: colors.expenseChart, tone: 'expense' as const, label: 'Over budget' },
  };
}

export function BudgetProgressCard({ usage, onPress }: { usage: BudgetUsage; onPress: () => void }) {
  const category = useStore(s => s.categories.find(c => c.id === usage.budget.categoryId));
  const money = useMoney();
  const style = useStatusStyle()[usage.status];
  const { colors } = useTheme();

  return (
    <Card onPress={onPress} label={`${category?.name ?? 'Monthly'} budget, ${formatPercent(usage.percent)} used`}>
      <View style={styles.head}>
        <IconTile icon={category?.icon ?? 'pie'} color={category?.color ?? colors.primary} size={36} />
        <View style={styles.flex}>
          <Text variant="card" numberOfLines={1}>
            {category?.name ?? 'Monthly budget'}
          </Text>
          <Text variant="caption" tone="textSecondary">
            {money(usage.spent)} of {money(usage.budget.limit)}
          </Text>
        </View>
        <Text variant="value" tone={style.tone}>
          {formatPercent(usage.percent)}
        </Text>
      </View>
      <ProgressBar percent={usage.percent} color={style.color} />
      <Text variant="caption" tone={style.tone}>
        {style.label} · {usage.remaining < 0 ? `${money(-usage.remaining)} over` : `${money(usage.remaining)} left`}
      </Text>
    </Card>
  );
}

const styles = StyleSheet.create({
  head: { flexDirection: 'row', alignItems: 'center', gap: space.md },
  flex: { flex: 1 },
});
