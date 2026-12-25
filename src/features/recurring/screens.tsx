import { useNavigation } from '@react-navigation/native';
import { useState } from 'react';
import { StyleSheet, Switch, View } from 'react-native';
import type { ScreenProps } from '../../app/routes';
import { Button } from '../../components/ui/Button';
import { Chips, DateField, Field, Segmented, SelectField, TextField } from '../../components/ui/Fields';
import { Card, EmptyState, ListRow, Screen } from '../../components/ui/Layout';
import { Text } from '../../components/ui/Text';
import { showToast } from '../../components/ui/Toast';
import { daysBetween, formatDay, fromDayKey, relativeDay, toDayKey } from '../../domain/dates';
import type { CategoryKind, Frequency, Recurring } from '../../domain/models';
import { parseMoney, sumMoney, toInput } from '../../domain/money';
import { monthlyEquivalent, nextDue } from '../../domain/recurrence';
import { amountError, requiredError } from '../../domain/validation';
import { useConfirm } from '../../hooks/useConfirm';
import { useMoney } from '../../hooks/useMoney';
import { useStore } from '../../store/useStore';
import { space } from '../../theme/tokens';
import { useTheme } from '../../theme/useTheme';

const FREQUENCIES: { value: Frequency; label: string }[] = [
  { value: 'daily', label: 'Daily' },
  { value: 'weekly', label: 'Weekly' },
  { value: 'monthly', label: 'Monthly' },
  { value: 'quarterly', label: 'Quarterly' },
  { value: 'yearly', label: 'Yearly' },
];

/** How early an occurrence may be recorded ahead of its due date. */
const RECORD_WINDOW_DAYS = 7;

function RecurringCard({ item }: { item: Recurring }) {
  const { categories, accounts, transactions, recordRecurring, skipRecurring, saveRecurring } = useStore();
  const money = useMoney();
  const { colors } = useTheme();
  const [confirm, dialog] = useConfirm();
  const category = categories.find(c => c.id === item.categoryId);
  const due = fromDayKey(nextDue(item));
  const days = daysBetween(new Date(), due);
  const last = transactions
    .filter(t => t.recurringKey?.startsWith(`${item.id}:`))
    .reduce<string | null>((latest, t) => (!latest || t.date > latest ? t.date : latest), null);

  return (
    <Card>
      <ListRow
        icon={category?.icon}
        color={category?.color}
        title={item.name}
        subtitle={`${FREQUENCIES.find(f => f.value === item.frequency)?.label} · ${accounts.find(a => a.id === item.accountId)?.name}`}
        value={money(item.type === 'expense' ? -item.amount : item.amount, { signed: item.type === 'income' })}
        valueTone={item.type === 'income' ? 'income' : 'expense'}
      />
      <View style={styles.between}>
        <View style={styles.flex}>
          <Text variant="label" tone={!item.active ? 'textMuted' : days < 0 ? 'expense' : days <= 3 ? 'warning' : 'textSecondary'}>
            {!item.active ? 'Paused' : `${days < 0 ? 'Overdue since' : 'Next due'} ${relativeDay(due)}`}
          </Text>
          <Text variant="caption" tone="textMuted">
            {last ? `Last recorded ${relativeDay(new Date(last))}` : 'Not recorded yet'}
          </Text>
        </View>
        <Switch
          accessibilityLabel={`${item.name} active`}
          value={item.active}
          onValueChange={active => saveRecurring({ ...item, active })}
          trackColor={{ true: colors.primary, false: colors.border }}
          thumbColor="#FFFFFF"
        />
      </View>
      <View style={styles.actions}>
        {item.active && days <= RECORD_WINDOW_DAYS ? (
          <>
            <Button
              label="Record"
              style={styles.flex}
              onPress={() => {
                const record = () => {
                  recordRecurring(item.id);
                  showToast(`${item.name} recorded`);
                };
                if (days <= 0) {
                  record();
                  return;
                }
                confirm({
                  title: 'Record early?',
                  message: `${item.name} is due ${formatDay(toDayKey(due))}. It will be recorded with today's date.`,
                  confirmLabel: 'Record',
                  onConfirm: record,
                });
              }}
            />
            <Button
              label="Skip"
              variant="secondary"
              onPress={() => {
                skipRecurring(item.id);
                showToast(`Skipped ${formatDay(toDayKey(due))}`);
              }}
            />
          </>
        ) : null}
        <RecurringEditButton id={item.id} />
      </View>
      {dialog}
    </Card>
  );
}

function RecurringEditButton({ id }: { id: string }) {
  const navigation = useNavigation();
  return <Button label="Edit" variant="ghost" onPress={() => navigation.navigate('RecurringForm', { id })} />;
}

export function RecurringScreen({ navigation }: ScreenProps<'Recurring'>) {
  const recurring = useStore(s => s.recurring);
  const money = useMoney();
  const active = recurring.filter(r => r.active);
  const monthly = (type: CategoryKind) => sumMoney(active.filter(r => r.type === type), monthlyEquivalent);
  const sorted = [...recurring].sort((a, b) => Number(b.active) - Number(a.active) || nextDue(a).localeCompare(nextDue(b)));

  return (
    <Screen back title="Recurring" footer={<Button label="Add recurring item" icon="plus" onPress={() => navigation.navigate('RecurringForm')} />}>
      {recurring.length === 0 ? (
        <EmptyState icon="repeat" title="Nothing scheduled" message="Add rent, subscriptions or salary to see what is coming up." />
      ) : (
        <>
          <Card>
            <ListRow title="Committed each month" value={money(monthly('expense'), { decimals: false })} valueTone="expense" />
            <ListRow title="Expected each month" value={money(monthly('income'), { decimals: false })} valueTone="income" />
            <Text variant="caption" tone="textMuted">
              These are schedules. Nothing counts towards your balance until you record it.
            </Text>
          </Card>
          {sorted.map(item => (
            <RecurringCard key={item.id} item={item} />
          ))}
        </>
      )}
    </Screen>
  );
}

export function RecurringFormScreen({ navigation, route }: ScreenProps<'RecurringForm'>) {
  const { recurring, categories, accounts, saveRecurring, deleteRecurring } = useStore();
  const [confirm, dialog] = useConfirm();
  const existing = recurring.find(r => r.id === route.params?.id);
  const [name, setName] = useState(existing?.name ?? '');
  const [type, setType] = useState<CategoryKind>(existing?.type ?? 'expense');
  const [amount, setAmount] = useState(existing ? toInput(existing.amount) : '');
  const [categoryId, setCategoryId] = useState<string | null>(existing?.categoryId ?? null);
  const [accountId, setAccountId] = useState<string | null>(existing?.accountId ?? accounts[0]?.id ?? null);
  const [frequency, setFrequency] = useState<Frequency>(existing?.frequency ?? 'monthly');
  const [due, setDue] = useState(() => (existing ? fromDayKey(nextDue(existing)) : new Date()));
  const [submitted, setSubmitted] = useState(false);
  const errors = {
    name: requiredError(name, 'a name'),
    amount: amountError(amount),
    category: categoryId ? undefined : 'Choose a category.',
    account: accountId ? undefined : 'Choose an account.',
  };

  const save = () => {
    setSubmitted(true);
    const value = parseMoney(amount);
    if (Object.values(errors).some(Boolean) || value === null || !categoryId || !accountId) {
      return;
    }
    // Keep the original anchor unless the date or frequency changed, so month ends don't drift.
    const sameSchedule = existing && nextDue(existing) === toDayKey(due) && existing.frequency === frequency;
    saveRecurring({
      id: existing?.id,
      name: name.trim(),
      type,
      amount: value,
      categoryId,
      accountId,
      frequency,
      anchor: sameSchedule ? existing.anchor : toDayKey(due),
      active: existing?.active ?? true,
    });
    showToast(existing ? 'Schedule updated' : 'Schedule added');
    navigation.goBack();
  };

  const show = (error?: string) => (submitted ? error : undefined);

  return (
    <Screen back title={existing ? 'Edit schedule' : 'New schedule'} footer={<Button label="Save schedule" onPress={save} />}>
      <Segmented
        options={[
          { value: 'expense', label: 'Expense' },
          { value: 'income', label: 'Income' },
        ]}
        value={type}
        onChange={next => {
          setType(next);
          setCategoryId(null);
        }}
      />
      <TextField label="Name" value={name} onChangeText={setName} placeholder="Rent" maxLength={60} error={show(errors.name)} />
      <TextField label="Amount" value={amount} onChangeText={setAmount} keyboardType="decimal-pad" maxLength={16} error={show(errors.amount)} />
      <SelectField
        label="Category"
        value={categoryId}
        options={categories.filter(c => c.kind === type).map(c => ({ value: c.id, label: c.name, icon: c.icon, color: c.color }))}
        onChange={setCategoryId}
        error={show(errors.category)}
      />
      <SelectField label="Account" value={accountId} options={accounts.map(a => ({ value: a.id, label: a.name }))} onChange={setAccountId} error={show(errors.account)} />
      <Field label="Frequency">
        <Chips options={FREQUENCIES} value={frequency} onChange={setFrequency} />
      </Field>
      <DateField label="Next due date" value={due} onChange={setDue} />
      {existing ? (
        <Button
          label="Delete schedule"
          variant="danger"
          icon="trash"
          onPress={() =>
            confirm({
              title: 'Delete schedule?',
              message: 'Transactions already recorded from it stay.',
              confirmLabel: 'Delete',
              onConfirm: () => {
                navigation.goBack();
                deleteRecurring(existing.id);
                showToast('Schedule deleted');
              },
            })
          }
        />
      ) : null}
      {dialog}
    </Screen>
  );
}

const styles = StyleSheet.create({
  between: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: space.md },
  actions: { flexDirection: 'row', justifyContent: 'flex-end', gap: space.sm },
  flex: { flex: 1 },
});
