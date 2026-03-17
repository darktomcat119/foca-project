import React, { useState } from 'react';
import {
  View,
  TextInput,
  Text,
  StyleSheet,
  TouchableOpacity,
  ViewStyle,
  TextInputProps,
} from 'react-native';
import { designSystem } from '@/app/theme/designSystem';
import { EyeIcon, EyeOffIcon } from '@/app/components/icons';

interface ModernInputProps extends TextInputProps {
  label?: string;
  error?: string;
  leftIcon?: React.ReactNode;
  rightIcon?: React.ReactNode;
  containerStyle?: ViewStyle;
  showPasswordToggle?: boolean;
  theme?: 'light' | 'dark';
}

export const ModernInput: React.FC<ModernInputProps> = ({
  label,
  error,
  leftIcon,
  rightIcon,
  containerStyle,
  showPasswordToggle = false,
  secureTextEntry,
  theme = 'light',
  ...textInputProps
}) => {
  const [isFocused, setIsFocused] = useState(false);
  const [isPasswordVisible, setIsPasswordVisible] = useState(false);

  const isSecure = showPasswordToggle ? !isPasswordVisible : secureTextEntry;

  // Dynamic colors based on theme
  const labelColor = theme === 'dark' ? 'rgba(255, 255, 255, 0.9)' : designSystem.colors.text;
  const inputBgColor = theme === 'dark' ? 'rgba(255, 255, 255, 0.1)' : designSystem.colors.backgroundGray;
  const inputTextColor = theme === 'dark' ? '#FFFFFF' : designSystem.colors.text;
  const placeholderColor = theme === 'dark' ? 'rgba(255, 255, 255, 0.4)' : designSystem.colors.textMuted;
  const focusBgColor = theme === 'dark' ? 'rgba(255, 255, 255, 0.15)' : designSystem.colors.white;
  const iconColor = theme === 'dark' ? 'rgba(255, 255, 255, 0.6)' : designSystem.colors.textSecondary;

  return (
    <View style={[styles.container, containerStyle]}>
      {label && <Text style={[styles.label, { color: labelColor }]}>{label}</Text>}

      <View
        style={[
          styles.inputContainer,
          { backgroundColor: inputBgColor },
          isFocused && [styles.inputContainerFocused, { backgroundColor: focusBgColor }],
          error && styles.inputContainerError,
        ]}
      >
        {leftIcon && <View style={styles.leftIcon}>{leftIcon}</View>}

        <TextInput
          {...textInputProps}
          secureTextEntry={isSecure}
          style={[styles.input, { color: inputTextColor }, leftIcon ? styles.inputWithLeftIcon : undefined]}
          placeholderTextColor={placeholderColor}
          onFocus={() => setIsFocused(true)}
          onBlur={() => setIsFocused(false)}
        />

        {showPasswordToggle && (
          <TouchableOpacity
            style={styles.rightIcon}
            onPress={() => setIsPasswordVisible(!isPasswordVisible)}
          >
            {isPasswordVisible ? (
              <EyeIcon size={20} color={iconColor} />
            ) : (
              <EyeOffIcon size={20} color={iconColor} />
            )}
          </TouchableOpacity>
        )}

        {rightIcon && !showPasswordToggle && (
          <View style={styles.rightIcon}>{rightIcon}</View>
        )}
      </View>

      {error && <Text style={styles.errorText}>{error}</Text>}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    width: '100%',
  },
  label: {
    fontSize: designSystem.typography.fontSize.sm,
    fontWeight: designSystem.typography.fontWeight.medium,
    color: designSystem.colors.text,
    marginBottom: designSystem.spacing.sm,
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: designSystem.colors.backgroundGray,
    borderRadius: designSystem.borderRadius.md,
    borderWidth: 2,
    borderColor: 'transparent',
    height: designSystem.components.input.height.md,
    paddingHorizontal: designSystem.spacing.md,
  },
  inputContainerFocused: {
    borderColor: designSystem.colors.primary,
    backgroundColor: designSystem.colors.white,
  },
  inputContainerError: {
    borderColor: designSystem.colors.error,
  },
  input: {
    flex: 1,
    fontSize: designSystem.typography.fontSize.base,
    color: designSystem.colors.text,
    height: '100%',
  },
  inputWithLeftIcon: {
    marginLeft: designSystem.spacing.sm,
  },
  leftIcon: {
    marginRight: designSystem.spacing.xs,
  },
  rightIcon: {
    marginLeft: designSystem.spacing.xs,
    padding: designSystem.spacing.xs,
  },
  errorText: {
    fontSize: designSystem.typography.fontSize.xs,
    color: designSystem.colors.error,
    marginTop: designSystem.spacing.xs,
    marginLeft: designSystem.spacing.sm,
  },
});
