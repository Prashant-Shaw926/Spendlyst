export const palette = {
  navy: '#101828',
  indigo: '#635BFF',
  indigoMuted: '#817AFF',
};

export const lightColors = {
  background: '#F7F8FC',
  card: '#FFFFFF',
  secondary: '#F0F2F8',
  text: '#171C2D',
  textSecondary: '#646C84',
  textMuted: '#8E96A8',
  border: '#E7E9F2',
  primary: '#635BFF',
  primarySoft: '#EEEDFF',
  onPrimary: '#FFFFFF',
  hero: '#101828',
  income: '#0F8A57',
  expense: '#D2464F',
  warning: '#B9770E',
  info: '#2F6FD0',
  incomeChart: '#16A36A',
  expenseChart: '#E45D65',
  warningFill: '#E9A23B',
  scrim: 'rgba(16,24,40,0.45)',
  toast: '#171C2D',
  onToast: '#FFFFFF',
};

export type Colors = typeof lightColors;

export const darkColors: Colors = {
  background: '#0B0F1A',
  card: '#151B2B',
  secondary: '#1E2538',
  text: '#F2F4FA',
  textSecondary: '#A6AEC4',
  textMuted: '#767F96',
  border: '#262E44',
  primary: '#817AFF',
  primarySoft: '#242447',
  onPrimary: '#FFFFFF',
  hero: '#1B2238',
  income: '#3CC98C',
  expense: '#F47B82',
  warning: '#F0B458',
  info: '#6BA4F5',
  incomeChart: '#2FBF80',
  expenseChart: '#F06C74',
  warningFill: '#E9A23B',
  scrim: 'rgba(0,0,0,0.65)',
  toast: '#F2F4FA',
  onToast: '#171C2D',
};

export const space = { xxs: 2, xs: 4, sm: 8, md: 12, lg: 16, xl: 20, xxl: 28, xxxl: 40 };
export const radius = { sm: 8, md: 12, lg: 16, full: 999 };
export const touch = 48;

export const fonts = {
  regular: 'Inter-Regular',
  medium: 'Inter-Medium',
  semibold: 'Inter-SemiBold',
  bold: 'Inter-Bold',
};

const tabular = { fontVariant: ['tabular-nums' as const] };

export const typography = {
  display: { fontFamily: fonts.bold, fontSize: 32, lineHeight: 40, letterSpacing: -0.8, ...tabular },
  title: { fontFamily: fonts.bold, fontSize: 24, lineHeight: 30, letterSpacing: -0.4 },
  section: { fontFamily: fonts.semibold, fontSize: 17, lineHeight: 24, letterSpacing: -0.2 },
  card: { fontFamily: fonts.semibold, fontSize: 15, lineHeight: 20 },
  body: { fontFamily: fonts.regular, fontSize: 15, lineHeight: 22 },
  label: { fontFamily: fonts.medium, fontSize: 13, lineHeight: 18 },
  caption: { fontFamily: fonts.regular, fontSize: 12, lineHeight: 16 },
  value: { fontFamily: fonts.semibold, fontSize: 15, lineHeight: 20, ...tabular },
  valueLarge: { fontFamily: fonts.bold, fontSize: 22, lineHeight: 28, letterSpacing: -0.4, ...tabular },
};

export type TextVariant = keyof typeof typography;
