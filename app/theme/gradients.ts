export interface GradientConfig {
  colors: [string, string] | [string, string, string];
  start?: { x: number; y: number };
  end?: { x: number; y: number };
  locations?: number[];
}

export interface ThemeGradients {
  primary: GradientConfig;
  primarySoft: GradientConfig;
  secondary: GradientConfig;
  background: GradientConfig;
  backgroundSubtle: GradientConfig;
  success: GradientConfig;
  warning: GradientConfig;
  error: GradientConfig;
  info: GradientConfig;
  xp: GradientConfig;
  coins: GradientConfig;
  streak: GradientConfig;
  achievement: GradientConfig;
  premium: GradientConfig;
  sunset: GradientConfig;
  aurora: GradientConfig;
  shimmer: GradientConfig;
}

export const lightGradients: ThemeGradients = {
  primary: {
    colors: ['#3470B2', '#5B95D8'],
    start: { x: 0, y: 0 },
    end: { x: 1, y: 1 },
  },
  primarySoft: {
    colors: ['#5B95D8', '#8BB8E8'],
    start: { x: 0, y: 0 },
    end: { x: 1, y: 1 },
  },
  secondary: {
    colors: ['#40A0FF', '#70C0FF'],
    start: { x: 0, y: 0 },
    end: { x: 1, y: 0 },
  },
  background: {
    colors: ['#F5F7FA', '#E1E8F0'],
    start: { x: 0, y: 0 },
    end: { x: 0, y: 1 },
  },
  backgroundSubtle: {
    colors: ['#FFFFFF', '#F5F7FA'],
    start: { x: 0, y: 0 },
    end: { x: 0, y: 1 },
  },
  success: {
    colors: ['#10B981', '#34D399'],
    start: { x: 0, y: 0 },
    end: { x: 1, y: 1 },
  },
  warning: {
    colors: ['#F59E0B', '#FBBF24'],
    start: { x: 0, y: 0 },
    end: { x: 1, y: 1 },
  },
  error: {
    colors: ['#EF4444', '#F87171'],
    start: { x: 0, y: 0 },
    end: { x: 1, y: 1 },
  },
  info: {
    colors: ['#3B82F6', '#60A5FA'],
    start: { x: 0, y: 0 },
    end: { x: 1, y: 1 },
  },
  xp: {
    colors: ['#8B5CF6', '#A78BFA'],
    start: { x: 0, y: 0 },
    end: { x: 1, y: 1 },
  },
  coins: {
    colors: ['#F59E0B', '#FCD34D'],
    start: { x: 0, y: 0 },
    end: { x: 1, y: 1 },
  },
  streak: {
    colors: ['#F97316', '#FB923C'],
    start: { x: 0, y: 0 },
    end: { x: 1, y: 1 },
  },
  achievement: {
    colors: ['#9333EA', '#A855F7'],
    start: { x: 0, y: 0 },
    end: { x: 1, y: 1 },
  },
  premium: {
    colors: ['#8B5CF6', '#EC4899'],
    start: { x: 0, y: 0 },
    end: { x: 1, y: 1 },
  },
  sunset: {
    colors: ['#F97316', '#EC4899', '#8B5CF6'],
    start: { x: 0, y: 0 },
    end: { x: 1, y: 1 },
    locations: [0, 0.5, 1],
  },
  aurora: {
    colors: ['#10B981', '#3B82F6', '#8B5CF6'],
    start: { x: 0, y: 0 },
    end: { x: 1, y: 1 },
    locations: [0, 0.5, 1],
  },
  shimmer: {
    colors: ['rgba(255,255,255,0)', 'rgba(255,255,255,0.6)', 'rgba(255,255,255,0)'],
    start: { x: 0, y: 0.5 },
    end: { x: 1, y: 0.5 },
    locations: [0, 0.5, 1],
  },
};

export const darkGradients: ThemeGradients = {
  primary: {
    colors: ['#5B95D8', '#7CB0E8'],
    start: { x: 0, y: 0 },
    end: { x: 1, y: 1 },
  },
  primarySoft: {
    colors: ['#4A84C7', '#6BA5D8'],
    start: { x: 0, y: 0 },
    end: { x: 1, y: 1 },
  },
  secondary: {
    colors: ['#60B8FF', '#90D0FF'],
    start: { x: 0, y: 0 },
    end: { x: 1, y: 0 },
  },
  background: {
    colors: ['#0D1117', '#161B22'],
    start: { x: 0, y: 0 },
    end: { x: 0, y: 1 },
  },
  backgroundSubtle: {
    colors: ['#161B22', '#1C2128'],
    start: { x: 0, y: 0 },
    end: { x: 0, y: 1 },
  },
  success: {
    colors: ['#34D399', '#6EE7B7'],
    start: { x: 0, y: 0 },
    end: { x: 1, y: 1 },
  },
  warning: {
    colors: ['#FBBF24', '#FDE68A'],
    start: { x: 0, y: 0 },
    end: { x: 1, y: 1 },
  },
  error: {
    colors: ['#F87171', '#FCA5A5'],
    start: { x: 0, y: 0 },
    end: { x: 1, y: 1 },
  },
  info: {
    colors: ['#60A5FA', '#93C5FD'],
    start: { x: 0, y: 0 },
    end: { x: 1, y: 1 },
  },
  xp: {
    colors: ['#A78BFA', '#C4B5FD'],
    start: { x: 0, y: 0 },
    end: { x: 1, y: 1 },
  },
  coins: {
    colors: ['#FBBF24', '#FDE68A'],
    start: { x: 0, y: 0 },
    end: { x: 1, y: 1 },
  },
  streak: {
    colors: ['#FB923C', '#FDBA74'],
    start: { x: 0, y: 0 },
    end: { x: 1, y: 1 },
  },
  achievement: {
    colors: ['#A855F7', '#C084FC'],
    start: { x: 0, y: 0 },
    end: { x: 1, y: 1 },
  },
  premium: {
    colors: ['#A78BFA', '#F472B6'],
    start: { x: 0, y: 0 },
    end: { x: 1, y: 1 },
  },
  sunset: {
    colors: ['#FB923C', '#F472B6', '#A78BFA'],
    start: { x: 0, y: 0 },
    end: { x: 1, y: 1 },
    locations: [0, 0.5, 1],
  },
  aurora: {
    colors: ['#34D399', '#60A5FA', '#A78BFA'],
    start: { x: 0, y: 0 },
    end: { x: 1, y: 1 },
    locations: [0, 0.5, 1],
  },
  shimmer: {
    colors: ['rgba(255,255,255,0)', 'rgba(255,255,255,0.15)', 'rgba(255,255,255,0)'],
    start: { x: 0, y: 0.5 },
    end: { x: 1, y: 0.5 },
    locations: [0, 0.5, 1],
  },
};

export type ThemeMode = 'light' | 'dark';

export function getThemeGradients(mode: ThemeMode): ThemeGradients {
  return mode === 'dark' ? darkGradients : lightGradients;
}
