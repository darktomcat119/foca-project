/**
 * Modern Design System - Duolingo-inspired
 * Complete design tokens for the Focae app
 */

export const colors = {
  // Primary - Vibrant blues (main brand color)
  primary: '#1CB0F6',
  primaryLight: '#58D8FF',
  primaryDark: '#0290D3',

  // Secondary - Success green
  secondary: '#58CC02',
  secondaryLight: '#89E219',
  secondaryDark: '#47A302',

  // Accent colors
  accent: '#FF9600',           // Orange for highlights
  accentRed: '#FF4B4B',        // Red for errors/important actions
  accentPurple: '#CE82FF',     // Purple for premium/special
  accentPink: '#FF6B9D',       // Pink for favorites

  // Gamification colors
  xp: '#FFC800',               // Gold for experience points
  xpLight: '#FFE066',
  coins: '#FFB100',            // Coin gold
  coinsLight: '#FFD54F',
  streak: '#FF6B35',           // Flame orange for streaks
  streakLight: '#FF8A5B',
  achievement: '#9333EA',      // Purple for achievements
  achievementLight: '#B45FFF',

  // Neutral backgrounds
  background: '#FFFFFF',
  backgroundGray: '#F7F7F7',
  backgroundDark: '#F0F0F0',
  surface: '#FFFFFF',
  surfaceElevated: '#FFFFFF',

  // Glass/Transparency
  glass: {
    background: 'rgba(255, 255, 255, 0.15)',
    backgroundStrong: 'rgba(255, 255, 255, 0.3)',
    border: 'rgba(255, 255, 255, 0.3)',
    borderLight: 'rgba(255, 255, 255, 0.15)',
    shadow: 'rgba(0, 0, 0, 0.1)',
  },

  // Text colors
  text: '#3C3C3C',
  textSecondary: '#777777',
  textMuted: '#AFAFAF',
  textInverse: '#FFFFFF',
  textOnPrimary: '#FFFFFF',

  // Semantic colors
  success: '#58CC02',
  successLight: '#D1FAE5',
  warning: '#FF9600',
  warningLight: '#FEF3C7',
  error: '#FF4B4B',
  errorLight: '#FEE2E2',
  info: '#1CB0F6',
  infoLight: '#DBEAFE',

  // Borders and dividers
  border: '#E5E5E5',
  borderLight: '#F0F0F0',
  divider: '#E5E5E5',

  // Overlays
  overlay: 'rgba(0, 0, 0, 0.5)',
  overlayLight: 'rgba(0, 0, 0, 0.3)',

  // Shadows
  shadowLight: 'rgba(0, 0, 0, 0.05)',
  shadowMedium: 'rgba(0, 0, 0, 0.1)',
  shadowStrong: 'rgba(0, 0, 0, 0.15)',

  // White and black
  white: '#FFFFFF',
  black: '#000000',
} as const;

export const typography = {
  // Font families (will need to be loaded)
  fontFamily: {
    regular: 'System',  // Will be replaced with Nunito-Regular
    medium: 'System',   // Will be replaced with Nunito-SemiBold
    bold: 'System',     // Will be replaced with Nunito-Bold
    light: 'System',    // Will be replaced with Nunito-Light
  },

  // Font sizes
  fontSize: {
    xs: 12,
    sm: 14,
    base: 16,
    lg: 18,
    xl: 20,
    '2xl': 24,
    '3xl': 28,
    '4xl': 32,
    '5xl': 40,
  },

  // Line heights
  lineHeight: {
    tight: 1.2,
    normal: 1.5,
    relaxed: 1.75,
  },

  // Font weights
  fontWeight: {
    light: '300' as const,
    regular: '400' as const,
    medium: '600' as const,
    bold: '700' as const,
  },
} as const;

export const spacing = {
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 32,
  '2xl': 40,
  '3xl': 48,
  '4xl': 64,
  '5xl': 80,
} as const;

export const borderRadius = {
  none: 0,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  '2xl': 24,
  '3xl': 32,
  full: 9999,
} as const;

export const shadows = {
  none: {
    shadowColor: 'transparent',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0,
    shadowRadius: 0,
    elevation: 0,
  },
  sm: {
    shadowColor: colors.black,
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 2,
  },
  md: {
    shadowColor: colors.black,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 4,
  },
  lg: {
    shadowColor: colors.black,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.12,
    shadowRadius: 8,
    elevation: 6,
  },
  xl: {
    shadowColor: colors.black,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.15,
    shadowRadius: 12,
    elevation: 8,
  },
  colored: (color: string) => ({
    shadowColor: color,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 6,
  }),
} as const;

export const gradients = {
  primary: {
    colors: [colors.primary, colors.primaryDark],
    start: { x: 0, y: 0 },
    end: { x: 1, y: 1 },
  },
  secondary: {
    colors: [colors.secondary, colors.secondaryDark],
    start: { x: 0, y: 0 },
    end: { x: 1, y: 1 },
  },
  success: {
    colors: [colors.secondary, colors.secondaryLight],
    start: { x: 0, y: 0 },
    end: { x: 1, y: 0 },
  },
  error: {
    colors: [colors.error, '#E63946'],
    start: { x: 0, y: 0 },
    end: { x: 1, y: 0 },
  },
  xp: {
    colors: [colors.xp, colors.xpLight],
    start: { x: 0, y: 0 },
    end: { x: 1, y: 0 },
  },
  streak: {
    colors: [colors.streak, colors.streakLight],
    start: { x: 0, y: 0 },
    end: { x: 1, y: 1 },
  },
  purple: {
    colors: [colors.accentPurple, colors.achievement],
    start: { x: 0, y: 0 },
    end: { x: 1, y: 1 },
  },
  background: {
    colors: ['#F5F7FA', '#E1E8F0'],
    start: { x: 0, y: 0 },
    end: { x: 0, y: 1 },
  },
} as const;

export const animations = {
  duration: {
    fast: 150,
    normal: 250,
    slow: 350,
  },
  easing: {
    linear: 'linear',
    ease: 'ease',
    easeIn: 'ease-in',
    easeOut: 'ease-out',
    easeInOut: 'ease-in-out',
  },
} as const;

export const breakpoints = {
  sm: 320,
  md: 375,
  lg: 425,
  xl: 768,
  '2xl': 1024,
} as const;

// Design tokens for specific components
export const components = {
  button: {
    height: {
      sm: 40,
      md: 48,
      lg: 56,
    },
    padding: {
      sm: { horizontal: spacing.md, vertical: spacing.sm },
      md: { horizontal: spacing.lg, vertical: spacing.md },
      lg: { horizontal: spacing.xl, vertical: spacing.lg },
    },
  },
  input: {
    height: {
      sm: 40,
      md: 48,
      lg: 56,
    },
    padding: {
      horizontal: spacing.md,
      vertical: spacing.sm,
    },
  },
  card: {
    padding: spacing.lg,
    borderRadius: borderRadius.lg,
  },
  avatar: {
    size: {
      xs: 32,
      sm: 40,
      md: 48,
      lg: 64,
      xl: 80,
      '2xl': 96,
    },
  },
} as const;

// Export everything as a single design system object
export const designSystem = {
  colors,
  typography,
  spacing,
  borderRadius,
  shadows,
  gradients,
  animations,
  breakpoints,
  components,
} as const;

export default designSystem;
