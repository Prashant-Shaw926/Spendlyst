import { useNavigation } from '@react-navigation/native';
import { StyleSheet, View } from 'react-native';
import { Card, IconTile } from '../../components/ui/Layout';
import { ProgressBar } from '../../components/ui/Progress';
import { Text } from '../../components/ui/Text';
import { formatDay } from '../../domain/dates';
import { goalProgress } from '../../domain/finance';
import type { Goal } from '../../domain/models';
import { useMoney } from '../../hooks/useMoney';
import { space } from '../../theme/tokens';
import { useTheme } from '../../theme/useTheme';

export function GoalCard({ goal }: { goal: Goal }) {
  const navigation = useNavigation();
  const money = useMoney();
  const { colors } = useTheme();
  const progress = goalProgress(goal);

  return (
    <Card onPress={() => navigation.navigate('GoalDetail', { id: goal.id })} label={`${goal.name}, ${progress.percent}% saved`}>
      <View style={styles.head}>
        <IconTile icon={goal.icon} color={goal.color} size={36} />
        <View style={styles.flex}>
          <Text variant="card" numberOfLines={1}>
            {goal.name}
          </Text>
          <Text variant="caption" tone={progress.complete ? 'income' : 'textSecondary'}>
            {progress.complete ? 'Goal reached' : `By ${formatDay(goal.targetDate)}`}
          </Text>
        </View>
        <Text variant="value">{progress.percent}%</Text>
      </View>
      <ProgressBar percent={progress.percent} color={progress.complete ? colors.incomeChart : goal.color} />
      <Text variant="caption" tone="textSecondary">
        {money(progress.saved)} of {money(goal.target)}
      </Text>
    </Card>
  );
}

const styles = StyleSheet.create({
  head: { flexDirection: 'row', alignItems: 'center', gap: space.md },
  flex: { flex: 1 },
});
