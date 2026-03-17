/**
 * Animated XP Progress Bar - Modern Design
 * Smooth animated progress bar with gradient fill and shine effect
 */

import { LinearGradient } from 'expo-linear-gradient';
import React, { useEffect } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import { useTheme } from '../hooks/useTheme';

interface AnimatedXPBarProps {
  currentXP: number;
  xpToNext: number;
  level: number;
  showLabels?: boolean;
}

export default function AnimatedXPBar({
  currentXP,
  xpToNext,
  level,
  showLabels = true,
}: AnimatedXPBarProps) {
  const { colors, gradients, isDark } = useTheme();
  const progressWidth = useSharedValue(0);
  const shinePosition = useSharedValue(-100);
  const scale = useSharedValue(1);

  // Calculate progress percentage
  const totalXPForLevel = currentXP + xpToNext;
  const progressPercentage =
    totalXPForLevel > 0 ? (currentXP / totalXPForLevel) * 100 : 0;

  useEffect(() => {
    // Animate progress bar width
    progressWidth.value = withDelay(
      300,
      withTiming(progressPercentage, {
        duration: 1000,
        easing: Easing.out(Easing.cubic),
      })
    );

    // Shine effect that moves across the bar
    shinePosition.value = withDelay(
      500,
      withRepeat(
        withSequence(
          withTiming(100, {
            duration: 2000,
            easing: Easing.inOut(Easing.quad),
          }),
          withDelay(3000, withTiming(-100, { duration: 0 }))
        ),
        -1
      )
    );

    // Subtle pulse when bar updates
    if (progressPercentage > 0) {
      scale.value = withSequence(
        withTiming(1.02, { duration: 200 }),
        withTiming(1, { duration: 200 })
      );
    }
  }, [progressPercentage]);

  const animatedBarStyle = useAnimatedStyle(() => ({
    width: `${progressWidth.value}%`,
    transform: [{ scale: scale.value }],
  }));

  const animatedShineStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: shinePosition.value }],
  }));

  return (
    <View style={styles.container}>
      {showLabels && (
        <View style={styles.labelsRow}>
          <View style={styles.xpLabelContainer}>
            <Text style={[styles.currentXPLabel, { color: colors.xp }]}>
              {Math.floor(currentXP)}
            </Text>
            <Text style={[styles.xpSuffix, { color: colors.textSecondary }]}>
              {' '}XP
            </Text>
          </View>
          <View style={[styles.levelPill, { backgroundColor: colors.xpLight }]}>
            <Text style={[styles.levelLabel, { color: colors.xp }]}>
              Nivel {level}
            </Text>
          </View>
          <Text style={[styles.nextLevelLabel, { color: colors.textMuted }]}>
            {xpToNext > 0 ? `${Math.floor(xpToNext)} p/ proximo` : 'MAX'}
          </Text>
        </View>
      )}

      <View style={styles.progressBarContainer}>
        {/* Background Track */}
        <View
          style={[
            styles.progressBarBackground,
            {
              backgroundColor: isDark ? colors.border : '#E8EDF2',
              borderColor: isDark ? colors.borderLight : '#D1D9E0',
            },
          ]}
        >
          {/* Animated Fill with Gradient */}
          <Animated.View style={[styles.progressBarFill, animatedBarStyle]}>
            <LinearGradient
              colors={gradients.xp.colors as [string, string]}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
              style={StyleSheet.absoluteFill}
            />
            {/* Shine effect overlay */}
            <Animated.View style={[styles.shine, animatedShineStyle]}>
              <LinearGradient
                colors={[
                  'rgba(255, 255, 255, 0)',
                  isDark ? 'rgba(255, 255, 255, 0.2)' : 'rgba(255, 255, 255, 0.5)',
                  'rgba(255, 255, 255, 0)',
                ]}
                start={{ x: 0, y: 0.5 }}
                end={{ x: 1, y: 0.5 }}
                style={StyleSheet.absoluteFill}
              />
            </Animated.View>
          </Animated.View>

          {/* Milestone markers */}
          <View style={styles.milestoneContainer}>
            {[25, 50, 75].map((milestone) => (
              <View
                key={milestone}
                style={[
                  styles.milestone,
                  {
                    left: `${milestone}%`,
                    backgroundColor:
                      progressPercentage >= milestone
                        ? 'rgba(255, 255, 255, 0.5)'
                        : isDark
                        ? 'rgba(255, 255, 255, 0.1)'
                        : 'rgba(0, 0, 0, 0.1)',
                  },
                ]}
              />
            ))}
          </View>
        </View>

        {/* Percentage label (if enough space) */}
        {progressPercentage > 20 && (
          <View style={styles.percentageContainer}>
            <Text style={styles.percentageText}>
              {Math.round(progressPercentage)}%
            </Text>
          </View>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    width: '100%',
  },
  labelsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  xpLabelContainer: {
    flexDirection: 'row',
    alignItems: 'baseline',
  },
  currentXPLabel: {
    fontSize: 20,
    fontWeight: '800',
  },
  xpSuffix: {
    fontSize: 14,
    fontWeight: '600',
  },
  levelPill: {
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 12,
  },
  levelLabel: {
    fontSize: 12,
    fontWeight: '700',
  },
  nextLevelLabel: {
    fontSize: 12,
    fontWeight: '500',
  },
  progressBarContainer: {
    position: 'relative',
  },
  progressBarBackground: {
    height: 28,
    borderRadius: 14,
    overflow: 'hidden',
    borderWidth: 1,
  },
  progressBarFill: {
    height: '100%',
    borderRadius: 14,
    overflow: 'hidden',
    position: 'relative',
  },
  shine: {
    position: 'absolute',
    top: 0,
    left: 0,
    bottom: 0,
    width: '40%',
  },
  milestoneContainer: {
    ...StyleSheet.absoluteFillObject,
    flexDirection: 'row',
  },
  milestone: {
    position: 'absolute',
    width: 2,
    height: '60%',
    top: '20%',
    borderRadius: 1,
  },
  percentageContainer: {
    position: 'absolute',
    left: 12,
    top: 0,
    bottom: 0,
    justifyContent: 'center',
  },
  percentageText: {
    fontSize: 12,
    fontWeight: '800',
    color: '#FFFFFF',
    textShadowColor: 'rgba(0, 0, 0, 0.3)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 2,
  },
});
