import { useColorScheme } from 'react-native';
import { useStore } from '../store/useStore';
import { darkColors, lightColors } from './tokens';

export function useTheme() {
  const preference = useStore(s => s.preferences.theme);
  const system = useColorScheme();
  const dark = preference === 'system' ? system === 'dark' : preference === 'dark';
  return { dark, colors: dark ? darkColors : lightColors };
}
