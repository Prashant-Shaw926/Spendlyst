import { useNavigation } from '@react-navigation/native';
import type { ReactNode } from 'react';
import {
  KeyboardAvoidingView,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { radius, space } from '../../theme/tokens';
import { useTheme } from '../../theme/useTheme';
import { IconButton } from './Button';
import { Icon, type IconName } from './Icon';
import { Text } from './Text';

/** Space kept clear under tab screens for the floating add button. */
export const FAB_CLEARANCE = 88;

export function Screen({
  title,
  subtitle,
  back,
  actions,
  children,
  footer,
  tab,
  scroll = true,
}: {
  title?: string;
  subtitle?: string;
  back?: boolean;
  actions?: ReactNode;
  children: ReactNode;
  footer?: ReactNode;
  /** A bottom-tab screen: the tab bar already covers the bottom inset. */
  tab?: boolean;
  /** Set false when the content is its own list. */
  scroll?: boolean;
}) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const navigation = useNavigation();
  const bottom = tab ? FAB_CLEARANCE : space.xl + (footer ? 0 : insets.bottom);

  return (
    <KeyboardAvoidingView
      behavior="padding"
      style={[styles.fill, { backgroundColor: colors.background, paddingTop: insets.top }]}
    >
      {title || back ? (
        <View style={[styles.header, back && { paddingLeft: space.sm }]}>
          {back ? <IconButton icon="back" label="Go back" onPress={navigation.goBack} /> : null}
          <View style={styles.fill}>
            {title ? (
              <Text variant={back ? 'section' : 'title'} numberOfLines={1} accessibilityRole="header">
                {title}
              </Text>
            ) : null}
            {subtitle ? (
              <Text variant="caption" tone="textSecondary" numberOfLines={1}>
                {subtitle}
              </Text>
            ) : null}
          </View>
          {actions}
        </View>
      ) : null}
      {scroll ? (
        <ScrollView
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
          contentContainerStyle={[styles.content, { paddingBottom: bottom }]}
        >
          {children}
        </ScrollView>
      ) : (
        <View style={styles.fill}>{children}</View>
      )}
      {footer ? (
        <View style={[styles.footer, { paddingBottom: space.md + insets.bottom, borderColor: colors.border }]}>
          {footer}
        </View>
      ) : null}
    </KeyboardAvoidingView>
  );
}

export function Card({
  children,
  onPress,
  label,
  style,
}: {
  children: ReactNode;
  onPress?: () => void;
  label?: string;
  style?: StyleProp<ViewStyle>;
}) {
  const { colors } = useTheme();
  const base = [styles.card, { backgroundColor: colors.card, borderColor: colors.border }, style];
  return onPress ? (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      style={({ pressed }) => [base, pressed && styles.pressed]}
    >
      {children}
    </Pressable>
  ) : (
    <View style={base}>{children}</View>
  );
}

export function SectionHeader({
  title,
  action,
  onAction,
}: {
  title: string;
  action?: string;
  onAction?: () => void;
}) {
  return (
    <View style={styles.sectionHeader}>
      <Text variant="section" accessibilityRole="header">
        {title}
      </Text>
      {action ? (
        <Pressable accessibilityRole="button" hitSlop={12} onPress={onAction}>
          <Text variant="label" tone="primary">
            {action}
          </Text>
        </Pressable>
      ) : null}
    </View>
  );
}

export function IconTile({ icon, color, size = 40 }: { icon: string; color: string; size?: number }) {
  return (
    <View style={[styles.tile, { width: size, height: size, backgroundColor: `${color}22` }]}>
      <Icon name={icon} color={color} size={size * 0.5} />
    </View>
  );
}

export function ListRow({
  icon,
  color,
  title,
  subtitle,
  value,
  valueTone,
  detail,
  onPress,
  trailing,
}: {
  icon?: IconName | string;
  color?: string;
  title: string;
  subtitle?: string;
  value?: string;
  valueTone?: 'income' | 'expense' | 'text' | 'textSecondary';
  detail?: string;
  onPress?: () => void;
  trailing?: ReactNode;
}) {
  const { colors } = useTheme();
  return (
    <Pressable
      accessibilityRole={onPress ? 'button' : undefined}
      disabled={!onPress}
      onPress={onPress}
      style={({ pressed }) => [styles.row, pressed && styles.pressed]}
    >
      {icon ? <IconTile icon={icon} color={color ?? colors.primary} /> : null}
      <View style={styles.fill}>
        <Text variant="card" numberOfLines={1}>
          {title}
        </Text>
        {subtitle ? (
          <Text variant="caption" tone="textSecondary" numberOfLines={1}>
            {subtitle}
          </Text>
        ) : null}
      </View>
      {value || detail ? (
        <View style={styles.values}>
          {value ? (
            <Text variant="value" tone={valueTone} numberOfLines={1} adjustsFontSizeToFit>
              {value}
            </Text>
          ) : null}
          {detail ? (
            <Text variant="caption" tone="textMuted" numberOfLines={1}>
              {detail}
            </Text>
          ) : null}
        </View>
      ) : null}
      {trailing ?? (onPress && !value ? <Icon name="chevron" size={18} color={colors.textMuted} /> : null)}
    </Pressable>
  );
}

export function EmptyState({
  icon,
  title,
  message,
  action,
}: {
  icon: IconName;
  title: string;
  message: string;
  action?: ReactNode;
}) {
  const { colors } = useTheme();
  return (
    <View style={styles.empty}>
      <IconTile icon={icon} color={colors.primary} size={56} />
      <Text variant="section" center>
        {title}
      </Text>
      <Text tone="textSecondary" center>
        {message}
      </Text>
      {action}
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.xs,
    minHeight: 60,
    paddingHorizontal: space.xl,
    paddingRight: space.md,
  },
  content: { paddingHorizontal: space.xl, paddingTop: space.sm, gap: space.lg },
  footer: { paddingHorizontal: space.xl, paddingTop: space.md, borderTopWidth: 1, gap: space.sm },
  card: { borderRadius: radius.lg, borderWidth: 1, padding: space.lg, gap: space.md },
  pressed: { opacity: 0.75 },
  sectionHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: space.sm },
  tile: { borderRadius: radius.md, alignItems: 'center', justifyContent: 'center' },
  row: { flexDirection: 'row', alignItems: 'center', gap: space.md, minHeight: 52 },
  values: { alignItems: 'flex-end', maxWidth: '45%' },
  empty: { alignItems: 'center', gap: space.sm, paddingVertical: space.xxxl, paddingHorizontal: space.xl },
});
