import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import type { ScreenProps } from '../../app/routes';
import { Button, IconButton } from '../../components/ui/Button';
import { ColorPicker, SWATCHES } from '../../components/ui/ColorPicker';
import { Chips, DateField, Field, TextField } from '../../components/ui/Fields';
import { Card, EmptyState, IconTile, ListRow, Screen, SectionHeader } from '../../components/ui/Layout';
import { ProgressBar } from '../../components/ui/Progress';
import { BottomSheet } from '../../components/ui/Sheet';
import { Text } from '../../components/ui/Text';
import { showToast } from '../../components/ui/Toast';
import { addMonths, formatDate, formatDay, fromDayKey, toDayKey } from '../../domain/dates';
import { goalProgress } from '../../domain/finance';
import { parseMoney, sumMoney, toInput } from '../../domain/money';
import { amountError, requiredError } from '../../domain/validation';
import { useConfirm } from '../../hooks/useConfirm';
import { useMoney } from '../../hooks/useMoney';
import { useStore } from '../../store/useStore';
import { space } from '../../theme/tokens';
import { useTheme } from '../../theme/useTheme';
import { GoalCard } from './GoalCard';

const GOAL_ICONS = [
  ['shield', 'Safety'],
  ['laptop', 'Gadget'],
  ['phone', 'Phone'],
  ['plane', 'Travel'],
  ['book', 'Study'],
  ['home', 'Home'],
  ['car', 'Vehicle'],
  ['target', 'Other'],
] as const;

export function GoalsScreen({ navigation }: ScreenProps<'Goals'>) {
  const goals = useStore(s => s.goals);
  const money = useMoney();
  const saved = sumMoney(goals, g => goalProgress(g).saved);
  return (
    <Screen back title="Savings goals" footer={<Button label="New goal" icon="plus" onPress={() => navigation.navigate('GoalForm')} />}>
      {goals.length === 0 ? (
        <EmptyState icon="target" title="No goals yet" message="An emergency fund is a good first one." />
      ) : (
        <>
          <Text tone="textSecondary">
            {money(saved)} set aside of {money(sumMoney(goals, g => g.target))}
          </Text>
          {goals.map(goal => (
            <GoalCard key={goal.id} goal={goal} />
          ))}
        </>
      )}
    </Screen>
  );
}

export function GoalDetailScreen({ navigation, route }: ScreenProps<'GoalDetail'>) {
  const { goals, addContribution, deleteGoal } = useStore();
  const money = useMoney();
  const { colors } = useTheme();
  const [confirm, dialog] = useConfirm();
  const [mode, setMode] = useState<'add' | 'withdraw' | null>(null);
  const [amount, setAmount] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const goal = goals.find(g => g.id === route.params.id);

  if (!goal) {
    return (
      <Screen back>
        <EmptyState icon="target" title="Goal not found" message="It may have been deleted." />
      </Screen>
    );
  }

  const progress = goalProgress(goal);
  const value = parseMoney(amount);
  const error =
    amountError(amount) ?? (mode === 'withdraw' && value !== null && value > progress.saved ? 'That is more than you have saved.' : undefined);

  const open = (next: 'add' | 'withdraw') => {
    setAmount('');
    setSubmitted(false);
    setMode(next);
  };

  const submit = () => {
    setSubmitted(true);
    if (error || value === null) {
      return;
    }
    addContribution(goal.id, mode === 'withdraw' ? -value : value);
    showToast(mode === 'withdraw' ? 'Withdrawal recorded' : 'Contribution added');
    setMode(null);
  };

  return (
    <Screen back title={goal.name} actions={<IconButton icon="edit" label="Edit goal" onPress={() => navigation.navigate('GoalForm', { id: goal.id })} />}>
      <Card style={styles.center}>
        <IconTile icon={goal.icon} color={goal.color} size={56} />
        <Text variant="display" numberOfLines={1} adjustsFontSizeToFit>
          {money(progress.saved)}
        </Text>
        <Text tone="textSecondary">
          of {money(goal.target)} · {progress.percent}%
        </Text>
        <View style={styles.stretch}>
          <ProgressBar percent={progress.percent} color={progress.complete ? colors.incomeChart : goal.color} label="Goal progress" />
        </View>
        <Text variant="label" tone={progress.complete ? 'income' : 'textSecondary'} center>
          {progress.complete
            ? 'Goal reached. Well done.'
            : `${money(progress.remaining)} to go · about ${money(progress.monthlyNeeded, { decimals: false })} a month until ${formatDay(goal.targetDate)}`}
        </Text>
      </Card>
      <View style={styles.actions}>
        <Button label="Add money" icon="plus" style={styles.flex} onPress={() => open('add')} />
        <Button label="Withdraw" variant="secondary" style={styles.flex} disabled={progress.saved <= 0} onPress={() => open('withdraw')} />
      </View>
      <Text variant="caption" tone="textMuted">
        Goal money is earmarked inside your accounts. Adding it here does not change any account balance.
      </Text>
      <SectionHeader title="History" />
      <Card>
        {goal.contributions.length ? (
          [...goal.contributions]
            .reverse()
            .map(c => (
              <ListRow
                key={c.id}
                title={c.amount < 0 ? 'Withdrawal' : 'Contribution'}
                subtitle={formatDate(new Date(c.date))}
                value={money(c.amount, { signed: true })}
                valueTone={c.amount < 0 ? 'expense' : 'income'}
              />
            ))
        ) : (
          <Text tone="textSecondary" center>
            No money added yet.
          </Text>
        )}
      </Card>
      <Button
        label="Delete goal"
        variant="danger"
        icon="trash"
        onPress={() =>
          confirm({
            title: 'Delete goal?',
            message: 'Its contribution history is removed too.',
            confirmLabel: 'Delete',
            onConfirm: () => {
              navigation.goBack();
              deleteGoal(goal.id);
              showToast('Goal deleted');
            },
          })
        }
      />
      <BottomSheet visible={mode !== null} title={mode === 'withdraw' ? 'Withdraw from goal' : 'Add to goal'} onClose={() => setMode(null)}>
        <TextField label="Amount" value={amount} onChangeText={setAmount} keyboardType="decimal-pad" autoFocus maxLength={16} error={submitted ? error : undefined} />
        <Button label="Confirm" onPress={submit} />
      </BottomSheet>
      {dialog}
    </Screen>
  );
}

export function GoalFormScreen({ navigation, route }: ScreenProps<'GoalForm'>) {
  const { goals, saveGoal } = useStore();
  const existing = goals.find(g => g.id === route.params?.id);
  const [name, setName] = useState(existing?.name ?? '');
  const [target, setTarget] = useState(existing ? toInput(existing.target) : '');
  const [date, setDate] = useState(() => (existing ? fromDayKey(existing.targetDate) : addMonths(new Date(), 6)));
  const [icon, setIcon] = useState<string>(existing?.icon ?? 'target');
  const [color, setColor] = useState(existing?.color ?? SWATCHES[0]);
  const [submitted, setSubmitted] = useState(false);
  const errors = { name: requiredError(name, 'a goal name'), target: amountError(target) };

  const save = () => {
    setSubmitted(true);
    const value = parseMoney(target);
    if (errors.name || errors.target || value === null) {
      return;
    }
    saveGoal({ id: existing?.id, name: name.trim(), target: value, targetDate: toDayKey(date), icon, color });
    showToast(existing ? 'Goal updated' : 'Goal created');
    navigation.goBack();
  };

  return (
    <Screen back title={existing ? 'Edit goal' : 'New goal'} footer={<Button label="Save goal" onPress={save} />}>
      <TextField label="Goal name" value={name} onChangeText={setName} placeholder="Emergency Fund" maxLength={40} error={submitted ? errors.name : undefined} />
      <TextField label="Target amount" value={target} onChangeText={setTarget} keyboardType="decimal-pad" maxLength={16} error={submitted ? errors.target : undefined} />
      <DateField label="Target date" value={date} onChange={setDate} />
      <Field label="Icon">
        <Chips options={GOAL_ICONS.map(([value, label]) => ({ value, label, icon: value }))} value={icon} onChange={setIcon} />
      </Field>
      <ColorPicker value={color} onChange={setColor} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  center: { alignItems: 'center' },
  stretch: { alignSelf: 'stretch' },
  actions: { flexDirection: 'row', gap: space.md },
  flex: { flex: 1 },
});
