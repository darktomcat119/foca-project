/**
 * Comeback/Welcome Back Modal
 * Shows when a lapsed user returns with bonus rewards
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
import { ComebackBonus } from '../services/comebackService';

const { width } = Dimensions.get('window');

interface ComebackModalProps {
  visible: boolean;
  bonus: ComebackBonus | null;
  onClaim: () => void;
}

export default function ComebackModal({ visible, bonus, onClaim }: ComebackModalProps) {
  const { colors, gradients, isDark } = useTheme();

  if (!bonus) return null;

  const bgGradients: Record<string, [string, string]> = {
    short:  gradients.info.colors as [string, string],
    medium: gradients.achievement.colors as [string, string],
    long:   gradients.coins.colors as [string, string],
  };

  const typeColors = bgGradients[bonus.type] || bgGradients.short;

  return (
    <Modal visible={visible} transparent animationType="fade">
      <View style={styles.overlay}>
        <View style={[styles.container, { backgroundColor: isDark ? 'rgba(15,15,35,0.97)' : 'rgba(255,255,255,0.97)' }]}>
          <Text style={styles.emoji}>{bonus.emoji}</Text>
          <Text style={[styles.title, { color: colors.text }]}>{bonus.title}</Text>
          <Text style={[styles.message, { color: colors.textSecondary }]}>{bonus.message}</Text>

          {/* Rewards */}
          <View style={styles.rewardsRow}>
            <LinearGradient colors={typeColors} style={styles.rewardBadge}>
              <Text style={styles.rewardEmoji}>🪙</Text>
              <Text style={styles.rewardText}>+{bonus.coins} moedas</Text>
            </LinearGradient>
            <LinearGradient colors={typeColors} style={styles.rewardBadge}>
              <Text style={styles.rewardEmoji}>⭐</Text>
              <Text style={styles.rewardText}>+{bonus.xp} XP</Text>
            </LinearGradient>
          </View>

          {bonus.daysAway > 0 && (
            <Text style={[styles.daysText, { color: colors.textSecondary }]}>
              {bonus.daysAway} {bonus.daysAway === 1 ? 'dia' : 'dias'} longe
            </Text>
          )}

          <TouchableOpacity onPress={onClaim} activeOpacity={0.8} style={styles.buttonWrapper}>
            <LinearGradient
              colors={gradients.primary.colors as [string, string]}
              style={styles.claimButton}
            >
              <Text style={styles.claimButtonText}>Resgatar Presente!</Text>
            </LinearGradient>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.7)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  container: {
    width: width * 0.85,
    borderRadius: 28,
    padding: 32,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 16 },
    shadowOpacity: 0.3,
    shadowRadius: 32,
    elevation: 20,
  },
  emoji: {
    fontSize: 64,
    marginBottom: 16,
  },
  title: {
    fontSize: 26,
    fontWeight: '800',
    textAlign: 'center',
    marginBottom: 8,
  },
  message: {
    fontSize: 16,
    fontWeight: '500',
    textAlign: 'center',
    lineHeight: 24,
    marginBottom: 24,
  },
  rewardsRow: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 16,
  },
  rewardBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 16,
  },
  rewardEmoji: {
    fontSize: 18,
  },
  rewardText: {
    color: '#fff',
    fontSize: 15,
    fontWeight: '700',
  },
  daysText: {
    fontSize: 13,
    fontWeight: '500',
    marginBottom: 20,
  },
  buttonWrapper: {
    width: '100%',
    borderRadius: 16,
    overflow: 'hidden',
  },
  claimButton: {
    paddingVertical: 18,
    alignItems: 'center',
    borderRadius: 16,
  },
  claimButtonText: {
    color: '#fff',
    fontSize: 20,
    fontWeight: '800',
  },
});
