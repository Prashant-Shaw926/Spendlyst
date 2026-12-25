import type { ScreenProps } from '../../app/routes';
import { Card, EmptyState, ListRow, Screen } from '../../components/ui/Layout';
import { useMoney } from '../../hooks/useMoney';
import { useStore } from '../../store/useStore';
import { useTheme } from '../../theme/useTheme';
import { buildAlerts } from './alerts';

export function NotificationsScreen({ navigation }: ScreenProps<'Notifications'>) {
  const state = useStore();
  const money = useMoney();
  const { colors } = useTheme();
  const alerts = buildAlerts(state, state.preferences, money);
  const color = { expense: colors.expense, warning: colors.warning, income: colors.income };

  return (
    <Screen back title="Notifications">
      {alerts.length === 0 ? (
        <EmptyState icon="bell" title="You're all caught up" message="Due bills, budget warnings and completed goals show up here." />
      ) : (
        alerts.map(alert => (
          <Card key={alert.id}>
            <ListRow
              icon={alert.icon}
              color={color[alert.tone]}
              title={alert.title}
              subtitle={alert.message}
              onPress={() =>
                alert.target === 'Budgets' ? navigation.popTo('Tabs', { screen: 'Budgets' }) : navigation.navigate(alert.target)
              }
            />
          </Card>
        ))
      )}
    </Screen>
  );
}
