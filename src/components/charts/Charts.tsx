import { useState, type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { BarChart, LineChart, PieChart } from 'react-native-gifted-charts';
import type { Bucket } from '../../domain/finance';
import type { CurrencyCode, Money } from '../../domain/models';
import { formatCompact, formatMoney } from '../../domain/money';
import { fonts, radius, space } from '../../theme/tokens';
import { useTheme } from '../../theme/useTheme';
import { Text } from '../ui/Text';

const HEIGHT = 150;
const Y_WIDTH = 46;
const SECTIONS = 4;
/** Extra label room beyond a bar pair, so month names are not clipped. */
const LABEL_PADDING = 16;

/** Charts need a pixel width, so measure the container first. */
function Measured({ children }: { children: (width: number) => ReactNode }) {
  const [width, setWidth] = useState(0);
  return (
    <View onLayout={e => setWidth(e.nativeEvent.layout.width)}>{width > 0 ? children(width) : <View style={{ height: HEIGHT }} />}</View>
  );
}

function useAxis(max: number, currency: CurrencyCode) {
  const { colors } = useTheme();
  // A round step keeps the axis labels readable.
  const raw = Math.max(max / 100, 1) / SECTIONS;
  const magnitude = 10 ** Math.floor(Math.log10(raw));
  const step = Math.ceil(raw / magnitude) * magnitude;
  const text = { color: colors.textMuted, fontSize: 10, fontFamily: fonts.regular };
  return {
    height: HEIGHT,
    maxValue: step * SECTIONS,
    noOfSections: SECTIONS,
    yAxisLabelWidth: Y_WIDTH,
    yAxisThickness: 0,
    xAxisThickness: 1,
    xAxisColor: colors.border,
    rulesColor: colors.border,
    yAxisTextStyle: text,
    xAxisLabelTextStyle: text,
    formatYLabel: (value: string) => formatCompact(Number(value) * 100, currency),
  };
}

export function Legend({ items }: { items: { label: string; color: string }[] }) {
  return (
    <View style={styles.legend}>
      {items.map(item => (
        <View key={item.label} style={styles.legendItem}>
          <View style={[styles.dot, { backgroundColor: item.color }]} />
          <Text variant="caption" tone="textSecondary">
            {item.label}
          </Text>
        </View>
      ))}
    </View>
  );
}

/** Paired income/expense bars. Tap a group to read its values. */
export function IncomeExpenseChart({ data, currency, hidden }: { data: Bucket[]; currency: CurrencyCode; hidden?: boolean }) {
  const { colors } = useTheme();
  const [selected, setSelected] = useState<number | null>(null);
  const axis = useAxis(Math.max(...data.map(d => Math.max(d.income, d.expense))), currency);
  const bucket = selected === null ? null : data[selected];
  const money = (value: Money) => (hidden ? '••••' : formatMoney(value, currency, { decimals: false }));

  return (
    <View style={styles.chart}>
      <Legend items={[{ label: 'Income', color: colors.incomeChart }, { label: 'Expenses', color: colors.expenseChart }]} />
      <Text variant="caption" tone={bucket ? 'text' : 'textMuted'} accessibilityLiveRegion="polite">
        {bucket ? `${bucket.label}: ${money(bucket.income)} in, ${money(bucket.expense)} out` : 'Tap a bar for exact values'}
      </Text>
      <Measured>
        {width => {
          const slot = (width - Y_WIDTH - 8) / data.length;
          const bar = Math.max(4, Math.min(16, slot * 0.3));
          return (
            <BarChart
              key={`${data.length}-${width}`}
              {...axis}
              {...(hidden ? { formatYLabel: () => '' } : null)}
              width={width - Y_WIDTH}
              barWidth={bar}
              initialSpacing={(slot - bar * 2 - 2) / 2}
              endSpacing={0}
              disableScroll
              // The library centres the label box right of the pair; pull the text back.
              xAxisLabelTextStyle={{ ...axis.xAxisLabelTextStyle, marginLeft: -LABEL_PADDING }}
              barBorderTopLeftRadius={3}
              barBorderTopRightRadius={3}
              data={data.flatMap((d, index) => [
                { value: d.income / 100, label: d.label, labelWidth: bar * 2 + 2 + LABEL_PADDING, spacing: 2, frontColor: colors.incomeChart, onPress: () => setSelected(index) },
                { value: d.expense / 100, spacing: slot - bar * 2 - 2, frontColor: colors.expenseChart, onPress: () => setSelected(index) },
              ])}
            />
          );
        }}
      </Measured>
    </View>
  );
}

export function SpendTrendChart({ data, currency, hidden }: { data: { label: string; value: Money }[]; currency: CurrencyCode; hidden?: boolean }) {
  const { colors } = useTheme();
  const [selected, setSelected] = useState<number | null>(null);
  const axis = useAxis(Math.max(...data.map(d => d.value)), currency);
  const point = selected === null ? null : data[selected];
  return (
    <View style={styles.chart}>
      <Text variant="caption" tone={point ? 'text' : 'textMuted'} accessibilityLiveRegion="polite">
        {point ? `${point.label}: ${hidden ? '••••' : formatMoney(point.value, currency, { decimals: false })}` : 'Tap a point for the exact value'}
      </Text>
      <Measured>
        {width => (
          <LineChart
            key={`${data.length}-${width}`}
            {...axis}
            {...(hidden ? { formatYLabel: () => '' } : null)}
            width={width - Y_WIDTH - 12}
            initialSpacing={16}
            endSpacing={8}
            spacing={(width - Y_WIDTH - 48) / Math.max(1, data.length - 1)}
            disableScroll
            thickness={2.5}
            color={colors.primary}
            dataPointsColor={colors.primary}
            areaChart
            startFillColor={colors.primary}
            endFillColor={colors.primary}
            startOpacity={0.2}
            endOpacity={0}
            data={data.map((d, index) => ({ value: d.value / 100, label: d.label, onPress: () => setSelected(index) }))}
          />
        )}
      </Measured>
    </View>
  );
}

export function DonutChart({ data, centerLabel, centerValue }: { data: { value: number; color: string }[]; centerLabel: string; centerValue: string }) {
  const { colors } = useTheme();
  return (
    <View style={styles.donut} accessibilityLabel={`${centerLabel}: ${centerValue}`}>
      <PieChart
        donut
        radius={88}
        innerRadius={64}
        innerCircleColor={colors.card}
        data={data.length ? data : [{ value: 1, color: colors.secondary }]}
        centerLabelComponent={() => (
          <View style={styles.center}>
            <Text variant="caption" tone="textSecondary">
              {centerLabel}
            </Text>
            <Text variant="value" numberOfLines={1} adjustsFontSizeToFit>
              {centerValue}
            </Text>
          </View>
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  chart: { gap: space.sm },
  legend: { flexDirection: 'row', gap: space.lg },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: space.xs },
  dot: { width: 8, height: 8, borderRadius: radius.full },
  donut: { alignItems: 'center' },
  center: { alignItems: 'center', width: 112 },
});
