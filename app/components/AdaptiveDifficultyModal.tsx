/**
 * Adaptive Difficulty Modal
 * Shows encouraging suggestions when user is struggling
 * ADHD-friendly: no shame, pure encouragement
 */

import { LinearGradient } from 'expo-linear-gradient';
import React from 'react';
import {
  Dimensions,
  Modal,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';

import { useTheme } from '../hooks/useTheme';
import { DifficultySuggestion, getSuggestionConfig } from '../services/adaptiveDifficultyService';

const { width } = Dimensions.get('window');

interface AdaptiveDifficultyModalProps {
  visible: boolean;
  suggestion: DifficultySuggestion | null;
  completionRate: number;
  onAction: (suggestion: DifficultySuggestion) => void;
  onDismiss: () => void;
}

export default function AdaptiveDifficultyModal({
  visible,
  suggestion,
  completionRate,
  onAction,
  onDismiss,
}: AdaptiveDifficultyModalProps) {
  const { colors, gradients, isDark } = useTheme();

  if (!suggestion) return null;

  const config = getSuggestionConfig(suggestion);

  return (
    <Modal visible={visible} transparent animationType="fade">
      <View style={styles.overlay}>
        <View style={[styles.container, { backgroundColor: isDark ? 'rgba(15,15,35,0.97)' : 'rgba(255,255,255,0.97)' }]}>
          {/* Emoji */}
          <Text style={styles.emoji}>{config.emoji}</Text>

          {/* Title */}
          <Text style={[styles.title, { color: colors.text }]}>{config.title}</Text>

          {/* Message */}
          <Text style={[styles.message, { color: colors.textSecondary }]}>{config.message}</Text>

          {/* Performance indicator */}
          <View style={[styles.performanceCard, { backgroundColor: colors.glass.background }]}>
            <Text style={[styles.performanceLabel, { color: colors.textSecondary }]}>
              Sua media recente
            </Text>
            <View style={styles.performanceRow}>
              <View style={[styles.performanceBarBg, { backgroundColor: colors.glass.border }]}>
                <LinearGradient
                  colors={
                    completionRate >= 70
                      ? gradients.success.colors as [string, string]
                      : completionRate >= 40
                      ? [colors.coins, colors.coins + 'CC']
                      : gradients.error.colors as [string, string]
                  }
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 0 }}
                  style={[styles.performanceBarFill, { width: `${Math.max(5, completionRate)}%` }]}
                />
              </View>
              <Text style={[styles.performanceValue, { color: colors.text }]}>{completionRate}%</Text>
            </View>
          </View>

          {/* Encouragement text */}
          <Text style={[styles.encouragement, { color: colors.primary }]}>
            Qualquer progresso conta!
          </Text>

          {/* Action button */}
          <TouchableOpacity
            onPress={() => onAction(suggestion)}
            activeOpacity={0.8}
            style={styles.actionWrapper}
          >
            <LinearGradient
              colors={gradients.primary.colors as [string, string]}
              style={styles.actionButton}
            >
              <Text style={styles.actionText}>{config.actionLabel}</Text>
            </LinearGradient>
          </TouchableOpacity>

          {/* Dismiss */}
          <TouchableOpacity onPress={onDismiss} style={styles.dismissButton}>
            <Text style={[styles.dismissText, { color: colors.textSecondary }]}>
              Estou bem, continuar
            </Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.6)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  container: {
    width: width * 0.85,
    borderRadius: 28,
    padding: 28,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 16 },
    shadowOpacity: 0.3,
    shadowRadius: 32,
    elevation: 20,
  },
  emoji: {
    fontSize: 56,
    marginBottom: 12,
  },
  title: {
    fontSize: 24,
    fontWeight: '800',
    textAlign: 'center',
    marginBottom: 8,
  },
  message: {
    fontSize: 15,
    fontWeight: '500',
    textAlign: 'center',
    lineHeight: 22,
    marginBottom: 20,
    paddingHorizontal: 8,
  },
  performanceCard: {
    width: '100%',
    padding: 14,
    borderRadius: 14,
    marginBottom: 12,
  },
  performanceLabel: {
    fontSize: 12,
    fontWeight: '600',
    marginBottom: 8,
  },
  performanceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  performanceBarBg: {
    flex: 1,
    height: 10,
    borderRadius: 5,
    overflow: 'hidden',
  },
  performanceBarFill: {
    height: '100%',
    borderRadius: 5,
  },
  performanceValue: {
    fontSize: 16,
    fontWeight: '800',
    minWidth: 40,
    textAlign: 'right',
  },
  encouragement: {
    fontSize: 14,
    fontWeight: '700',
    marginBottom: 20,
  },
  actionWrapper: {
    width: '100%',
    borderRadius: 16,
    overflow: 'hidden',
    marginBottom: 12,
  },
  actionButton: {
    paddingVertical: 16,
    alignItems: 'center',
    borderRadius: 16,
  },
  actionText: {
    color: '#fff',
    fontSize: 17,
    fontWeight: '800',
  },
  dismissButton: {
    paddingVertical: 8,
  },
  dismissText: {
    fontSize: 14,
    fontWeight: '600',
  },
});
