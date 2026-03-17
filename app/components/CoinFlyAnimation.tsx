/**
 * Coin Fly Animation Component
 * Shows coins arcing from a source position to the top-right coin counter area
 * Uses react-native-reanimated for smooth 60fps performance
 */

import React, { useEffect } from 'react';
import { Dimensions, StyleSheet, View } from 'react-native';
import { designSystem } from '../theme/designSystem';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withSequence,
  withTiming,
} from 'react-native-reanimated';

const { width, height } = Dimensions.get('window');

// Target: top-right area where coin counter lives in StatsHeader
const TARGET_X = width - 60;
const TARGET_Y = 60;

interface CoinFlyAnimationProps {
  show: boolean;
  coinCount?: number;
  /** Y position to start from (default: center of screen) */
  sourceY?: number;
  /** X position to start from (default: center of screen) */
  sourceX?: number;
}

export default function CoinFlyAnimation({
  show,
  coinCount = 8,
  sourceY = height * 0.45,
  sourceX = width / 2,
}: CoinFlyAnimationProps) {
  if (!show) return null;

  const count = Math.min(coinCount, 12);
  const coins = Array.from({ length: count }, (_, i) => i);

  return (
    <View style={styles.container} pointerEvents="none">
      {coins.map((i) => (
        <FlyingCoin
          key={i}
          index={i}
          total={count}
          sourceX={sourceX}
          sourceY={sourceY}
        />
      ))}
    </View>
  );
}

function FlyingCoin({
  index,
  total,
  sourceX,
  sourceY,
}: {
  index: number;
  total: number;
  sourceX: number;
  sourceY: number;
}) {
  const translateX = useSharedValue(0);
  const translateY = useSharedValue(0);
  const scale = useSharedValue(0);
  const opacity = useSharedValue(0);

  // Stagger each coin slightly
  const delay = index * 60;

  // Add random spread at the source position
  const spreadX = (Math.random() - 0.5) * 80;
  const spreadY = (Math.random() - 0.5) * 40;

  // Calculate arc control point (coins go up and right in an arc)
  const midX = sourceX + (TARGET_X - sourceX) * 0.4 + (Math.random() - 0.5) * 60;
  const midY = sourceY - 120 - Math.random() * 80; // arc upward

  const totalDX = TARGET_X - (sourceX + spreadX);
  const totalDY = TARGET_Y - (sourceY + spreadY);

  useEffect(() => {
    // Pop in at source
    scale.value = withDelay(
      delay,
      withSequence(
        withTiming(1.3, { duration: 150, easing: Easing.out(Easing.back(2)) }),
        withTiming(1, { duration: 100 }),
        // Shrink at destination
        withDelay(400, withTiming(0.3, { duration: 200, easing: Easing.in(Easing.quad) }))
      )
    );

    opacity.value = withDelay(
      delay,
      withSequence(
        withTiming(1, { duration: 100 }),
        withDelay(650, withTiming(0, { duration: 100 }))
      )
    );

    // Fly to target in an arc
    translateX.value = withDelay(
      delay + 200,
      withTiming(totalDX, {
        duration: 550,
        easing: Easing.inOut(Easing.cubic),
      })
    );

    translateY.value = withDelay(
      delay + 200,
      withSequence(
        // First half: arc upward
        withTiming(midY - (sourceY + spreadY), {
          duration: 275,
          easing: Easing.out(Easing.quad),
        }),
        // Second half: arc down to target
        withTiming(totalDY, {
          duration: 275,
          easing: Easing.in(Easing.quad),
        })
      )
    );
  }, []);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [
      { translateX: translateX.value },
      { translateY: translateY.value },
      { scale: scale.value },
    ],
    opacity: opacity.value,
  }));

  return (
    <Animated.View
      style={[
        styles.coin,
        {
          left: sourceX + spreadX,
          top: sourceY + spreadY,
        },
        animatedStyle,
      ]}
    >
      {/* Inner coin detail */}
      <View style={styles.coinInner}>
        <View style={styles.coinSymbol} />
      </View>
      {/* Shine highlight */}
      <View style={styles.coinShine} />
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  container: {
    ...StyleSheet.absoluteFillObject,
    zIndex: 10000,
  },
  coin: {
    position: 'absolute',
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: designSystem.colors.xp,
    borderWidth: 2.5,
    borderColor: designSystem.colors.coins,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: designSystem.colors.xp,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.6,
    shadowRadius: 6,
    elevation: 6,
  },
  coinInner: {
    width: 18,
    height: 18,
    borderRadius: 9,
    borderWidth: 1,
    borderColor: designSystem.colors.xpLight,
    justifyContent: 'center',
    alignItems: 'center',
  },
  coinSymbol: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: designSystem.colors.coins,
  },
  coinShine: {
    position: 'absolute',
    top: 3,
    left: 4,
    width: 8,
    height: 5,
    borderRadius: 4,
    backgroundColor: 'rgba(255,255,255,0.45)',
  },
});
