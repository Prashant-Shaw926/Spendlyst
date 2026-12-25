import { useEffect, useRef } from 'react';
import { Animated, StyleSheet, View } from 'react-native';
import { radius } from '../../theme/tokens';
import { useTheme } from '../../theme/useTheme';

export function ProgressBar({ percent, color, label }: { percent: number; color?: string; label?: string }) {
  const { colors } = useTheme();
  const clamped = Math.max(0, Math.min(100, percent));
  const value = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.timing(value, { toValue: clamped, duration: 450, useNativeDriver: false }).start();
  }, [clamped, value]);

  return (
    <View
      accessibilityRole="progressbar"
      accessibilityLabel={label}
      accessibilityValue={{ min: 0, max: 100, now: clamped }}
      style={[styles.track, { backgroundColor: colors.secondary }]}
    >
      <Animated.View
        style={[
          styles.fill,
          {
            backgroundColor: color ?? colors.primary,
            width: value.interpolate({ inputRange: [0, 100], outputRange: ['0%', '100%'] }),
          },
        ]}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  track: { height: 8, borderRadius: radius.full, overflow: 'hidden' },
  fill: { height: 8, borderRadius: radius.full },
});
