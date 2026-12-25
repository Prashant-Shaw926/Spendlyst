import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import type { ScreenProps } from '../../app/routes';
import { useNavigation } from '@react-navigation/native';
import { Button, IconButton } from '../../components/ui/Button';
import { SelectField, TextField } from '../../components/ui/Fields';
import { Card, EmptyState, Screen, SectionHeader } from '../../components/ui/Layout';
import { ProgressBar } from '../../components/ui/Progress';
import { Text } from '../../components/ui/Text';
import { showToast } from '../../components/ui/Toast';
import { formatMonth, periodRange } from '../../domain/dates';
import { budgetUsage, totals, transactionsIn } from '../../domain/finance';
import { parseMoney, toInput, formatPercent } from '../../domain/money';
import { EMPTY_FILTER, queryTransactions } from '../../domain/query';
import { amountError } from '../../domain/validation';
import { useConfirm } from '../../hooks/useConfirm';
import { useMoney } from '../../hooks/useMoney';
import { useStore } from '../../store/useStore';
import { space } from '../../theme/tokens';
import { TransactionItem } from '../transactions/TransactionItem';
import { BudgetProgressCard, useStatusStyle } from './BudgetProgressCard';

const OVERALL = 'overall';

export function BudgetsScreen() {
  const navigation = useNavigation();
  const { budgets, transactions } = useStore();
  const money = useMoney();
  const status = useStatusStyle();
  const [offset, setOffset] = useState(0);
  const range = periodRange('month', new Date(), offset);
  const month = transactionsIn(transactions, range);
  const overall = budgets.find(b => b.categoryId === null);
  const usage = overall ? budgetUsage(overall, month) : null;
  const categories = budgets
    .filter(b => b.categoryId !== null)
    .map(b => budgetUsage(b, month))
    .sort((a, b) => b.percent - a.percent);
  const open = (id: string) => navigation.navigate('BudgetDetail', { id });

  return (
    <Screen tab title="Budgets" actions={<IconButton icon="plus" label="Create budget" onPress={() => navigation.navigate('BudgetForm')} />}>
      <View style={styles.month}>
        <IconButton icon="chevronLeft" label="Previous month" onPress={() => setOffset(offset - 1)} />
        <Text variant="card">{formatMonth(range.start)}</Text>
        {offset < 0 ? <IconButton icon="chevron" label="Next month" onPress={() => setOffset(offset + 1)} /> : <View style={styles.spacer} />}
      </View>

      {budgets.length === 0 ? (
        <EmptyState
          icon="pie"
          title="No budgets yet"
          message="Set a monthly limit overall or per category and Spendlyst tracks it for you."
          action={<Button label="Create budget" onPress={() => navigation.navigate('BudgetForm')} />}
        />
      ) : null}

      {usage ? (
        <Card onPress={() => open(usage.budget.id)} label="Monthly budget details">
          <Text variant="label" tone="textSecondary">
            {usage.remaining < 0 ? 'Over budget by' : 'Remaining'}
          </Text>
          <Text variant="display" tone={usage.remaining < 0 ? 'expense' : 'text'} numberOfLines={1} adjustsFontSizeToFit>
            {money(Math.abs(usage.remaining))}
          </Text>
          <ProgressBar percent={usage.percent} color={status[usage.status].color} label="Monthly budget used" />
          <View style={styles.between}>
            <Text variant="caption" tone="textSecondary">
              Spent {money(usage.spent)}
            </Text>
            <Text variant="caption" tone="textSecondary">
              {formatPercent(usage.percent)} of {money(usage.budget.limit)}
            </Text>
          </View>
        </Card>
      ) : budgets.length > 0 ? (
        <Card>
          <Text tone="textSecondary">
            {money(totals(month).expense)} spent this month. Add an overall budget to see what is left.
          </Text>
          <Button label="Set overall budget" variant="secondary" onPress={() => navigation.navigate('BudgetForm')} />
        </Card>
      ) : null}

      {categories.length > 0 ? <SectionHeader title="By category" /> : null}
      {categories.map(item => (
        <BudgetProgressCard key={item.budget.id} usage={item} onPress={() => open(item.budget.id)} />
      ))}
    </Screen>
  );
}

export function BudgetDetailScreen({ navigation, route }: ScreenProps<'BudgetDetail'>) {
  const { budgets, transactions, categories, deleteBudget } = useStore();
  const [confirm, dialog] = useConfirm();
  const budget = budgets.find(b => b.id === route.params.id);

  if (!budget) {
    return (
      <Screen back>
        <EmptyState icon="pie" title="Budget not found" message="It may have been deleted." />
      </Screen>
    );
  }

  const range = periodRange('month', new Date());
  const name = categories.find(c => c.id === budget.categoryId)?.name ?? 'Monthly budget';
  const items = queryTransactions(transactions, categories, { ...EMPTY_FILTER, type: 'expense', categoryId: budget.categoryId, range });

  return (
    <Screen back title={name} actions={<IconButton icon="edit" label="Edit budget" onPress={() => navigation.navigate('BudgetForm', { id: budget.id })} />}>
      <BudgetProgressCard usage={budgetUsage(budget, items)} onPress={() => navigation.navigate('BudgetForm', { id: budget.id })} />
      <SectionHeader title={`${formatMonth(range.start)} expenses`} />
      <Card>
        {items.length ? (
          items.map(t => <TransactionItem key={t.id} transaction={t} showDate />)
        ) : (
          <EmptyState icon="list" title="Nothing spent yet" message="Expenses counted against this budget show up here." />
        )}
      </Card>
      <Button
        label="Delete budget"
        variant="danger"
        icon="trash"
        onPress={() =>
          confirm({
            title: 'Delete budget?',
            message: 'Your transactions are not affected.',
            confirmLabel: 'Delete',
            onConfirm: () => {
              navigation.goBack();
              deleteBudget(budget.id);
              showToast('Budget deleted');
            },
          })
        }
      />
      {dialog}
    </Screen>
  );
}

export function BudgetFormScreen({ navigation, route }: ScreenProps<'BudgetForm'>) {
  const { budgets, categories, saveBudget } = useStore();
  const existing = budgets.find(b => b.id === route.params?.id);
  const taken = new Set(budgets.filter(b => b.id !== existing?.id).map(b => b.categoryId ?? OVERALL));
  const options = [
    { value: OVERALL, label: 'Overall monthly budget', icon: 'pie' },
    ...categories.filter(c => c.kind === 'expense').map(c => ({ value: c.id, label: c.name, icon: c.icon, color: c.color })),
  ].filter(o => !taken.has(o.value));

  const [target, setTarget] = useState<string | null>(existing ? existing.categoryId ?? OVERALL : options[0]?.value ?? null);
  const [limit, setLimit] = useState(existing ? toInput(existing.limit) : '');
  const [submitted, setSubmitted] = useState(false);
  const error = amountError(limit);

  const save = () => {
    setSubmitted(true);
    const value = parseMoney(limit);
    if (error || value === null || !target) {
      return;
    }
    saveBudget({ id: existing?.id, categoryId: target === OVERALL ? null : target, limit: value });
    showToast('Budget saved');
    navigation.goBack();
  };

  return (
    <Screen back title={existing ? 'Edit budget' : 'Create budget'} footer={<Button label="Save budget" onPress={save} disabled={!target} />}>
      {options.length === 0 ? (
        <Text tone="textSecondary">Every category already has a budget.</Text>
      ) : (
        <>
          <SelectField label="Budget for" value={target} options={options} onChange={setTarget} />
          <TextField label="Monthly limit" value={limit} onChangeText={setLimit} keyboardType="decimal-pad" placeholder="0" maxLength={16} hint="Applies to every month." error={submitted ? error : undefined} />
        </>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  month: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginVertical: -space.sm },
  spacer: { width: 44, height: 44 },
  between: { flexDirection: 'row', justifyContent: 'space-between', flexWrap: 'wrap' },
});
