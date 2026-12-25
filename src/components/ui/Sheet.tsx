import type { ReactNode } from 'react';
import { KeyboardAvoidingView, Modal, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { radius, space } from '../../theme/tokens';
import { useTheme } from '../../theme/useTheme';
import { Button } from './Button';
import { Text } from './Text';

export function BottomSheet({
  visible,
  title,
  onClose,
  children,
}: {
  visible: boolean;
  title: string;
  onClose: () => void;
  children: ReactNode;
}) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose} statusBarTranslucent navigationBarTranslucent>
      <KeyboardAvoidingView behavior="padding" style={[styles.root, { backgroundColor: colors.scrim }]}>
        <Pressable accessibilityLabel="Close" style={styles.fill} onPress={onClose} />
        <View style={[styles.sheet, { backgroundColor: colors.card, paddingBottom: space.lg + insets.bottom }]}>
          <View style={[styles.handle, { backgroundColor: colors.border }]} />
          <Text variant="section" accessibilityRole="header">
            {title}
          </Text>
          <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.content}>
            {children}
          </ScrollView>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

export function ConfirmDialog({
  visible,
  title,
  message,
  confirmLabel,
  onConfirm,
  onCancel,
}: {
  visible: boolean;
  title: string;
  message: string;
  /** Omit for a notice with only an OK button. */
  confirmLabel?: string;
  onConfirm?: () => void;
  onCancel: () => void;
}) {
  const { colors } = useTheme();
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onCancel} statusBarTranslucent navigationBarTranslucent>
      <View style={[styles.center, { backgroundColor: colors.scrim }]}>
        <View accessibilityViewIsModal style={[styles.dialog, { backgroundColor: colors.card }]}>
          <Text variant="section">{title}</Text>
          <Text tone="textSecondary">{message}</Text>
          <View style={styles.actions}>
            <Button label={confirmLabel ? 'Cancel' : 'OK'} variant="ghost" onPress={onCancel} />
            {confirmLabel && onConfirm ? <Button label={confirmLabel} variant="danger" onPress={onConfirm} /> : null}
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, justifyContent: 'flex-end' },
  fill: { flex: 1 },
  sheet: { maxHeight: '80%', borderTopLeftRadius: 24, borderTopRightRadius: 24, paddingHorizontal: space.xl, paddingTop: space.sm, gap: space.md },
  handle: { alignSelf: 'center', width: 40, height: 4, borderRadius: radius.full },
  content: { gap: space.md, paddingBottom: space.sm },
  center: { flex: 1, justifyContent: 'center', padding: space.xxl },
  dialog: { borderRadius: radius.lg, padding: space.xl, gap: space.md },
  actions: { flexDirection: 'row', justifyContent: 'flex-end', gap: space.sm },
});
