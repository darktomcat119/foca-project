/**
 * Mystery Box Opening Modal
 * Animated reveal with rarity-based effects
 */

import { LinearGradient } from 'expo-linear-gradient';
import React, { useEffect, useState } from 'react';
import {
  Dimensions,
  Modal,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import Animated, {
  Easing,
  interpolate,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';

import { MysteryBox } from '../types/gamification';
import { useTheme } from '../hooks/useTheme';
import { openMysteryBox, markBoxOpened } from '../services/mysteryBoxService';
import { gamificationSounds } from '../services/soundService';
import gamificationHaptics from '../utils/hapticFeedback';

const { width } = Dimensions.get('window');

interface MysteryBoxModalProps {
  visible: boolean;
  box: MysteryBox | null;
  userId: string;
  onClose: () => void;
}

const RARITY_CONFIG = {
  common: { emoji: '📦', label: 'Comum', colors: ['#6B7280', '#9CA3AF'] as [string, string] },
  rare: { emoji: '🎁', label: 'Raro', colors: ['#3B82F6', '#60A5FA'] as [string, string] },
  epic: { emoji: '💎', label: 'Épico', colors: ['#8B5CF6', '#A78BFA'] as [string, string] },
  legendary: { emoji: '👑', label: 'Lendário', colors: ['#F59E0B', '#FBBF24'] as [string, string] },
};

export default function MysteryBoxModal({ visible, box, userId, onClose }: MysteryBoxModalProps) {
  const { colors, gradients, isDark } = useTheme();
  const [isOpening, setIsOpening] = useState(false);
  const [isRevealed, setIsRevealed] = useState(false);
  const [rewards, setRewards] = useState<{ type: string; amount: number; label: string }[]>([]);

  // Animations
  const boxScale = useSharedValue(0);
  const boxRotate = useSharedValue(0);
  const boxShake = useSharedValue(0);
  const glowOpacity = useSharedValue(0);
  const revealScale = useSharedValue(0);
  const rewardOpacity = useSharedValue(0);

  useEffect(() => {
    if (visible && box) {
      // Reset state
      setIsOpening(false);
      setIsRevealed(false);
      setRewards([]);

      // Entry animation
      boxScale.value = withSpring(1, { damping: 12, stiffness: 100 });
      glowOpacity.value = withTiming(0.6, { duration: 800 });
    } else {
      boxScale.value = 0;
      glowOpacity.value = 0;
      revealScale.value = 0;
      rewardOpacity.value = 0;
    }
  }, [visible, box]);

  const handleOpen = async () => {
    if (!box || isOpening) return;
    setIsOpening(true);

    // Shake animation
    gamificationSounds.mysteryBoxOpen();
    gamificationHaptics.powerUpPurchased();

    boxShake.value = withSequence(
      withTiming(-10, { duration: 60 }),
      withTiming(10, { duration: 60 }),
      withTiming(-8, { duration: 60 }),
      withTiming(8, { duration: 60 }),
      withTiming(-5, { duration: 60 }),
      withTiming(5, { duration: 60 }),
      withTiming(0, { duration: 60 })
    );

    // Rotate and scale up
    boxRotate.value = withSequence(
      withTiming(10, { duration: 200 }),
      withTiming(-10, { duration: 200 }),
      withTiming(0, { duration: 200 })
    );

    // Wait for shake, then burst open
    await new Promise(resolve => setTimeout(resolve, 600));

    // Explosion effect
    glowOpacity.value = withTiming(1, { duration: 300 });
    boxScale.value = withTiming(1.3, { duration: 200, easing: Easing.out(Easing.cubic) });

    await new Promise(resolve => setTimeout(resolve, 300));
    boxScale.value = withTiming(0, { duration: 200 });

    // Open the box and get rewards
    const result = await openMysteryBox(userId, box);
    await markBoxOpened(userId, box.id);

    if (result.success) {
      setRewards(result.rewards);
      gamificationHaptics.celebration();
      gamificationSounds.celebration();
    }

    // Reveal rewards
    await new Promise(resolve => setTimeout(resolve, 300));
    setIsRevealed(true);
    revealScale.value = withSpring(1, { damping: 10 });
    rewardOpacity.value = withDelay(200, withTiming(1, { duration: 400 }));
  };

  const boxAnimStyle = useAnimatedStyle(() => ({
    transform: [
      { scale: boxScale.value },
      { rotate: `${boxRotate.value}deg` },
      { translateX: boxShake.value },
    ],
  }));

  const glowAnimStyle = useAnimatedStyle(() => ({
    opacity: glowOpacity.value,
    transform: [{ scale: interpolate(glowOpacity.value, [0, 1], [0.8, 1.5]) }],
  }));

  const revealAnimStyle = useAnimatedStyle(() => ({
    transform: [{ scale: revealScale.value }],
  }));

  const rewardAnimStyle = useAnimatedStyle(() => ({
    opacity: rewardOpacity.value,
  }));

  if (!box) return null;
  const config = RARITY_CONFIG[box.rarity];

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={styles.overlay}>
        <View style={[styles.container, { backgroundColor: isDark ? 'rgba(15,15,35,0.95)' : 'rgba(255,255,255,0.95)' }]}>
          {!isRevealed ? (
            // BOX VIEW
            <View style={styles.boxSection}>
              <Text style={[styles.title, { color: colors.text }]}>Caixa Misteriosa!</Text>

              <LinearGradient
                colors={config.colors}
                style={styles.rarityBadge}
              >
                <Text style={styles.rarityText}>{config.label}</Text>
              </LinearGradient>

              {/* Glow effect */}
              <Animated.View style={[styles.glow, glowAnimStyle, { backgroundColor: config.colors[0] + '40' }]} />

              {/* Box */}
              <Animated.View style={[styles.boxContainer, boxAnimStyle]}>
                <Text style={styles.boxEmoji}>{config.emoji}</Text>
              </Animated.View>

              <TouchableOpacity
                onPress={handleOpen}
                disabled={isOpening}
                activeOpacity={0.8}
                style={styles.openButtonWrapper}
              >
                <LinearGradient
                  colors={isOpening ? ['#6B7280', '#9CA3AF'] : config.colors}
                  style={styles.openButton}
                >
                  <Text style={styles.openButtonText}>
                    {isOpening ? 'Abrindo...' : 'Abrir Caixa'}
                  </Text>
                </LinearGradient>
              </TouchableOpacity>
            </View>
          ) : (
            // REWARDS VIEW
            <Animated.View style={[styles.rewardsSection, revealAnimStyle]}>
              <Text style={styles.revealEmoji}>🎉</Text>
              <Text style={[styles.title, { color: colors.text }]}>Recompensas!</Text>

              <LinearGradient colors={config.colors} style={styles.rarityBadge}>
                <Text style={styles.rarityText}>Caixa {config.label}</Text>
              </LinearGradient>

              <Animated.View style={[styles.rewardsList, rewardAnimStyle]}>
                {rewards.map((reward, i) => (
                  <View key={i} style={[styles.rewardCard, { backgroundColor: colors.glass.backgroundStrong, borderColor: colors.glass.border }]}>
                    <Text style={styles.rewardIcon}>
                      {reward.type === 'coins' ? '🪙' : reward.type === 'xp' ? '⭐' : '⚡'}
                    </Text>
                    <Text style={[styles.rewardLabel, { color: colors.text }]}>{reward.label}</Text>
                  </View>
                ))}
              </Animated.View>

              <TouchableOpacity onPress={onClose} activeOpacity={0.8} style={styles.openButtonWrapper}>
                <LinearGradient colors={gradients.primary.colors as [string, string]} style={styles.openButton}>
                  <Text style={styles.openButtonText}>Incrível!</Text>
                </LinearGradient>
              </TouchableOpacity>
            </Animated.View>
          )}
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
  boxSection: { alignItems: 'center', width: '100%' },
  title: { fontSize: 28, fontWeight: '800', marginBottom: 12 },
  rarityBadge: { paddingHorizontal: 16, paddingVertical: 6, borderRadius: 12, marginBottom: 32 },
  rarityText: { color: '#fff', fontSize: 14, fontWeight: '700', textTransform: 'uppercase', letterSpacing: 1 },
  glow: { position: 'absolute', width: 200, height: 200, borderRadius: 100, top: '30%' },
  boxContainer: { marginBottom: 40 },
  boxEmoji: { fontSize: 100 },
  openButtonWrapper: { width: '100%', borderRadius: 16, overflow: 'hidden' },
  openButton: { paddingVertical: 18, alignItems: 'center', borderRadius: 16 },
  openButtonText: { color: '#fff', fontSize: 20, fontWeight: '800' },

  // Rewards
  rewardsSection: { alignItems: 'center', width: '100%' },
  revealEmoji: { fontSize: 60, marginBottom: 8 },
  rewardsList: { width: '100%', gap: 12, marginVertical: 24 },
  rewardCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    padding: 16,
    borderRadius: 16,
    borderWidth: 1,
  },
  rewardIcon: { fontSize: 28 },
  rewardLabel: { fontSize: 18, fontWeight: '700' },
});
