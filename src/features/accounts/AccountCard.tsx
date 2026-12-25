import { StyleSheet, View } from 'react-native';
import { Card, IconTile } from '../../components/ui/Layout';
import { Text } from '../../components/ui/Text';
import { accountBalance } from '../../domain/finance';
import type { Account } from '../../domain/models';
import { useMoney } from '../../hooks/useMoney';
import { useStore } from '../../store/useStore';
import { space } from '../../theme/tokens';
import { ACCOUNT_TYPES } from './accountTypes';

export function AccountCard({ account, onPress, compact }: { account: Account; onPress: () => void; compact?: boolean }) {
  const transactions = useStore(s => s.transactions);
  const money = useMoney();
  const balance = accountBalance(account, transactions);
  const type = ACCOUNT_TYPES[account.type];
  const owed = account.type === 'credit' && balance < 0;

  return (
    <Card onPress={onPress} label={`${account.name} details`} style={compact ? styles.compact : undefined}>
      <View style={styles.head}>
        <IconTile icon={type.icon} color={account.color} size={36} />
        <View style={styles.flex}>
          <Text variant="card" numberOfLines={1}>
            {account.name}
          </Text>
          <Text variant="caption" tone="textSecondary" numberOfLines={1}>
            {account.institution || type.label}
          </Text>
        </View>
      </View>
      <View>
        <Text variant="valueLarge" tone={balance < 0 ? 'expense' : 'text'} numberOfLines={1} adjustsFontSizeToFit>
          {money(owed ? -balance : balance)}
        </Text>
        <Text variant="caption" tone="textMuted">
          {owed ? 'Amount due' : 'Current balance'}
        </Text>
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  compact: { width: 190 },
  head: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  flex: { flex: 1 },
});
