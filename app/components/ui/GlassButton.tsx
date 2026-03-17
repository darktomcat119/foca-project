/**
 * GlassButton Component
 * Modern button with glassmorphism and gradient options
 */

import { BlurView } from 'expo-blur';
import { LinearGradient } from 'expo-linear-gradient';
import React from 'react';
import {
  ActivityIndicator,
  Platform,
  StyleSheet,
  Text,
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
import gamificationHaptics from '../../utils/hapticFeedback';

export type ButtonVariant = 'primary' | 'secondary' | 'success' | 'danger' | 'warning' | 'ghost';
export type ButtonSize = 'small' | 'medium' | 'large';

export interface GlassButtonProps {
  title: string;
  onPress: () => void;
  variant?: ButtonVariant;
  size?: ButtonSize;
  icon?: React.ReactNode;
  iconPosition?: 'left' | 'right';
  disabled?: boolean;
  loading?: boolean;
  fullWidth?: boolean;
  style?: ViewStyle;
  useGradient?: boolean;
  haptic?: boolean;
}

const AnimatedTouchable = Animated.createAnimatedComponent(TouchableOpacity);

export function GlassButton({
  title,
  onPress,
  variant = 'primary',
  size = 'medium',
  icon,
  iconPosition = 'left',
  disabled = false,
  loading = false,
  fullWidth = false,
  style,
  useGradient = true,
  haptic = true,
}: GlassButtonProps) {
  const { isDark, colors, gradients } = useTheme();
  const scale = useSharedValue(1);

  // Size configurations
  const sizeConfig = {
    small: { paddingH: 16, paddingV: 10, fontSize: 14, borderRadius: 12, iconSize: 16 },
    medium: { paddingH: 24, paddingV: 14, fontSize: 16, borderRadius: 16, iconSize: 20 },
    large: { paddingH: 32, paddingV: 18, fontSize: 18, borderRadius: 20, iconSize: 24 },
  };

  const config = sizeConfig[size];

  // Get gradient colors based on variant
  const getGradientColors = (): [string, string] => {
    switch (variant) {
      case 'primary':
        return gradients.primary.colors as [string, string];
      case 'success':
        return gradients.success.colors as [string, string];
      case 'danger':
        return gradients.error.colors as [string, string];
      case 'warning':
        return gradients.warning.colors as [string, string];
      case 'secondary':
      case 'ghost':
      default:
        return [colors.glass.backgroundStrong, colors.glass.background];
    }
  };

  // Get text color based on variant
  const getTextColor = () => {
    if (disabled) return colors.textMuted;
    switch (variant) {
      case 'primary':
      case 'success':
      case 'danger':
      case 'warning':
        return '#FFFFFF';
      case 'secondary':
        return colors.primary;
      case 'ghost':
        return colors.text;
      default:
        return colors.textOnPrimary;
    }
  };

  // Animation
  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  const handlePressIn = () => {
    scale.value = withSpring(0.96, { damping: 15, stiffness: 400 });
  };

  const handlePressOut = () => {
    scale.value = withSpring(1, { damping: 15, stiffness: 400 });
  };

  const handlePress = () => {
    if (haptic) {
      gamificationHaptics.buttonPress();
    }
    onPress();
  };

  // Container style
  const containerStyle: ViewStyle = {
    borderRadius: config.borderRadius,
    overflow: 'hidden',
    opacity: disabled ? 0.5 : 1,
    ...(fullWidth && { width: '100%' }),
  };

  // Shadow style
  const shadowStyle: ViewStyle = {
    shadowColor: variant === 'primary' ? colors.primary : colors.glass.shadow,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: isDark ? 0.4 : 0.2,
    shadowRadius: 12,
    elevation: 6,
  };

  // Content style
  const contentStyle: ViewStyle = {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: config.paddingH,
    paddingVertical: config.paddingV,
    gap: 8,
  };

  // Border style for secondary/ghost
  const borderStyle: ViewStyle =
    variant === 'secondary' || variant === 'ghost'
      ? {
          borderWidth: 1.5,
          borderColor: variant === 'secondary' ? colors.primary : colors.border,
        }
      : {};

  // Render button content
  const renderContent = () => (
    <View style={[contentStyle, borderStyle, { borderRadius: config.borderRadius }]}>
      {loading ? (
        <ActivityIndicator size="small" color={getTextColor()} />
      ) : (
        <>
          {icon && iconPosition === 'left' && icon}
          <Text
            style={[
              styles.buttonText,
              { color: getTextColor(), fontSize: config.fontSize },
            ]}
          >
            {title}
          </Text>
          {icon && iconPosition === 'right' && icon}
        </>
      )}
    </View>
  );

  // Render with gradient for primary/success/danger
  const renderWithGradient = () => (
    <LinearGradient
      colors={getGradientColors()}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={{ borderRadius: config.borderRadius }}
    >
      {renderContent()}
    </LinearGradient>
  );

  // Render with glass effect for secondary/ghost
  const renderWithGlass = () => (
    <View style={{ borderRadius: config.borderRadius, overflow: 'hidden' }}>
      {Platform.OS === 'ios' && (
        <BlurView
          intensity={isDark ? 40 : 30}
          tint={isDark ? 'dark' : 'light'}
          style={StyleSheet.absoluteFill}
        />
      )}
      <View
        style={[
          StyleSheet.absoluteFill,
          {
            backgroundColor:
              variant === 'ghost'
                ? 'transparent'
                : colors.glass.background,
          },
        ]}
      />
      {renderContent()}
    </View>
  );

  return (
    <AnimatedTouchable
      onPress={handlePress}
      onPressIn={handlePressIn}
      onPressOut={handlePressOut}
      disabled={disabled || loading}
      activeOpacity={0.9}
      style={[containerStyle, shadowStyle, animatedStyle, style]}
    >
      {useGradient && (variant === 'primary' || variant === 'success' || variant === 'danger' || variant === 'warning')
        ? renderWithGradient()
        : renderWithGlass()}
    </AnimatedTouchable>
  );
}

// Icon button variant
export function GlassIconButton({
  icon,
  onPress,
  size = 'medium',
  variant = 'ghost',
  disabled = false,
  style,
}: {
  icon: React.ReactNode;
  onPress: () => void;
  size?: ButtonSize;
  variant?: ButtonVariant;
  disabled?: boolean;
  style?: ViewStyle;
}) {
  const { isDark, colors, gradients } = useTheme();
  const scale = useSharedValue(1);

  const sizeMap = { small: 36, medium: 44, large: 56 };
  const buttonSize = sizeMap[size];

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  const handlePressIn = () => {
    scale.value = withSpring(0.9, { damping: 15, stiffness: 400 });
  };

  const handlePressOut = () => {
    scale.value = withSpring(1, { damping: 15, stiffness: 400 });
  };

  const handlePress = () => {
    gamificationHaptics.buttonPress();
    onPress();
  };

  return (
    <AnimatedTouchable
      onPress={handlePress}
      onPressIn={handlePressIn}
      onPressOut={handlePressOut}
      disabled={disabled}
      activeOpacity={0.9}
      style={[
        styles.iconButton,
        {
          width: buttonSize,
          height: buttonSize,
          borderRadius: buttonSize / 2,
          backgroundColor:
            variant === 'primary'
              ? colors.primary
              : colors.glass.background,
          borderWidth: variant === 'ghost' ? 1 : 0,
          borderColor: colors.glass.border,
          opacity: disabled ? 0.5 : 1,
        },
        animatedStyle,
        style,
      ]}
    >
      {icon}
    </AnimatedTouchable>
  );
}

const styles = StyleSheet.create({
  buttonText: {
    fontWeight: '700',
    textAlign: 'center',
  },
  iconButton: {
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 4,
  },
});

export default GlassButton;
