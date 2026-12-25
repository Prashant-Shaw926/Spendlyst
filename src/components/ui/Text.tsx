import { Text as RNText, type TextProps } from 'react-native';
import { typography, type Colors, type TextVariant } from '../../theme/tokens';
import { useTheme } from '../../theme/useTheme';

type Props = TextProps & {
  variant?: TextVariant;
  tone?: keyof Colors;
  center?: boolean;
};

export function Text({ variant = 'body', tone = 'text', center, style, ...rest }: Props) {
  const { colors } = useTheme();
  return (
    <RNText
      maxFontSizeMultiplier={1.3}
      {...rest}
      style={[typography[variant], { color: colors[tone] }, center && { textAlign: 'center' }, style]}
    />
  );
}
