/**
 * GlassCard Component
 * Beautiful glassmorphism card with blur effects
 */

import { BlurView } from 'expo-blur';
import React from 'react';
import {
  Platform,
  StyleSheet,
  TouchableOpacity,
  View,
  ViewStyle,
} from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';
import { useTheme } from '../../hooks/useTheme';

export type GlassIntensity = 'light' | 'medium' | 'strong';

export interface GlassCardProps {
  children: React.ReactNode;
  intensity?: GlassIntensity;
  style?: ViewStyle;
  contentStyle?: ViewStyle;
  onPress?: () => void;
  disabled?: boolean;
  noPadding?: boolean;
  borderRadius?: number;
  animated?: boolean;
}

const AnimatedTouchable = Animated.createAnimatedComponent(TouchableOpacity);

export function GlassCard({
  children,
  intensity = 'medium',
  style,
  contentStyle,
  onPress,
  disabled = false,
  noPadding = false,
  borderRadius = 20,
  animated = true,
}: GlassCardProps) {
  const { isDark, colors, glass } = useTheme();
  const scale = useSharedValue(1);

  // Intensity mapping
  const intensityMap = {
    light: isDark ? 40 : 30,
    medium: isDark ? 60 : 50,
    strong: isDark ? 80 : 70,
  };

  // Background opacity mapping
  const backgroundMap = {
    light: isDark ? colors.glass.background : colors.glass.background,
    medium: isDark ? colors.glass.backgroundStrong : colors.glass.background,
    strong: isDark ? colors.glass.backgroundStrong : colors.glass.backgroundStrong,
  };

  // Animation style for press
  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  const handlePressIn = () => {
    if (animated && onPress) {
      scale.value = withSpring(0.98, { damping: 15, stiffness: 400 });
    }
  };

  const handlePressOut = () => {
    if (animated && onPress) {
      scale.value = withSpring(1, { damping: 15, stiffness: 400 });
    }
  };

  // Container style
  const containerStyle: ViewStyle = {
    borderRadius,
    overflow: 'hidden',
  };

  // Shadow style
  const shadowStyle: ViewStyle = {
    shadowColor: colors.glass.shadow,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: isDark ? 0.4 : 0.15,
    shadowRadius: 24,
    elevation: 8,
  };

  // Content overlay style
  const contentOverlayStyle: ViewStyle = {
    backgroundColor: backgroundMap[intensity],
    borderWidth: glass.borderWidth,
    borderColor: colors.glass.border,
    borderRadius,
    padding: noPadding ? 0 : 16,
  };

  // Inner content
  const renderContent = () => (
    <View style={containerStyle}>
      {Platform.OS === 'ios' ? (
        <BlurView
          intensity={intensityMap[intensity]}
          tint={isDark ? 'dark' : 'light'}
          style={StyleSheet.absoluteFill}
        />
      ) : null}
      <View style={[contentOverlayStyle, contentStyle]}>
        {children}
      </View>
    </View>
  );

  // Return touchable if onPress provided
  if (onPress) {
    return (
      <AnimatedTouchable
        onPress={onPress}
        onPressIn={handlePressIn}
        onPressOut={handlePressOut}
        disabled={disabled}
        activeOpacity={0.9}
        style={[shadowStyle, animatedStyle, style]}
      >
        {renderContent()}
      </AnimatedTouchable>
    );
  }

  // Return static view
  return (
    <Animated.View style={[shadowStyle, style]}>
      {renderContent()}
    </Animated.View>
  );
}

// Convenience component for glass surface without card styling
export function GlassSurface({
  children,
  intensity = 'medium',
  style,
}: {
  children: React.ReactNode;
  intensity?: GlassIntensity;
  style?: ViewStyle;
}) {
  const { isDark, colors } = useTheme();

  const intensityMap = {
    light: isDark ? 40 : 30,
    medium: isDark ? 60 : 50,
    strong: isDark ? 80 : 70,
  };

  return (
    <View style={[styles.surface, style]}>
      {Platform.OS === 'ios' ? (
        <BlurView
          intensity={intensityMap[intensity]}
          tint={isDark ? 'dark' : 'light'}
          style={StyleSheet.absoluteFill}
        />
      ) : null}
      <View
        style={[
          StyleSheet.absoluteFill,
          { backgroundColor: colors.glass.background },
        ]}
      />
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  surface: {
    overflow: 'hidden',
    position: 'relative',
  },
});

export default GlassCard;
