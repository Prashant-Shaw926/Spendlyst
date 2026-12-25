import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import type { ScreenProps } from '../../app/routes';
import { Button, IconButton } from '../../components/ui/Button';
import { ColorPicker, SWATCHES } from '../../components/ui/ColorPicker';
import { Chips, Field, TextField } from '../../components/ui/Fields';
import { Card, EmptyState, Screen, SectionHeader } from '../../components/ui/Layout';
import { Text } from '../../components/ui/Text';
import { showToast } from '../../components/ui/Toast';
import { formatDate } from '../../domain/dates';
import { accountBalance, totalBalance } from '../../domain/finance';
import type { AccountType } from '../../domain/models';
import { parseMoney, toInput } from '../../domain/money';
import { EMPTY_FILTER, queryTransactions } from '../../domain/query';
import { requiredError } from '../../domain/validation';
import { useConfirm } from '../../hooks/useConfirm';
import { useMoney } from '../../hooks/useMoney';
import { useStore } from '../../store/useStore';
import { space } from '../../theme/tokens';
import { TransactionItem } from '../transactions/TransactionItem';
import { AccountCard } from './AccountCard';
import { ACCOUNT_TYPES } from './accountTypes';

export function AccountsScreen({ navigation }: ScreenProps<'Accounts'>) {
  const accounts = useStore(s => s.accounts);
  const transactions = useStore(s => s.transactions);
  const money = useMoney();
  return (
    <Screen back title="Accounts" footer={<Button label="Add account" icon="plus" onPress={() => navigation.navigate('AccountForm')} />}>
      <View>
        <Text variant="label" tone="textSecondary">
          Net worth across accounts
        </Text>
        <Text variant="display" numberOfLines={1} adjustsFontSizeToFit>
          {money(totalBalance(accounts, transactions))}
        </Text>
      </View>
      {accounts.map(account => (
        <AccountCard key={account.id} account={account} onPress={() => navigation.navigate('AccountDetail', { id: account.id })} />
      ))}
    </Screen>
  );
}

export function AccountDetailScreen({ navigation, route }: ScreenProps<'AccountDetail'>) {
  const { accounts, transactions, categories, deleteAccount } = useStore();
  const money = useMoney();
  const [confirm, dialog] = useConfirm();
  const account = accounts.find(a => a.id === route.params.id);

  if (!account) {
    return (
      <Screen back>
        <EmptyState icon="bank" title="Account not found" message="It may have been deleted." />
      </Screen>
    );
  }

  const history = queryTransactions(transactions, categories, { ...EMPTY_FILTER, accountId: account.id });

  const remove = () =>
    confirm({
      title: `Delete ${account.name}?`,
      message: 'This cannot be undone.',
      confirmLabel: 'Delete',
      onConfirm: () => {
        const block = deleteAccount(account.id);
        if (block) {
          // Wait for the first dialog to close before showing the reason.
          setTimeout(() => confirm({ title: 'Cannot delete account', message: block }), 250);
          return;
        }
        navigation.goBack();
        showToast('Account deleted');
      },
    });

  return (
    <Screen
      back
      title={account.name}
      actions={<IconButton icon="edit" label="Edit account" onPress={() => navigation.navigate('AccountForm', { id: account.id })} />}
    >
      <Card>
        <Text variant="label" tone="textSecondary">
          Current balance
        </Text>
        <Text variant="display" numberOfLines={1} adjustsFontSizeToFit>
          {money(accountBalance(account, transactions))}
        </Text>
        {[
          ['Type', ACCOUNT_TYPES[account.type].label],
          ['Institution', account.institution || '—'],
          ['Opening balance', money(account.openingBalance)],
          ['Added', formatDate(new Date(account.createdAt))],
        ].map(([label, value]) => (
          <View key={label} style={styles.row}>
            <Text tone="textSecondary">{label}</Text>
            <Text>{value}</Text>
          </View>
        ))}
      </Card>
      <Button label="Add transaction here" variant="secondary" onPress={() => navigation.navigate('TransactionForm', { accountId: account.id })} />
      <SectionHeader title={`Activity (${history.length})`} />
      <Card>
        {history.length ? (
          history.slice(0, 30).map(t => <TransactionItem key={t.id} transaction={t} showDate />)
        ) : (
          <EmptyState icon="list" title="No activity" message="Transactions for this account will appear here." />
        )}
        {history.length > 30 ? (
          <Text variant="caption" tone="textMuted" center>
            Showing the latest 30. Use the Transactions filter to see all.
          </Text>
        ) : null}
      </Card>
      <Button label="Delete account" variant="danger" icon="trash" onPress={remove} />
      {dialog}
    </Screen>
  );
}

export function AccountFormScreen({ navigation, route }: ScreenProps<'AccountForm'>) {
  const { accounts, saveAccount } = useStore();
  const existing = accounts.find(a => a.id === route.params?.id);
  const [name, setName] = useState(existing?.name ?? '');
  const [type, setType] = useState<AccountType>(existing?.type ?? 'savings');
  const credit = type === 'credit';
  // Cards are entered as the amount owed and stored as a negative balance.
  const [opening, setOpening] = useState(existing ? toInput(existing.type === 'credit' ? -existing.openingBalance : existing.openingBalance) : '');
  const [institution, setInstitution] = useState(existing?.institution ?? '');
  const [color, setColor] = useState(existing?.color ?? SWATCHES[0]);
  const [submitted, setSubmitted] = useState(false);

  const value = opening.trim() ? parseMoney(opening, true) : 0;
  const nameError = requiredError(name, 'an account name');

  const save = () => {
    setSubmitted(true);
    if (nameError || value === null) {
      return;
    }
    saveAccount({ id: existing?.id, name: name.trim(), type, openingBalance: credit && value !== 0 ? -value : value, institution: institution.trim(), color });
    showToast(existing ? 'Account updated' : 'Account added');
    navigation.goBack();
  };

  return (
    <Screen back title={existing ? 'Edit account' : 'Add account'} footer={<Button label="Save account" onPress={save} />}>
      <TextField label="Account name" value={name} onChangeText={setName} maxLength={40} error={submitted ? nameError : undefined} />
      <Field label="Type">
        <Chips
          options={Object.entries(ACCOUNT_TYPES).map(([key, t]) => ({ value: key as AccountType, label: t.label, icon: t.icon }))}
          value={type}
          onChange={setType}
        />
      </Field>
      <TextField
        label={credit ? 'Amount already owed' : 'Opening balance'}
        value={opening}
        onChangeText={setOpening}
        keyboardType="numbers-and-punctuation"
        placeholder="0.00"
        maxLength={16}
        hint="The balance before any transaction you record here."
        error={submitted && value === null ? 'Enter a number with at most 2 decimals.' : undefined}
      />
      <TextField label="Institution (optional)" value={institution} onChangeText={setInstitution} maxLength={40} hint="A label only. Spendlyst never asks for bank logins or card numbers." />
      <ColorPicker value={color} onChange={setColor} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', justifyContent: 'space-between', gap: space.md },
});
