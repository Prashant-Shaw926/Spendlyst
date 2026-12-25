import { useNavigation } from '@react-navigation/native';
import { ListRow } from '../../components/ui/Layout';
import { formatTime, relativeDay } from '../../domain/dates';
import type { Transaction } from '../../domain/models';
import { useMoney } from '../../hooks/useMoney';
import { useStore } from '../../store/useStore';
import { useTheme } from '../../theme/useTheme';

export function TransactionItem({ transaction, showDate }: { transaction: Transaction; showDate?: boolean }) {
  const navigation = useNavigation();
  const money = useMoney();
  const { colors } = useTheme();
  const categories = useStore(s => s.categories);
  const accounts = useStore(s => s.accounts);

  const { type, amount } = transaction;
  const category = categories.find(c => c.id === transaction.categoryId);
  const account = accounts.find(a => a.id === transaction.accountId);
  const date = new Date(transaction.date);
  const transfer = type === 'transfer';

  return (
    <ListRow
      icon={transfer ? 'transfer' : category?.icon}
      color={transfer ? colors.info : category?.color}
      title={transaction.title}
      subtitle={[
        transfer ? `${account?.name} → ${accounts.find(a => a.id === transaction.toAccountId)?.name}` : category?.name,
        transfer ? null : transaction.merchant || account?.name,
      ]
        .filter(Boolean)
        .join(' · ')}
      value={money(type === 'expense' ? -amount : amount, { signed: type === 'income' })}
      valueTone={type === 'income' ? 'income' : type === 'expense' ? 'expense' : 'textSecondary'}
      detail={showDate ? relativeDay(date) : formatTime(date)}
      onPress={() => navigation.navigate('TransactionDetail', { id: transaction.id })}
    />
  );
}
