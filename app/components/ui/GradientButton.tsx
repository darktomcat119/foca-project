import React from 'react';
import {
  TouchableOpacity,
  Text,
  StyleSheet,
  ActivityIndicator,
  ViewStyle,
  TextStyle,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { designSystem } from '@/app/theme/designSystem';

interface GradientButtonProps {
  title: string;
  onPress: () => void;
  variant?: 'primary' | 'secondary' | 'success' | 'error' | 'streak' | 'purple';
  size?: 'sm' | 'md' | 'lg';
  disabled?: boolean;
  loading?: boolean;
  icon?: React.ReactNode;
  style?: ViewStyle;
  textStyle?: TextStyle;
  fullWidth?: boolean;
}

export const GradientButton: React.FC<GradientButtonProps> = ({
  title,
  onPress,
  variant = 'primary',
  size = 'md',
  disabled = false,
  loading = false,
  icon,
  style,
  textStyle,
  fullWidth = false,
}) => {
  const gradient = designSystem.gradients[variant];
  const isDisabled = disabled || loading;

  return (
    <TouchableOpacity
      onPress={onPress}
      disabled={isDisabled}
      activeOpacity={0.8}
      style={[
        styles.container,
        fullWidth && styles.fullWidth,
        isDisabled && styles.disabled,
        style,
      ]}
    >
      <LinearGradient
        colors={gradient.colors}
        start={gradient.start}
        end={gradient.end}
        style={[
          styles.gradient,
          size === 'sm' && styles.gradientSm,
          size === 'lg' && styles.gradientLg,
        ]}
      >
        {loading ? (
          <ActivityIndicator color={designSystem.colors.white} />
        ) : (
          <>
            {icon && <>{icon}</>}
            <Text
              style={[
                styles.text,
                size === 'sm' && styles.textSm,
                size === 'lg' && styles.textLg,
                textStyle,
              ]}
            >
              {title}
            </Text>
          </>
        )}
      </LinearGradient>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  container: {
    borderRadius: designSystem.borderRadius.xl,
    ...designSystem.shadows.md,
  },
  fullWidth: {
    width: '100%',
  },
  disabled: {
    opacity: 0.5,
  },
  gradient: {
    height: designSystem.components.button.height.md,
    paddingHorizontal: designSystem.spacing.lg,
    borderRadius: designSystem.borderRadius.xl,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: designSystem.spacing.sm,
  },
  gradientSm: {
    height: designSystem.components.button.height.sm,
    paddingHorizontal: designSystem.spacing.md,
  },
  gradientLg: {
    height: designSystem.components.button.height.lg,
    paddingHorizontal: designSystem.spacing.xl,
  },
  text: {
    color: designSystem.colors.textOnPrimary,
    fontSize: designSystem.typography.fontSize.base,
    fontWeight: designSystem.typography.fontWeight.bold,
  },
  textSm: {
    fontSize: designSystem.typography.fontSize.sm,
  },
  textLg: {
    fontSize: designSystem.typography.fontSize.lg,
  },
});
