import { Image, StyleSheet, View } from 'react-native';
import { Text } from '../../components/ui/Text';
import type { Profile } from '../../domain/models';
import { radius } from '../../theme/tokens';
import { useTheme } from '../../theme/useTheme';

export function Avatar({ profile, size = 72 }: { profile: Profile; size?: number }) {
  const { colors } = useTheme();
  const circle = { width: size, height: size, borderRadius: radius.full };
  if (profile.avatar) {
    return <Image accessibilityLabel="Profile picture" source={{ uri: profile.avatar }} style={circle} />;
  }
  const initials = profile.name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map(part => part[0].toUpperCase())
    .join('');
  return (
    <View style={[styles.fallback, circle, { backgroundColor: colors.primarySoft }]}>
      <Text variant="title" tone="primary">
        {initials || '?'}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({ fallback: { alignItems: 'center', justifyContent: 'center' } });
