import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import type { ScreenProps } from '../../app/routes';
import { Button } from '../../components/ui/Button';
import { Chips, DateField, Field, Segmented, SelectField, TextField } from '../../components/ui/Fields';
import { Screen } from '../../components/ui/Layout';
import { Text } from '../../components/ui/Text';
import { showToast } from '../../components/ui/Toast';
import { accountBalance } from '../../domain/finance';
import type { TransactionType } from '../../domain/models';
import { CURRENCIES, parseMoney, toInput } from '../../domain/money';
import { hasErrors, validateTransaction } from '../../domain/validation';
import { useMoney } from '../../hooks/useMoney';
import { useStore } from '../../store/useStore';
import { space } from '../../theme/tokens';

export function TransactionFormScreen({ navigation, route }: ScreenProps<'TransactionForm'>) {
  const { accounts, categories, transactions, preferences, saveTransaction } = useStore();
  const money = useMoney();
  const existing = transactions.find(t => t.id === route.params?.id);

  const [type, setType] = useState<TransactionType>(existing?.type ?? route.params?.type ?? 'expense');
  const [amount, setAmount] = useState(existing ? toInput(existing.amount) : '');
  const [title, setTitle] = useState(existing?.title ?? '');
  const [categoryId, setCategoryId] = useState(existing?.categoryId ?? null);
  const [accountId, setAccountId] = useState<string | null>(existing?.accountId ?? route.params?.accountId ?? accounts[0]?.id ?? null);
  const [toAccountId, setToAccountId] = useState(existing?.toAccountId ?? null);
  const [date, setDate] = useState(() => (existing ? new Date(existing.date) : new Date()));
  const [merchant, setMerchant] = useState(existing?.merchant ?? '');
  const [description, setDescription] = useState(existing?.description ?? '');
  const [notes, setNotes] = useState(existing?.notes ?? '');
  const [tags, setTags] = useState(existing?.tags.join(', ') ?? '');
  const [submitted, setSubmitted] = useState(false);

  const errors = validateTransaction({ type, amount, title, categoryId, accountId, toAccountId });
  const shown: typeof errors = submitted ? errors : {};

  const accountOptions = accounts.map(a => ({ value: a.id, label: a.name, detail: money(accountBalance(a, transactions)) }));
  const categoryOptions = categories.filter(c => c.kind === type).map(c => ({ value: c.id, label: c.name, icon: c.icon }));

  const changeType = (next: TransactionType) => {
    setType(next);
    setCategoryId(null);
  };

  const changeDay = (day: Date) =>
    setDate(new Date(day.getFullYear(), day.getMonth(), day.getDate(), date.getHours(), date.getMinutes()));

  const save = () => {
    setSubmitted(true);
    const value = parseMoney(amount);
    if (hasErrors(errors) || value === null || !accountId) {
      return;
    }
    saveTransaction({
      id: existing?.id,
      type,
      amount: value,
      title,
      categoryId,
      accountId,
      toAccountId,
      date: date.toISOString(),
      merchant: merchant.trim(),
      description: description.trim(),
      notes: notes.trim(),
      tags: [...new Set(tags.split(',').map(tag => tag.trim()).filter(Boolean))],
    });
    showToast(existing ? 'Transaction updated' : 'Transaction saved');
    navigation.goBack();
  };

  return (
    <Screen
      back
      title={existing ? 'Edit transaction' : 'Add transaction'}
      footer={<Button label={existing ? 'Save changes' : 'Save transaction'} onPress={save} />}
    >
      <Segmented
        options={[
          { value: 'expense', label: 'Expense' },
          { value: 'income', label: 'Income' },
          { value: 'transfer', label: 'Transfer' },
        ]}
        value={type}
        onChange={changeType}
      />
      <TextField
        label={`Amount (${CURRENCIES[preferences.currency].symbol.trim()})`}
        value={amount}
        onChangeText={setAmount}
        keyboardType="decimal-pad"
        placeholder="0.00"
        autoFocus={!existing}
        maxLength={16}
        error={shown.amount}
      />
      <TextField label="Title" value={title} onChangeText={setTitle} placeholder="What was this for?" maxLength={80} error={shown.title} />

      {type === 'transfer' ? null : (
        <Field label="Category" error={shown.category}>
          <Chips options={categoryOptions} value={categoryId} onChange={setCategoryId} />
        </Field>
      )}

      <SelectField label={type === 'transfer' ? 'From account' : 'Account'} value={accountId} options={accountOptions} onChange={setAccountId} error={shown.account} />
      {type === 'transfer' && accountOptions.length < 2 ? (
        <Text variant="caption" tone="textSecondary">A transfer needs a second account. Add one under Profile, then Accounts.</Text>
      ) : null}
      {type === 'transfer' && accountOptions.length >= 2 ? (
        <SelectField
          label="To account"
          value={toAccountId}
          options={accountOptions.filter(o => o.value !== accountId)}
          onChange={setToAccountId}
          error={shown.toAccount}
        />
      ) : null}

      <View style={styles.row}>
        <View style={styles.date}>
          <DateField label="Date" value={date} maximumDate={new Date()} onChange={changeDay} />
        </View>
        <View style={styles.time}>
          <DateField label="Time" mode="time" value={date} onChange={setDate} />
        </View>
      </View>

      {type === 'transfer' ? null : <TextField label="Merchant (optional)" value={merchant} onChangeText={setMerchant} maxLength={60} />}
      <TextField label="Description (optional)" value={description} onChangeText={setDescription} maxLength={140} />
      <TextField label="Notes (optional)" value={notes} onChangeText={setNotes} multiline maxLength={500} />
      <TextField label="Tags (optional)" value={tags} onChangeText={setTags} hint="Separate with commas" autoCapitalize="none" maxLength={100} />
      <Button label="Cancel" variant="ghost" onPress={navigation.goBack} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: space.md },
  date: { flex: 3 },
  time: { flex: 2 },
});
