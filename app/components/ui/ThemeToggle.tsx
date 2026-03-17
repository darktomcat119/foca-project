/**
 * ThemeToggle Component
 * Animated toggle switch for light/dark mode
 */

import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View, ViewStyle } from 'react-native';
import Animated, {
  interpolate,
  interpolateColor,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';
import { SunIcon, MoonIcon } from '../icons';
import { useTheme } from '../../hooks/useTheme';
import gamificationHaptics from '../../utils/hapticFeedback';

export interface ThemeToggleProps {
  style?: ViewStyle;
  showLabel?: boolean;
  size?: 'small' | 'medium' | 'large';
}

export function ThemeToggle({
  style,
  showLabel = false,
  size = 'medium',
}: ThemeToggleProps) {
  const { isDark, toggleTheme, colors } = useTheme();
  const progress = useSharedValue(isDark ? 1 : 0);

  // Size configurations
  const sizeConfig = {
    small: { width: 48, height: 28, knobSize: 22, iconSize: 12 },
    medium: { width: 60, height: 32, knobSize: 26, iconSize: 14 },
    large: { width: 72, height: 38, knobSize: 32, iconSize: 18 },
  };

  const config = sizeConfig[size];
  const padding = (config.height - config.knobSize) / 2;

  // Update animation when theme changes
  React.useEffect(() => {
    progress.value = withSpring(isDark ? 1 : 0, {
      damping: 15,
      stiffness: 200,
    });
  }, [isDark]);

  // Animated track style
  const trackStyle = useAnimatedStyle(() => {
    const backgroundColor = interpolateColor(
      progress.value,
      [0, 1],
      ['#E2E8F0', '#1E293B']
    );
    return { backgroundColor };
  });

  // Animated knob style
  const knobStyle = useAnimatedStyle(() => {
    const translateX = interpolate(
      progress.value,
      [0, 1],
      [padding, config.width - config.knobSize - padding]
    );
    const backgroundColor = interpolateColor(
      progress.value,
      [0, 1],
      ['#FFFFFF', '#0F172A']
    );
    const borderColor = interpolateColor(
      progress.value,
      [0, 1],
      ['#E2E8F0', '#334155']
    );
    return {
      transform: [{ translateX }],
      backgroundColor,
      borderColor,
    };
  });

  // Animated icon styles
  const sunStyle = useAnimatedStyle(() => {
    const opacity = interpolate(progress.value, [0, 0.5], [1, 0]);
    const scale = interpolate(progress.value, [0, 0.5], [1, 0.5]);
    return { opacity, transform: [{ scale }] };
  });

  const moonStyle = useAnimatedStyle(() => {
    const opacity = interpolate(progress.value, [0.5, 1], [0, 1]);
    const scale = interpolate(progress.value, [0.5, 1], [0.5, 1]);
    return { opacity, transform: [{ scale }] };
  });

  const handleToggle = () => {
    gamificationHaptics.buttonPress();
    toggleTheme();
  };

  return (
    <View style={[styles.container, style]}>
      {showLabel && (
        <Text style={[styles.label, { color: colors.textSecondary }]}>
          {isDark ? 'Escuro' : 'Claro'}
        </Text>
      )}
      <TouchableOpacity
        activeOpacity={0.9}
        onPress={handleToggle}
        style={styles.touchable}
      >
        <Animated.View
          style={[
            styles.track,
            {
              width: config.width,
              height: config.height,
              borderRadius: config.height / 2,
            },
            trackStyle,
          ]}
        >
          <Animated.View
            style={[
              styles.knob,
              {
                width: config.knobSize,
                height: config.knobSize,
                borderRadius: config.knobSize / 2,
              },
              knobStyle,
            ]}
          >
            {/* Sun icon */}
            <Animated.View style={[styles.iconContainer, sunStyle]}>
              <SunIcon size={config.iconSize} color="#FFC800" />
            </Animated.View>
            {/* Moon icon */}
            <Animated.View style={[styles.iconContainer, moonStyle]}>
              <MoonIcon size={config.iconSize} color="#A0AEC0" />
            </Animated.View>
          </Animated.View>
        </Animated.View>
      </TouchableOpacity>
    </View>
  );
}

// Compact icon-only toggle
export function ThemeToggleIcon({ style }: { style?: ViewStyle }) {
  const { isDark, toggleTheme, colors } = useTheme();
  const rotation = useSharedValue(0);

  React.useEffect(() => {
    rotation.value = withSpring(isDark ? 180 : 0, {
      damping: 15,
      stiffness: 200,
    });
  }, [isDark]);

  const iconStyle = useAnimatedStyle(() => ({
    transform: [{ rotate: `${rotation.value}deg` }],
  }));

  const handleToggle = () => {
    gamificationHaptics.buttonPress();
    toggleTheme();
  };

  return (
    <TouchableOpacity
      onPress={handleToggle}
      activeOpacity={0.7}
      style={[
        styles.iconToggle,
        {
          backgroundColor: colors.glass.background,
          borderColor: colors.glass.border,
        },
        style,
      ]}
    >
      <Animated.View style={iconStyle}>
        {isDark ? (
          <MoonIcon size={20} color="#A0AEC0" />
        ) : (
          <SunIcon size={20} color="#FFC800" />
        )}
      </Animated.View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  label: {
    fontSize: 14,
    fontWeight: '600',
  },
  touchable: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  track: {
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  knob: {
    position: 'absolute',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.15,
    shadowRadius: 4,
    elevation: 4,
  },
  icon: {
    textAlign: 'center',
  },
  iconContainer: {
    position: 'absolute',
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconToggle: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
  },
});

export default ThemeToggle;
