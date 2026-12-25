import { useDeferredValue, useMemo, useState } from 'react';
import { SectionList, StyleSheet, View } from 'react-native';
import { IconButton, Button } from '../../components/ui/Button';
import { Chips, DateField, SearchBar, Segmented, SelectField } from '../../components/ui/Fields';
import { EmptyState, FAB_CLEARANCE, Screen } from '../../components/ui/Layout';
import { BottomSheet } from '../../components/ui/Sheet';
import { Text } from '../../components/ui/Text';
import { addDays, formatDate, formatMonth, periodRange, startOfDay, type Range } from '../../domain/dates';
import { totals } from '../../domain/finance';
import type { Transaction } from '../../domain/models';
import { EMPTY_FILTER, queryTransactions, type SortKey, type TransactionFilter } from '../../domain/query';
import { useMoney } from '../../hooks/useMoney';
import { useStore } from '../../store/useStore';
import { space } from '../../theme/tokens';
import { useTheme } from '../../theme/useTheme';
import { TransactionItem } from './TransactionItem';

type DatePreset = 'all' | 'month' | 'last' | 'quarter' | 'custom';
const ALL = 'all';

export function TransactionsScreen() {
  const transactions = useStore(s => s.transactions);
  const categories = useStore(s => s.categories);
  const accounts = useStore(s => s.accounts);
  const money = useMoney();
  const { colors } = useTheme();

  const [filter, setFilter] = useState<TransactionFilter>(EMPTY_FILTER);
  const [preset, setPreset] = useState<DatePreset>('all');
  const [from, setFrom] = useState(() => periodRange('month', new Date()).start);
  const [to, setTo] = useState(() => new Date());
  const [open, setOpen] = useState(false);
  const patch = (next: Partial<TransactionFilter>) => setFilter(f => ({ ...f, ...next }));

  const range = useMemo<Range | null>(() => {
    const now = new Date();
    if (preset === 'month') {
      return periodRange('month', now);
    }
    if (preset === 'last') {
      return periodRange('month', now, -1);
    }
    if (preset === 'quarter') {
      return { start: periodRange('month', now, -2).start, end: periodRange('month', now).end };
    }
    return preset === 'custom' ? { start: startOfDay(from), end: addDays(startOfDay(to), 1) } : null;
  }, [preset, from, to]);

  const search = useDeferredValue(filter.search);
  const results = useMemo(
    () => queryTransactions(transactions, categories, { ...filter, search, range }),
    [transactions, categories, filter, search, range],
  );

  // Date sorts are grouped by month; amount sorts are one flat list.
  const byDate = filter.sort === 'newest' || filter.sort === 'oldest';
  const sections = useMemo(() => {
    const groups = new Map<string, Transaction[]>();
    for (const t of results) {
      const key = byDate ? formatMonth(new Date(t.date)) : filter.sort === 'highest' ? 'Highest amount first' : 'Lowest amount first';
      const group = groups.get(key);
      if (group) {
        group.push(t);
      } else {
        groups.set(key, [t]);
      }
    }
    return [...groups].map(([title, data]) => ({ title, data, net: totals(data).net }));
  }, [results, byDate, filter.sort]);

  const activeFilters = [filter.categoryId, filter.accountId, preset !== 'all', filter.sort !== 'newest'].filter(Boolean).length;
  const reset = () => {
    setFilter(f => ({ ...EMPTY_FILTER, type: f.type, search: f.search }));
    setPreset('all');
  };
  const filtered = activeFilters > 0 || filter.type !== 'all' || !!filter.search;

  return (
    <Screen
      tab
      scroll={false}
      title="Transactions"
      subtitle={`${results.length} ${results.length === 1 ? 'entry' : 'entries'}${activeFilters ? ` · ${activeFilters} filter${activeFilters > 1 ? 's' : ''}` : ''}`}
      actions={<IconButton icon="filter" label="Filter and sort" badge={activeFilters > 0} onPress={() => setOpen(true)} />}
    >
      <View style={styles.controls}>
        <SearchBar value={filter.search} onChangeText={text => patch({ search: text })} />
        <Segmented
          options={[
            { value: 'all', label: 'All' },
            { value: 'income', label: 'Income' },
            { value: 'expense', label: 'Expenses' },
            { value: 'transfer', label: 'Transfers' },
          ]}
          value={filter.type}
          onChange={type => patch({ type })}
        />
      </View>

      <SectionList
        sections={sections}
        keyExtractor={item => item.id}
        stickySectionHeadersEnabled
        initialNumToRender={14}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={styles.list}
        renderSectionHeader={({ section }) => (
          <View style={[styles.header, { backgroundColor: colors.background }]}>
            <Text variant="label" tone="textSecondary">
              {section.title}
            </Text>
            <Text variant="label" tone="textMuted">
              Net {money(section.net, { decimals: false, signed: true })}
            </Text>
          </View>
        )}
        renderItem={({ item }) => (
          <View style={[styles.item, { backgroundColor: colors.card }]}>
            <TransactionItem transaction={item} showDate />
          </View>
        )}
        ListEmptyComponent={
          <EmptyState
            icon={filtered ? 'search' : 'list'}
            title={filtered ? 'No matches' : 'No transactions yet'}
            message={filtered ? 'Try a different search or clear the filters.' : 'Add your first one with the + button.'}
            action={
              filtered ? (
                <Button
                  label="Clear all"
                  variant="secondary"
                  onPress={() => {
                    setFilter(EMPTY_FILTER);
                    setPreset('all');
                  }}
                />
              ) : undefined
            }
          />
        }
      />

      <BottomSheet visible={open} title="Filter and sort" onClose={() => setOpen(false)}>
        <Text variant="label" tone="textSecondary">
          Date
        </Text>
        <Chips
          options={[
            { value: 'all', label: 'All time' },
            { value: 'month', label: 'This month' },
            { value: 'last', label: 'Last month' },
            { value: 'quarter', label: '3 months' },
            { value: 'custom', label: 'Custom' },
          ]}
          value={preset}
          onChange={setPreset}
        />
        {preset === 'custom' ? (
          <View style={styles.dates}>
            <View style={styles.flex}>
              <DateField label={`From (${formatDate(from, false)})`} value={from} maximumDate={to} onChange={setFrom} />
            </View>
            <View style={styles.flex}>
              <DateField label="To" value={to} minimumDate={from} onChange={setTo} />
            </View>
          </View>
        ) : null}
        <SelectField
          label="Category"
          value={filter.categoryId ?? ALL}
          options={[{ value: ALL, label: 'All categories' }, ...categories.map(c => ({ value: c.id, label: c.name, icon: c.icon, color: c.color }))]}
          onChange={id => patch({ categoryId: id === ALL ? null : id })}
        />
        <SelectField
          label="Account"
          value={filter.accountId ?? ALL}
          options={[{ value: ALL, label: 'All accounts' }, ...accounts.map(a => ({ value: a.id, label: a.name }))]}
          onChange={id => patch({ accountId: id === ALL ? null : id })}
        />
        <Text variant="label" tone="textSecondary">
          Sort by
        </Text>
        <Chips<SortKey>
          options={[
            { value: 'newest', label: 'Newest' },
            { value: 'oldest', label: 'Oldest' },
            { value: 'highest', label: 'Highest' },
            { value: 'lowest', label: 'Lowest' },
          ]}
          value={filter.sort}
          onChange={sort => patch({ sort })}
        />
        <Button label={`Show ${results.length} results`} onPress={() => setOpen(false)} />
        <Button label="Reset filters" variant="ghost" onPress={reset} />
      </BottomSheet>
    </Screen>
  );
}

const styles = StyleSheet.create({
  controls: { paddingHorizontal: space.xl, gap: space.sm, paddingBottom: space.xs },
  list: { paddingHorizontal: space.xl, paddingBottom: FAB_CLEARANCE },
  header: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: space.md },
  item: { paddingHorizontal: space.md, paddingVertical: space.xs, borderRadius: 12, marginBottom: space.xs },
  dates: { flexDirection: 'row', gap: space.md },
  flex: { flex: 1 },
});
