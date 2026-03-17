/**
 * Stats Header Component - Premium Luxury Design
 * Displays user's XP, level, coins, and streak with elegant animations
 */

import { BlurView } from 'expo-blur';
import { LinearGradient } from 'expo-linear-gradient';
import React, { useEffect } from 'react';
import { Platform, StyleSheet, Text, View } from 'react-native';
import Animated, {
  Easing,
  interpolate,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import { useTheme } from '../hooks/useTheme';
import { calculateLevel } from '../services/gamificationService';
import { CoinIcon, StarIcon, FlameIcon, TieredFlameIcon, getStreakTier } from './icons';

interface StatsHeaderProps {
  xp: number;
  coins: number;
  streak: number;
  compact?: boolean;
}

export default function StatsHeader({
  xp,
  coins,
  streak,
  compact = false,
}: StatsHeaderProps) {
  const { colors, gradients, isDark } = useTheme();
  const { level, xpToNext } = calculateLevel(xp);

  // Animations
  const levelGlow = useSharedValue(0);
  const coinShine = useSharedValue(0);
  const progressWidth = useSharedValue(0);

  // Calculate progress percentage
  const totalXPForLevel = xp + xpToNext;
  const progressPercentage = totalXPForLevel > 0 ? (xp / totalXPForLevel) * 100 : 0;

  useEffect(() => {
    // Level badge glow animation
    levelGlow.value = withRepeat(
      withSequence(
        withTiming(1, { duration: 2000, easing: Easing.inOut(Easing.ease) }),
        withTiming(0, { duration: 2000, easing: Easing.inOut(Easing.ease) })
      ),
      -1,
      true
    );

    // Coin shine animation
    coinShine.value = withRepeat(
      withSequence(
        withTiming(1, { duration: 1500, easing: Easing.inOut(Easing.ease) }),
        withTiming(0, { duration: 1500, easing: Easing.inOut(Easing.ease) })
      ),
      -1,
      true
    );

    // Progress bar animation
    progressWidth.value = withTiming(progressPercentage, {
      duration: 1000,
      easing: Easing.out(Easing.cubic),
    });
  }, [progressPercentage]);

  const levelGlowStyle = useAnimatedStyle(() => ({
    opacity: interpolate(levelGlow.value, [0, 1], [0.85, 1]),
    transform: [{ scale: interpolate(levelGlow.value, [0, 1], [1, 1.02]) }],
  }));

  const coinShineStyle = useAnimatedStyle(() => ({
    opacity: interpolate(coinShine.value, [0, 1], [0.9, 1]),
  }));

  const progressAnimatedStyle = useAnimatedStyle(() => ({
    width: `${progressWidth.value}%`,
  }));

  if (compact) {
    return (
      <View style={[styles.compactContainer, { backgroundColor: colors.glass.backgroundStrong }]}>
        <View style={styles.compactStat}>
          <CoinIcon size={20} />
          <Text style={[styles.compactValue, { color: colors.text }]}>{coins}</Text>
        </View>
        <View style={[styles.compactDivider, { backgroundColor: colors.border }]} />
        <View style={styles.compactStat}>
          <StarIcon size={20} />
          <Text style={[styles.compactValue, { color: colors.text }]}>Nv {level}</Text>
        </View>
        <View style={[styles.compactDivider, { backgroundColor: colors.border }]} />
        <View style={styles.compactStat}>
          <TieredFlameIcon size={20} streak={streak} />
          <Text style={[styles.compactValue, { color: colors.text }]}>{streak}</Text>
        </View>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {/* Soft outer glow */}
      <View style={[styles.outerGlow, { backgroundColor: colors.primary + '08' }]} />

      {/* Glass Background */}
      <View style={[styles.cardInner, { borderColor: isDark ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.06)' }]}>
        {Platform.OS === 'ios' && (
          <BlurView
            intensity={isDark ? 40 : 25}
            tint={isDark ? 'dark' : 'light'}
            style={StyleSheet.absoluteFill}
          />
        )}
        <LinearGradient
          colors={isDark
            ? ['rgba(28,32,45,0.94)', 'rgba(20,22,32,0.96)']
            : ['rgba(255,255,255,0.96)', 'rgba(250,252,255,0.94)']}
          style={StyleSheet.absoluteFill}
        />

        {/* Content */}
        <View style={styles.content}>
          {/* Top Row: Level Badge and Coins */}
          <View style={styles.topRow}>
            {/* Level Badge with Premium Design */}
            <Animated.View style={[styles.levelBadgeWrapper, levelGlowStyle]}>
              <LinearGradient
                colors={gradients.primary.colors as [string, string]}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={styles.levelBadge}
              >
                <View style={styles.levelIconContainer}>
                  <StarIcon size={18} />
                </View>
                <Text style={styles.levelText}>Nv {level}</Text>
              </LinearGradient>
            </Animated.View>

            {/* Coins Badge with Shine */}
            <Animated.View style={[styles.coinsBadgeWrapper, coinShineStyle]}>
              <LinearGradient
                colors={isDark
                  ? ['rgba(255,193,7,0.18)', 'rgba(255,160,0,0.12)']
                  : ['rgba(255,193,7,0.15)', 'rgba(255,160,0,0.1)']}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={styles.coinsBadge}
              >
                <View style={styles.coinsIconWrapper}>
                  <CoinIcon size={22} />
                </View>
                <Text style={[styles.coinsValue, { color: colors.coins }]}>{coins}</Text>
              </LinearGradient>
            </Animated.View>
          </View>

          {/* XP Progress Section */}
          <View style={styles.xpSection}>
            {/* XP Labels */}
            <View style={styles.xpLabelsRow}>
              <View style={styles.xpValueContainer}>
                <Text style={[styles.xpValue, { color: colors.text }]}>{Math.floor(xp)}</Text>
                <Text style={[styles.xpSuffix, { color: colors.textMuted }]}> XP</Text>
              </View>
              <Text style={[styles.xpToNext, { color: colors.textMuted }]}>
                {xpToNext > 0 ? `${Math.floor(xpToNext)} restante` : 'MAX'}
              </Text>
            </View>

            {/* Progress Bar with Premium Design */}
            <View style={[styles.progressTrack, { backgroundColor: isDark ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.04)' }]}>
              <Animated.View style={[styles.progressFill, progressAnimatedStyle]}>
                <LinearGradient
                  colors={gradients.xp.colors as [string, string]}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 0 }}
                  style={styles.progressGradient}
                >
                  {/* Shine effect */}
                  <View style={styles.progressShine} />
                </LinearGradient>
              </Animated.View>

              {/* Progress percentage */}
              <View style={styles.progressTextContainer}>
                <Text style={[styles.progressText, { color: progressPercentage > 25 ? '#FFF' : colors.textMuted }]}>
                  {Math.round(progressPercentage)}%
                </Text>
              </View>
            </View>
          </View>

          {/* Streak Badge */}
          {streak > 0 && (() => {
            const tier = getStreakTier(streak);
            const tierGradients: Record<string, [string, string]> = {
              default: gradients.streak.colors as [string, string],
              bronze: ['#BF360C', '#E64A19'],
              silver: ['#546E7A', '#78909C'],
              gold: ['#E65100', '#FF9800'],
              diamond: ['#1565C0', '#42A5F5'],
              eternal: ['#7B1FA2', '#CE93D8'],
            };
            return (
              <View style={styles.streakRow}>
                <LinearGradient
                  colors={tierGradients[tier.name] || tierGradients.default}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 0 }}
                  style={styles.streakBadge}
                >
                  <TieredFlameIcon size={18} streak={streak} />
                  <Text style={styles.streakText}>
                    {streak} {streak === 1 ? 'dia' : 'dias'} de sequencia
                  </Text>
                </LinearGradient>
              </View>
            );
          })()}
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  // Main container
  container: {
    position: 'relative',
  },
  outerGlow: {
    position: 'absolute',
    top: -6,
    left: -6,
    right: -6,
    bottom: -6,
    borderRadius: 26,
  },
  cardInner: {
    borderRadius: 20,
    overflow: 'hidden',
    borderWidth: 1,
    // Premium shadow
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 16,
    elevation: 8,
  },
  content: {
    padding: 16,
  },

  // Top Row
  topRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 14,
  },

  // Level Badge
  levelBadgeWrapper: {
    shadowColor: '#6366F1',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 5,
  },
  levelBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 12,
    gap: 6,
  },
  levelIconContainer: {
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: 'rgba(255,255,255,0.2)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  levelText: {
    fontSize: 15,
    fontWeight: '800',
    color: '#FFFFFF',
    letterSpacing: 0.3,
  },

  // Coins Badge
  coinsBadgeWrapper: {
    shadowColor: '#FFC107',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 6,
    elevation: 4,
  },
  coinsBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 12,
    gap: 6,
  },
  coinsIconWrapper: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: 'rgba(255,193,7,0.12)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  coinsValue: {
    fontSize: 17,
    fontWeight: '800',
    letterSpacing: 0.2,
  },

  // XP Section
  xpSection: {
    marginBottom: 12,
  },
  xpLabelsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  xpValueContainer: {
    flexDirection: 'row',
    alignItems: 'baseline',
  },
  xpValue: {
    fontSize: 20,
    fontWeight: '800',
  },
  xpSuffix: {
    fontSize: 12,
    fontWeight: '600',
  },
  xpToNext: {
    fontSize: 11,
    fontWeight: '500',
  },

  // Progress Bar
  progressTrack: {
    height: 20,
    borderRadius: 10,
    overflow: 'hidden',
    position: 'relative',
  },
  progressFill: {
    position: 'absolute',
    top: 0,
    left: 0,
    bottom: 0,
    borderRadius: 10,
    overflow: 'hidden',
  },
  progressGradient: {
    flex: 1,
    borderRadius: 10,
    position: 'relative',
  },
  progressShine: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: '45%',
    backgroundColor: 'rgba(255,255,255,0.18)',
    borderTopLeftRadius: 10,
    borderTopRightRadius: 10,
  },
  progressTextContainer: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    justifyContent: 'center',
    alignItems: 'center',
  },
  progressText: {
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 0.4,
  },

  // Streak
  streakRow: {
    alignItems: 'center',
  },
  streakBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 16,
    gap: 6,
    shadowColor: '#F97316',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 6,
    elevation: 4,
  },
  streakText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#FFFFFF',
    letterSpacing: 0.2,
  },

  // Compact version
  compactContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    paddingHorizontal: 20,
    borderRadius: 16,
    gap: 16,
  },
  compactStat: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  compactValue: {
    fontSize: 16,
    fontWeight: '700',
  },
  compactDivider: {
    width: 1,
    height: 20,
  },
});
