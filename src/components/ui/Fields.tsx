import DateTimePicker from '@react-native-community/datetimepicker';
import { useState, type ReactNode } from 'react';
import { Platform, Pressable, ScrollView, StyleSheet, TextInput, View, type TextInputProps } from 'react-native';
import { formatDate, formatTime } from '../../domain/dates';
import { fonts, radius, space, touch } from '../../theme/tokens';
import { useTheme } from '../../theme/useTheme';
import { IconButton } from './Button';
import { Icon, type IconName } from './Icon';
import { ListRow } from './Layout';
import { BottomSheet } from './Sheet';
import { Text } from './Text';

export function Field({ label, error, hint, children }: { label: string; error?: string; hint?: string; children: ReactNode }) {
  return (
    <View style={styles.field}>
      <Text variant="label" tone="textSecondary">
        {label}
      </Text>
      {children}
      {error ? (
        <Text variant="caption" tone="expense" accessibilityLiveRegion="polite">
          {error}
        </Text>
      ) : hint ? (
        <Text variant="caption" tone="textMuted">
          {hint}
        </Text>
      ) : null}
    </View>
  );
}

export function TextField({
  label,
  error,
  hint,
  secure,
  ...input
}: TextInputProps & { label: string; error?: string; hint?: string; secure?: boolean }) {
  const { colors } = useTheme();
  const [hidden, setHidden] = useState(true);
  return (
    <Field label={label} error={error} hint={hint}>
      <View style={[styles.box, { backgroundColor: colors.card, borderColor: error ? colors.expense : colors.border }]}>
        <TextInput
          accessibilityLabel={label}
          placeholderTextColor={colors.textMuted}
          secureTextEntry={secure && hidden}
          autoCorrect={!secure}
          {...input}
          style={[styles.input, { color: colors.text }, input.multiline && styles.multiline]}
        />
        {secure ? (
          <IconButton icon={hidden ? 'eye' : 'eyeOff'} label={hidden ? 'Show password' : 'Hide password'} onPress={() => setHidden(!hidden)} />
        ) : null}
      </View>
    </Field>
  );
}

export function SearchBar({ value, onChangeText }: { value: string; onChangeText: (text: string) => void }) {
  const { colors } = useTheme();
  return (
    <View style={[styles.box, styles.search, { backgroundColor: colors.card, borderColor: colors.border }]}>
      <Icon name="search" size={18} color={colors.textMuted} />
      <TextInput
        accessibilityLabel="Search transactions"
        placeholder="Search title, merchant, tag…"
        placeholderTextColor={colors.textMuted}
        value={value}
        onChangeText={onChangeText}
        style={[styles.input, { color: colors.text }]}
      />
      {value ? <IconButton icon="close" label="Clear search" onPress={() => onChangeText('')} /> : null}
    </View>
  );
}

export interface Option<T> {
  value: T;
  label: string;
}

export function Chip({ label, active, onPress, icon }: { label: string; active: boolean; onPress: () => void; icon?: IconName | string }) {
  const { colors } = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected: active }}
      onPress={onPress}
      style={[
        styles.chip,
        { backgroundColor: active ? colors.primary : colors.card, borderColor: active ? colors.primary : colors.border },
      ]}
    >
      {icon ? <Icon name={icon} size={16} color={active ? colors.onPrimary : colors.textSecondary} /> : null}
      <Text variant="label" tone={active ? 'onPrimary' : 'textSecondary'}>
        {label}
      </Text>
    </Pressable>
  );
}

/** Single choice. Wraps by default; set `scroll` for one swipeable row. */
export function Chips<T extends string>({
  options,
  value,
  onChange,
  scroll,
}: {
  options: (Option<T> & { icon?: string })[];
  value: T | null;
  onChange: (value: T) => void;
  scroll?: boolean;
}) {
  const chips = options.map(o => (
    <Chip key={o.value} label={o.label} icon={o.icon} active={o.value === value} onPress={() => onChange(o.value)} />
  ));
  return scroll ? (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.row}>
      {chips}
    </ScrollView>
  ) : (
    <View style={[styles.row, styles.wrap]}>{chips}</View>
  );
}

export function Segmented<T extends string>({ options, value, onChange }: { options: Option<T>[]; value: T; onChange: (value: T) => void }) {
  const { colors, dark } = useTheme();
  return (
    <View accessibilityRole="tablist" style={[styles.segmented, { backgroundColor: colors.secondary }]}>
      {options.map(o => (
        <Pressable
          key={o.value}
          accessibilityRole="tab"
          accessibilityState={{ selected: o.value === value }}
          onPress={() => onChange(o.value)}
          style={[styles.segment, o.value === value && { backgroundColor: dark ? colors.border : colors.card }]}
        >
          <Text variant="label" tone={o.value === value ? 'text' : 'textSecondary'} numberOfLines={1}>
            {o.label}
          </Text>
        </Pressable>
      ))}
    </View>
  );
}

function SelectBox({ text, placeholder, icon, error, onPress, label }: { text?: string; placeholder: string; icon: IconName; error?: boolean; onPress: () => void; label: string }) {
  const { colors } = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${label}: ${text ?? placeholder}`}
      onPress={onPress}
      style={[styles.box, styles.select, { backgroundColor: colors.card, borderColor: error ? colors.expense : colors.border }]}
    >
      <Text tone={text ? 'text' : 'textMuted'} numberOfLines={1} style={styles.fill}>
        {text ?? placeholder}
      </Text>
      <Icon name={icon} size={18} color={colors.textMuted} />
    </Pressable>
  );
}

export interface SelectOption {
  value: string;
  label: string;
  icon?: string;
  color?: string;
  detail?: string;
}

export function SelectField({
  label,
  value,
  options,
  onChange,
  error,
  placeholder = 'Choose…',
}: {
  label: string;
  value: string | null;
  options: SelectOption[];
  onChange: (value: string) => void;
  error?: string;
  placeholder?: string;
}) {
  const { colors } = useTheme();
  const [open, setOpen] = useState(false);
  return (
    <Field label={label} error={error}>
      <SelectBox label={label} text={options.find(o => o.value === value)?.label} placeholder={placeholder} icon="chevronDown" error={!!error} onPress={() => setOpen(true)} />
      <BottomSheet visible={open} title={label} onClose={() => setOpen(false)}>
        {options.map(o => (
          <ListRow
            key={o.value}
            icon={o.icon}
            color={o.color}
            title={o.label}
            subtitle={o.detail}
            onPress={() => {
              onChange(o.value);
              setOpen(false);
            }}
            trailing={o.value === value ? <Icon name="check" color={colors.primary} /> : <View />}
          />
        ))}
      </BottomSheet>
    </Field>
  );
}

export function DateField({
  label,
  value,
  onChange,
  mode = 'date',
  minimumDate,
  maximumDate,
}: {
  label: string;
  value: Date;
  onChange: (value: Date) => void;
  mode?: 'date' | 'time';
  minimumDate?: Date;
  maximumDate?: Date;
}) {
  const [open, setOpen] = useState(false);
  return (
    <Field label={label}>
      <SelectBox
        label={label}
        placeholder=""
        text={mode === 'date' ? formatDate(value) : formatTime(value)}
        icon="calendar"
        onPress={() => setOpen(true)}
      />
      {open ? (
        <DateTimePicker
          value={value}
          mode={mode}
          minimumDate={minimumDate}
          maximumDate={maximumDate}
          onValueChange={(_, date) => {
            setOpen(Platform.OS === 'ios');
            onChange(date);
          }}
          onDismiss={() => setOpen(false)}
        />
      ) : null}
    </Field>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  field: { gap: space.xs },
  box: { flexDirection: 'row', alignItems: 'center', borderWidth: 1, borderRadius: radius.md, minHeight: touch },
  input: { flex: 1, fontFamily: fonts.regular, fontSize: 15, paddingHorizontal: space.md, paddingVertical: space.sm },
  multiline: { minHeight: 88, textAlignVertical: 'top' },
  search: { paddingLeft: space.md },
  select: { paddingHorizontal: space.md, gap: space.sm },
  row: { flexDirection: 'row', gap: space.sm },
  wrap: { flexWrap: 'wrap' },
  chip: { flexDirection: 'row', alignItems: 'center', gap: space.xs, minHeight: 36, paddingHorizontal: space.md, borderRadius: radius.full, borderWidth: 1 },
  segmented: { flexDirection: 'row', borderRadius: radius.md, padding: space.xs },
  segment: { flex: 1, minHeight: 36, alignItems: 'center', justifyContent: 'center', borderRadius: radius.sm },
});
