/**
 * Celebration Effects Component
 * Animated confetti, coin drops, and celebration effects
 */

import React, { useEffect } from 'react';
import { Dimensions, StyleSheet, View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';

const { width, height } = Dimensions.get('window');

interface CelebrationEffectsProps {
  show: boolean;
  type?: 'confetti' | 'coins' | 'stars' | 'fireworks';
}

export default function CelebrationEffects({ show, type = 'confetti' }: CelebrationEffectsProps) {
  if (!show) return null;

  if (type === 'coins') {
    return <CoinDropEffect />;
  }

  if (type === 'stars') {
    return <StarBurstEffect />;
  }

  if (type === 'fireworks') {
    return <FireworkEffect />;
  }

  return <ConfettiEffect />;
}

// ============================================================================
// CONFETTI EFFECT
// ============================================================================

function ConfettiEffect() {
  const confettiPieces = Array.from({ length: 30 }, (_, i) => i);

  return (
    <View style={styles.container} pointerEvents="none">
      {confettiPieces.map((i) => (
        <ConfettiPiece key={i} index={i} />
      ))}
    </View>
  );
}

function ConfettiPiece({ index }: { index: number }) {
  const translateY = useSharedValue(-50);
  const translateX = useSharedValue(0);
  const rotate = useSharedValue(0);
  const opacity = useSharedValue(1);

  const colors = ['#FF6B6B', '#4ECDC4', '#45B7D1', '#FFA07A', '#98D8C8', '#F7DC6F', '#BB8FCE'];
  const color = colors[index % colors.length];

  const startX = Math.random() * width;
  const endX = startX + (Math.random() - 0.5) * 200;
  const duration = 2000 + Math.random() * 1000;
  const delay = Math.random() * 500;

  useEffect(() => {
    translateY.value = withDelay(
      delay,
      withTiming(height + 100, {
        duration,
        easing: Easing.out(Easing.quad),
      })
    );

    translateX.value = withDelay(
      delay,
      withTiming(endX - startX, {
        duration,
        easing: Easing.inOut(Easing.quad),
      })
    );

    rotate.value = withDelay(
      delay,
      withRepeat(
        withTiming(360, {
          duration: 1000,
          easing: Easing.linear,
        }),
        -1
      )
    );

    opacity.value = withDelay(
      delay + duration - 500,
      withTiming(0, { duration: 500 })
    );
  }, []);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [
      { translateX: translateX.value },
      { translateY: translateY.value },
      { rotate: `${rotate.value}deg` },
    ],
    opacity: opacity.value,
  }));

  return (
    <Animated.View
      style={[
        styles.confettiPiece,
        {
          left: startX,
          backgroundColor: color,
        },
        animatedStyle,
      ]}
    />
  );
}

// ============================================================================
// COIN DROP EFFECT
// ============================================================================

function CoinDropEffect() {
  const coins = Array.from({ length: 15 }, (_, i) => i);

  return (
    <View style={styles.container} pointerEvents="none">
      {coins.map((i) => (
        <CoinDrop key={i} index={i} />
      ))}
    </View>
  );
}

function CoinDrop({ index }: { index: number }) {
  const translateY = useSharedValue(-50);
  const translateX = useSharedValue(0);
  const scale = useSharedValue(0);
  const opacity = useSharedValue(1);

  const startX = width / 2 + (Math.random() - 0.5) * 100;
  const endX = startX + (Math.random() - 0.5) * 150;
  const delay = index * 50;

  useEffect(() => {
    scale.value = withDelay(
      delay,
      withSequence(
        withTiming(1.2, { duration: 200 }),
        withTiming(1, { duration: 100 })
      )
    );

    translateY.value = withDelay(
      delay,
      withTiming(height / 2, {
        duration: 800,
        easing: Easing.out(Easing.back(1.5)),
      })
    );

    translateX.value = withDelay(
      delay,
      withTiming(endX - startX, {
        duration: 800,
        easing: Easing.out(Easing.quad),
      })
    );

    opacity.value = withDelay(
      delay + 600,
      withTiming(0, { duration: 200 })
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
          left: startX,
        },
        animatedStyle,
      ]}
    />
  );
}

// ============================================================================
// STAR BURST EFFECT
// ============================================================================

function StarBurstEffect() {
  const stars = Array.from({ length: 12 }, (_, i) => i);

  return (
    <View style={styles.container} pointerEvents="none">
      {stars.map((i) => (
        <StarBurst key={i} index={i} total={12} />
      ))}
    </View>
  );
}

function StarBurst({ index, total }: { index: number; total: number }) {
  const translateX = useSharedValue(0);
  const translateY = useSharedValue(0);
  const scale = useSharedValue(0);
  const opacity = useSharedValue(1);

  const angle = (index / total) * Math.PI * 2;
  const distance = 150;

  useEffect(() => {
    scale.value = withSequence(
      withTiming(1, { duration: 300 }),
      withTiming(0.8, { duration: 200 })
    );

    translateX.value = withTiming(Math.cos(angle) * distance, {
      duration: 600,
      easing: Easing.out(Easing.back(2)),
    });

    translateY.value = withTiming(Math.sin(angle) * distance, {
      duration: 600,
      easing: Easing.out(Easing.back(2)),
    });

    opacity.value = withDelay(
      400,
      withTiming(0, { duration: 200 })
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
        styles.star,
        {
          left: width / 2,
          top: height / 3,
        },
        animatedStyle,
      ]}
    />
  );
}

// ============================================================================
// FIREWORK EFFECT
// ============================================================================

function FireworkEffect() {
  const fireworks = Array.from({ length: 3 }, (_, i) => i);

  return (
    <View style={styles.container} pointerEvents="none">
      {fireworks.map((i) => (
        <Firework key={i} index={i} />
      ))}
    </View>
  );
}

function Firework({ index }: { index: number }) {
  const particles = Array.from({ length: 20 }, (_, i) => i);
  const centerX = width / 4 + (index * width) / 3;
  const centerY = height / 4 + Math.random() * (height / 4);
  const delay = index * 400;

  return (
    <>
      {particles.map((i) => (
        <FireworkParticle
          key={i}
          index={i}
          total={particles.length}
          centerX={centerX}
          centerY={centerY}
          delay={delay}
        />
      ))}
    </>
  );
}

function FireworkParticle({
  index,
  total,
  centerX,
  centerY,
  delay,
}: {
  index: number;
  total: number;
  centerX: number;
  centerY: number;
  delay: number;
}) {
  const translateX = useSharedValue(0);
  const translateY = useSharedValue(0);
  const opacity = useSharedValue(1);

  const angle = (index / total) * Math.PI * 2;
  const distance = 80 + Math.random() * 40;

  useEffect(() => {
    translateX.value = withDelay(
      delay,
      withTiming(Math.cos(angle) * distance, {
        duration: 800,
        easing: Easing.out(Easing.quad),
      })
    );

    translateY.value = withDelay(
      delay,
      withTiming(Math.sin(angle) * distance, {
        duration: 800,
        easing: Easing.out(Easing.quad),
      })
    );

    opacity.value = withDelay(
      delay + 400,
      withTiming(0, { duration: 400 })
    );
  }, []);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [
      { translateX: translateX.value },
      { translateY: translateY.value },
    ],
    opacity: opacity.value,
  }));

  const colors = ['#FFD700', '#FF6B6B', '#4ECDC4', '#FFA07A', '#F7DC6F'];
  const color = colors[index % colors.length];

  return (
    <Animated.View
      style={[
        styles.particle,
        {
          left: centerX,
          top: centerY,
          backgroundColor: color,
        },
        animatedStyle,
      ]}
    />
  );
}

const styles = StyleSheet.create({
  container: {
    ...StyleSheet.absoluteFillObject,
    zIndex: 9999,
  },
  confettiPiece: {
    position: 'absolute',
    width: 10,
    height: 10,
    borderRadius: 2,
  },
  coin: {
    position: 'absolute',
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: '#FFD700',
    borderWidth: 2,
    borderColor: '#FFA500',
  },
  star: {
    position: 'absolute',
    width: 20,
    height: 20,
    backgroundColor: '#FFD700',
    transform: [{ rotate: '45deg' }],
  },
  particle: {
    position: 'absolute',
    width: 6,
    height: 6,
    borderRadius: 3,
  },
});
