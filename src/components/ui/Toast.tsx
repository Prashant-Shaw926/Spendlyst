import { useEffect, useRef } from 'react';
import { Animated, StyleSheet } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { create } from 'zustand';
import { radius, space } from '../../theme/tokens';
import { useTheme } from '../../theme/useTheme';
import { Text } from './Text';

const useToast = create<{ message: string; serial: number }>(() => ({ message: '', serial: 0 }));

export const showToast = (message: string) => useToast.setState(s => ({ message, serial: s.serial + 1 }));

export function ToastHost() {
  const { message, serial } = useToast();
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const opacity = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (!serial) {
      return;
    }
    const animation = Animated.sequence([
      Animated.timing(opacity, { toValue: 1, duration: 180, useNativeDriver: true }),
      Animated.delay(2200),
      Animated.timing(opacity, { toValue: 0, duration: 250, useNativeDriver: true }),
    ]);
    animation.start();
    return () => animation.stop();
  }, [serial, opacity]);

  return (
    <Animated.View
      pointerEvents="none"
      accessibilityLiveRegion="polite"
      style={[styles.toast, { top: insets.top + space.sm, backgroundColor: colors.toast, opacity }]}
    >
      <Text variant="label" tone="onToast" center>
        {message}
      </Text>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  toast: { position: 'absolute', left: space.xl, right: space.xl, padding: space.md, borderRadius: radius.md },
});
