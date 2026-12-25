import { useEffect, useRef, useState } from 'react';
import { Animated, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Button } from '../../components/ui/Button';
import { Icon, type IconName } from '../../components/ui/Icon';
import { Text } from '../../components/ui/Text';
import { useStore } from '../../store/useStore';
import { palette, radius, space } from '../../theme/tokens';
import { useTheme } from '../../theme/useTheme';

export function Logo({ size = 72 }: { size?: number }) {
  return (
    <View style={[styles.logo, { width: size, height: size, borderRadius: size * 0.28 }]}>
      <Icon name="trend" size={size * 0.55} color="#FFFFFF" />
    </View>
  );
}

export function SplashView() {
  const value = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.timing(value, { toValue: 1, duration: 500, useNativeDriver: true }).start();
  }, [value]);
  return (
    <View style={styles.splash}>
      <Animated.View
        style={[styles.brand, { opacity: value, transform: [{ translateY: value.interpolate({ inputRange: [0, 1], outputRange: [12, 0] }) }] }]}
      >
        <Logo />
        <Text variant="title" style={styles.white}>
          Spendlyst
        </Text>
        <Text variant="label" style={styles.tagline}>
          Your money, clearly.
        </Text>
      </Animated.View>
    </View>
  );
}

const SLIDES: { icon: IconName; title: string; body: string; preview: [string, number][] }[] = [
  { icon: 'wallet', title: 'Understand your money', body: 'Every account and card in one place, with a balance you can trust.', preview: [['Savings', 90], ['Cash', 30], ['Card', 45]] },
  { icon: 'list', title: 'Track every transaction', body: 'Record income, expenses and transfers in seconds, then find any of them later.', preview: [['Food', 70], ['Travel', 40], ['Bills', 55]] },
  { icon: 'pie', title: 'Build smarter budgets', body: 'Set monthly limits and see what is left before you overspend.', preview: [['Spent', 68], ['Left', 32]] },
  { icon: 'target', title: 'Reach your goals', body: 'Put money aside for what matters and watch the progress add up.', preview: [['Emergency fund', 60], ['Laptop', 80]] },
];

export function OnboardingScreen() {
  const [index, setIndex] = useState(0);
  const finish = useStore(s => s.completeOnboarding);
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const slide = SLIDES[index];
  const last = index === SLIDES.length - 1;

  return (
    <View style={[styles.page, { backgroundColor: colors.background, paddingTop: insets.top + space.sm, paddingBottom: insets.bottom + space.xl }]}>
      <View style={styles.top}>{last ? null : <Button label="Skip" variant="ghost" onPress={finish} />}</View>
      <View style={styles.middle}>
        <View style={[styles.art, { backgroundColor: colors.hero }]}>
          <View style={styles.artIcon}>
            <Icon name={slide.icon} size={32} color="#FFFFFF" />
          </View>
          {slide.preview.map(([label, width]) => (
            <View key={label} style={styles.artRow}>
              <Text variant="caption" style={styles.tagline}>
                {label}
              </Text>
              <View style={styles.artTrack}>
                <View style={[styles.artFill, { width: `${width}%` }]} />
              </View>
            </View>
          ))}
        </View>
        <Text variant="title" center>
          {slide.title}
        </Text>
        <Text tone="textSecondary" center>
          {slide.body}
        </Text>
      </View>
      <View style={styles.dots} accessibilityLabel={`Step ${index + 1} of ${SLIDES.length}`}>
        {SLIDES.map((item, i) => (
          <View key={item.title} style={[styles.dot, { backgroundColor: i === index ? colors.primary : colors.border, width: i === index ? 24 : 8 }]} />
        ))}
      </View>
      <Button label={last ? 'Get started' : 'Continue'} onPress={last ? finish : () => setIndex(index + 1)} />
    </View>
  );
}

const styles = StyleSheet.create({
  logo: { backgroundColor: palette.indigo, alignItems: 'center', justifyContent: 'center' },
  splash: { flex: 1, backgroundColor: palette.navy, alignItems: 'center', justifyContent: 'center' },
  brand: { alignItems: 'center', gap: space.md },
  white: { color: '#FFFFFF' },
  tagline: { color: '#A6AEC4' },
  page: { flex: 1, paddingHorizontal: space.xxl, gap: space.xl },
  top: { height: 48, alignItems: 'flex-end' },
  middle: { flex: 1, justifyContent: 'center', gap: space.md },
  art: { borderRadius: radius.lg, padding: space.xl, gap: space.lg, marginBottom: space.xl },
  artIcon: { width: 56, height: 56, borderRadius: radius.md, backgroundColor: palette.indigo, alignItems: 'center', justifyContent: 'center' },
  artRow: { gap: space.xs },
  artTrack: { height: 8, borderRadius: radius.full, backgroundColor: 'rgba(255,255,255,0.12)' },
  artFill: { height: 8, borderRadius: radius.full, backgroundColor: palette.indigoMuted },
  dots: { flexDirection: 'row', justifyContent: 'center', gap: space.sm },
  dot: { height: 8, borderRadius: radius.full },
});
