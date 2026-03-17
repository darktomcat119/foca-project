import AsyncStorage from '@react-native-async-storage/async-storage';
import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { AccessibilityInfo, useColorScheme } from 'react-native';
import logger from '../utils/logger';
import { darkColors, lightColors, ThemeColors, ThemeMode } from './colors';
import { darkGradients, lightGradients, ThemeGradients } from './gradients';

const THEME_STORAGE_KEY = '@focae_theme_mode';
const REDUCED_MOTION_KEY = '@focae_reduced_motion';
const HIGH_CONTRAST_KEY = '@focae_high_contrast';

export interface GlassmorphismConfig {
  blur: number;
  tint: 'light' | 'dark' | 'default';
  intensity: number;
  borderRadius: number;
  borderWidth: number;
}

export interface ThemeContextValue {
  mode: ThemeMode;
  isDark: boolean;
  isLight: boolean;
  toggleTheme: () => void;
  setTheme: (mode: ThemeMode) => void;
  setSystemTheme: () => void;
  colors: ThemeColors;
  gradients: ThemeGradients;
  glass: GlassmorphismConfig;
  systemTheme: ThemeMode;
  isUsingSystemTheme: boolean;
  // Accessibility
  reducedMotion: boolean;
  setReducedMotion: (value: boolean) => void;
  highContrast: boolean;
  setHighContrast: (value: boolean) => void;
}

const lightGlassConfig: GlassmorphismConfig = {
  blur: 20,
  tint: 'light',
  intensity: 60,
  borderRadius: 20,
  borderWidth: 1,
};

const darkGlassConfig: GlassmorphismConfig = {
  blur: 25,
  tint: 'dark',
  intensity: 70,
  borderRadius: 20,
  borderWidth: 1,
};

const ThemeContext = createContext<ThemeContextValue | undefined>(undefined);

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const systemColorScheme = useColorScheme();
  const [mode, setMode] = useState<ThemeMode>('light');
  const [isUsingSystemTheme, setIsUsingSystemTheme] = useState(false);
  const [isLoaded, setIsLoaded] = useState(false);
  const [reducedMotion, setReducedMotionState] = useState(false);
  const [highContrast, setHighContrastState] = useState(false);

  const systemTheme: ThemeMode = systemColorScheme === 'dark' ? 'dark' : 'light';

  useEffect(() => {
    loadSavedTheme();
    loadAccessibilityPrefs();
    // Listen for system reduced motion preference
    const subscription = AccessibilityInfo.addEventListener('reduceMotionChanged', (isEnabled) => {
      if (isEnabled) setReducedMotionState(true);
    });
    AccessibilityInfo.isReduceMotionEnabled().then(isEnabled => {
      if (isEnabled) setReducedMotionState(true);
    });
    return () => subscription?.remove?.();
  }, []);

  useEffect(() => {
    if (isUsingSystemTheme) {
      setMode(systemTheme);
    }
  }, [systemTheme, isUsingSystemTheme]);

  const loadSavedTheme = async () => {
    try {
      const savedTheme = await AsyncStorage.getItem(THEME_STORAGE_KEY);
      if (savedTheme === 'system') {
        setIsUsingSystemTheme(true);
        setMode(systemTheme);
      } else if (savedTheme === 'dark' || savedTheme === 'light') {
        setMode(savedTheme);
        setIsUsingSystemTheme(false);
      } else {
        setMode('light');
        setIsUsingSystemTheme(false);
      }
    } catch (error) {
      logger.log('Error loading theme:', error);
      setMode('light');
    } finally {
      setIsLoaded(true);
    }
  };

  const saveTheme = async (value: string) => {
    try {
      await AsyncStorage.setItem(THEME_STORAGE_KEY, value);
    } catch (error) {
      logger.log('Error saving theme:', error);
    }
  };

  const toggleTheme = useCallback(() => {
    const newMode = mode === 'light' ? 'dark' : 'light';
    setMode(newMode);
    setIsUsingSystemTheme(false);
    saveTheme(newMode);
  }, [mode]);

  const setTheme = useCallback((newMode: ThemeMode) => {
    setMode(newMode);
    setIsUsingSystemTheme(false);
    saveTheme(newMode);
  }, []);

  const setSystemTheme = useCallback(() => {
    setIsUsingSystemTheme(true);
    setMode(systemTheme);
    saveTheme('system');
  }, [systemTheme]);

  const loadAccessibilityPrefs = async () => {
    try {
      const [savedMotion, savedContrast] = await Promise.all([
        AsyncStorage.getItem(REDUCED_MOTION_KEY),
        AsyncStorage.getItem(HIGH_CONTRAST_KEY),
      ]);
      if (savedMotion === 'true') setReducedMotionState(true);
      if (savedContrast === 'true') setHighContrastState(true);
    } catch {
      // Ignore errors
    }
  };

  const setReducedMotion = useCallback((value: boolean) => {
    setReducedMotionState(value);
    AsyncStorage.setItem(REDUCED_MOTION_KEY, String(value)).catch(() => {});
  }, []);

  const setHighContrast = useCallback((value: boolean) => {
    setHighContrastState(value);
    AsyncStorage.setItem(HIGH_CONTRAST_KEY, String(value)).catch(() => {});
  }, []);

  const colors = mode === 'dark' ? darkColors : lightColors;
  const gradients = mode === 'dark' ? darkGradients : lightGradients;
  const glass = mode === 'dark' ? darkGlassConfig : lightGlassConfig;

  const value: ThemeContextValue = {
    mode,
    isDark: mode === 'dark',
    isLight: mode === 'light',
    toggleTheme,
    setTheme,
    setSystemTheme,
    colors,
    gradients,
    glass,
    systemTheme,
    isUsingSystemTheme,
    reducedMotion,
    setReducedMotion,
    highContrast,
    setHighContrast,
  };

  if (!isLoaded) {
    return null;
  }

  return (
    <ThemeContext.Provider value={value}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme(): ThemeContextValue {
  const context = useContext(ThemeContext);
  if (context === undefined) {
    throw new Error('useTheme must be used within a ThemeProvider');
  }
  return context;
}

export { ThemeContext };
