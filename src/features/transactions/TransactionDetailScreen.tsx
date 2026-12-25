import { StyleSheet, View } from 'react-native';
import type { ScreenProps } from '../../app/routes';
import { Button, IconButton } from '../../components/ui/Button';
import { Card, EmptyState, IconTile, Screen } from '../../components/ui/Layout';
import { Text } from '../../components/ui/Text';
import { showToast } from '../../components/ui/Toast';
import { formatDate, formatTime } from '../../domain/dates';
import { useConfirm } from '../../hooks/useConfirm';
import { useMoney } from '../../hooks/useMoney';
import { useStore } from '../../store/useStore';
import { space } from '../../theme/tokens';
import { useTheme } from '../../theme/useTheme';

export function TransactionDetailScreen({ navigation, route }: ScreenProps<'TransactionDetail'>) {
  const { transactions, categories, accounts, deleteTransaction } = useStore();
  const money = useMoney();
  const { colors } = useTheme();
  const [confirm, dialog] = useConfirm();
  const item = transactions.find(t => t.id === route.params.id);

  if (!item) {
    return (
      <Screen back>
        <EmptyState icon="search" title="Transaction not found" message="It may have been deleted." />
      </Screen>
    );
  }

  const category = categories.find(c => c.id === item.categoryId);
  const accountName = (id: string | null) => accounts.find(a => a.id === id)?.name;
  const date = new Date(item.date);
  const transfer = item.type === 'transfer';

  const rows: [string, string | undefined][] = [
    ['Type', transfer ? 'Transfer' : item.type === 'income' ? 'Income' : 'Expense'],
    ['Category', category?.name],
    [transfer ? 'From' : 'Account', accountName(item.accountId)],
    ['To', transfer ? accountName(item.toAccountId) : undefined],
    ['Date', formatDate(date)],
    ['Time', formatTime(date)],
    ['Merchant', item.merchant],
    ['Description', item.description],
    ['Notes', item.notes],
    ['Tags', item.tags.join(', ')],
  ];

  return (
    <Screen
      back
      title="Transaction"
      actions={<IconButton icon="edit" label="Edit transaction" onPress={() => navigation.navigate('TransactionForm', { id: item.id })} />}
    >
      <View style={styles.hero}>
        <IconTile icon={transfer ? 'transfer' : category?.icon ?? 'dots'} color={transfer ? colors.info : category?.color ?? colors.primary} size={64} />
        <Text variant="section" center>
          {item.title}
        </Text>
        <Text variant="display" tone={item.type === 'income' ? 'income' : item.type === 'expense' ? 'expense' : 'text'} numberOfLines={1} adjustsFontSizeToFit>
          {money(item.type === 'expense' ? -item.amount : item.amount, { signed: item.type === 'income' })}
        </Text>
      </View>
      <Card>
        {rows.map(([label, value]) =>
          value ? (
            <View key={label} style={styles.row}>
              <Text tone="textSecondary">{label}</Text>
              <Text style={styles.value}>{value}</Text>
            </View>
          ) : null,
        )}
      </Card>
      <Button label="Edit" variant="secondary" icon="edit" onPress={() => navigation.navigate('TransactionForm', { id: item.id })} />
      <Button
        label="Delete"
        variant="danger"
        icon="trash"
        onPress={() =>
          confirm({
            title: 'Delete transaction?',
            message: 'Balances, budgets and analytics will update. This cannot be undone.',
            confirmLabel: 'Delete',
            onConfirm: () => {
              navigation.goBack();
              deleteTransaction(item.id);
              showToast('Transaction deleted');
            },
          })
        }
      />
      {dialog}
    </Screen>
  );
}

const styles = StyleSheet.create({
  hero: { alignItems: 'center', gap: space.sm, paddingVertical: space.lg },
  row: { flexDirection: 'row', justifyContent: 'space-between', gap: space.lg },
  value: { flex: 1, textAlign: 'right' },
});
