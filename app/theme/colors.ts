export interface ThemeColors {
  primary: string;
  primaryLight: string;
  primaryDark: string;
  secondary: string;
  accent: string;
  background: string;
  backgroundGradientStart: string;
  backgroundGradientEnd: string;
  backgroundElevated: string;
  surface: string;
  surfaceElevated: string;
  glass: {
    background: string;
    backgroundStrong: string;
    border: string;
    borderLight: string;
    shadow: string;
  };
  text: string;
  textSecondary: string;
  textMuted: string;
  textInverse: string;
  textOnPrimary: string;
  success: string;
  successLight: string;
  warning: string;
  warningLight: string;
  error: string;
  errorLight: string;
  info: string;
  infoLight: string;
  xp: string;
  xpLight: string;
  coins: string;
  coinsLight: string;
  streak: string;
  streakLight: string;
  achievement: string;
  achievementLight: string;
  border: string;
  borderLight: string;
  divider: string;
  overlay: string;
  shimmer: string;
  white: string;
  black: string;
  textPrimary: string;
}

export const lightColors: ThemeColors = {
  primary: '#3470B2',
  primaryLight: '#5B95D8',
  primaryDark: '#1E4A7A',
  secondary: '#40A0FF',
  accent: '#E06666',
  background: '#F0F4F8',
  backgroundGradientStart: '#F5F7FA',
  backgroundGradientEnd: '#E1E8F0',
  backgroundElevated: '#FFFFFF',
  surface: 'rgba(255, 255, 255, 0.85)',
  surfaceElevated: 'rgba(255, 255, 255, 0.95)',
  glass: {
    background: 'rgba(255, 255, 255, 0.25)',
    backgroundStrong: 'rgba(255, 255, 255, 0.45)',
    border: 'rgba(255, 255, 255, 0.5)',
    borderLight: 'rgba(255, 255, 255, 0.3)',
    shadow: 'rgba(0, 0, 0, 0.08)',
  },
  text: '#1A1D21',
  textSecondary: '#5A6373',
  textMuted: '#8B95A5',
  textInverse: '#FFFFFF',
  textOnPrimary: '#FFFFFF',
  success: '#10B981',
  successLight: '#D1FAE5',
  warning: '#F59E0B',
  warningLight: '#FEF3C7',
  error: '#EF4444',
  errorLight: '#FEE2E2',
  info: '#3B82F6',
  infoLight: '#DBEAFE',
  xp: '#8B5CF6',
  xpLight: '#EDE9FE',
  coins: '#F59E0B',
  coinsLight: '#FEF3C7',
  streak: '#F97316',
  streakLight: '#FFEDD5',
  achievement: '#9333EA',
  achievementLight: '#F3E8FF',
  border: '#E2E8F0',
  borderLight: '#F1F5F9',
  divider: '#E2E8F0',
  overlay: 'rgba(0, 0, 0, 0.5)',
  shimmer: 'rgba(255, 255, 255, 0.6)',
  white: '#FFFFFF',
  black: '#000000',
  textPrimary: '#1A1D21',
};

export const darkColors: ThemeColors = {
  primary: '#5B95D8',
  primaryLight: '#7CB0E8',
  primaryDark: '#3470B2',
  secondary: '#60B8FF',
  accent: '#F87171',
  background: '#0D1117',
  backgroundGradientStart: '#0D1117',
  backgroundGradientEnd: '#161B22',
  backgroundElevated: '#1C2128',
  surface: 'rgba(28, 33, 40, 0.85)',
  surfaceElevated: 'rgba(35, 42, 52, 0.95)',
  glass: {
    background: 'rgba(28, 33, 40, 0.6)',
    backgroundStrong: 'rgba(28, 33, 40, 0.8)',
    border: 'rgba(255, 255, 255, 0.1)',
    borderLight: 'rgba(255, 255, 255, 0.05)',
    shadow: 'rgba(0, 0, 0, 0.4)',
  },
  text: '#F0F6FC',
  textSecondary: '#8B949E',
  textMuted: '#6E7681',
  textInverse: '#0D1117',
  textOnPrimary: '#FFFFFF',
  success: '#34D399',
  successLight: 'rgba(52, 211, 153, 0.15)',
  warning: '#FBBF24',
  warningLight: 'rgba(251, 191, 36, 0.15)',
  error: '#F87171',
  errorLight: 'rgba(248, 113, 113, 0.15)',
  info: '#60A5FA',
  infoLight: 'rgba(96, 165, 250, 0.15)',
  xp: '#A78BFA',
  xpLight: 'rgba(167, 139, 250, 0.15)',
  coins: '#FBBF24',
  coinsLight: 'rgba(251, 191, 36, 0.15)',
  streak: '#FB923C',
  streakLight: 'rgba(251, 146, 60, 0.15)',
  achievement: '#A855F7',
  achievementLight: 'rgba(168, 85, 247, 0.15)',
  border: '#30363D',
  borderLight: '#21262D',
  divider: '#30363D',
  overlay: 'rgba(0, 0, 0, 0.7)',
  shimmer: 'rgba(255, 255, 255, 0.1)',
  white: '#FFFFFF',
  black: '#000000',
  textPrimary: '#F0F6FC',
};

export type ThemeMode = 'light' | 'dark';

export function getThemeColors(mode: ThemeMode): ThemeColors {
  return mode === 'dark' ? darkColors : lightColors;
}
