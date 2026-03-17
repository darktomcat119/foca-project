import React, { useEffect, useMemo, useRef } from 'react';
import { Animated, Dimensions, StyleSheet, View } from 'react-native';

const { width, height } = Dimensions.get('window');

interface ParticleData {
  id: number;
  delay: number;
  startX: number;
  startY: number;
  color: string;
  size: number;
  angle: number;
  distance: number;
}

const Particle = React.memo(({ data }: { data: ParticleData }) => {
  const translateX = useRef(new Animated.Value(0)).current;
  const translateY = useRef(new Animated.Value(0)).current;
  const opacity = useRef(new Animated.Value(0)).current;
  const scale = useRef(new Animated.Value(0)).current;

  const endX = Math.cos(data.angle) * data.distance;
  const endY = Math.sin(data.angle) * data.distance - 50;

  useEffect(() => {
    let isMounted = true;

    const animate = () => {
      if (!isMounted) return;

      translateX.setValue(0);
      translateY.setValue(0);
      opacity.setValue(0);
      scale.setValue(0);

      Animated.sequence([
        Animated.delay(data.delay),
        Animated.parallel([
          Animated.timing(translateX, {
            toValue: endX,
            duration: 1200,
            useNativeDriver: true,
          }),
          Animated.timing(translateY, {
            toValue: endY,
            duration: 1200,
            useNativeDriver: true,
          }),
          Animated.sequence([
            Animated.timing(opacity, {
              toValue: 1,
              duration: 200,
              useNativeDriver: true,
            }),
            Animated.delay(600),
            Animated.timing(opacity, {
              toValue: 0,
              duration: 400,
              useNativeDriver: true,
            }),
          ]),
          Animated.sequence([
            Animated.spring(scale, {
              toValue: 1,
              tension: 100,
              friction: 5,
              useNativeDriver: true,
            }),
            Animated.timing(scale, {
              toValue: 0.3,
              duration: 800,
              useNativeDriver: true,
            }),
          ]),
        ]),
      ]).start(() => {
        if (isMounted) {
          setTimeout(animate, 1500 + Math.random() * 1500);
        }
      });
    };

    animate();

    return () => {
      isMounted = false;
    };
  }, []);

  return (
    <Animated.View
      style={[
        styles.particle,
        {
          left: data.startX,
          top: data.startY,
          width: data.size,
          height: data.size,
          borderRadius: data.size / 2,
          backgroundColor: data.color,
          opacity,
          transform: [{ translateX }, { translateY }, { scale }],
        },
      ]}
    />
  );
});

interface SparkleData {
  id: number;
  delay: number;
  x: number;
  y: number;
}

const Sparkle = React.memo(({ data }: { data: SparkleData }) => {
  const opacity = useRef(new Animated.Value(0)).current;
  const scale = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    let isMounted = true;

    const animate = () => {
      if (!isMounted) return;

      opacity.setValue(0);
      scale.setValue(0);

      Animated.sequence([
        Animated.delay(data.delay + Math.random() * 500),
        Animated.parallel([
          Animated.sequence([
            Animated.timing(opacity, {
              toValue: 1,
              duration: 300,
              useNativeDriver: true,
            }),
            Animated.timing(opacity, {
              toValue: 0,
              duration: 300,
              useNativeDriver: true,
            }),
          ]),
          Animated.sequence([
            Animated.spring(scale, {
              toValue: 1.2,
              tension: 100,
              friction: 3,
              useNativeDriver: true,
            }),
            Animated.timing(scale, {
              toValue: 0,
              duration: 300,
              useNativeDriver: true,
            }),
          ]),
        ]),
      ]).start(() => {
        if (isMounted) {
          setTimeout(animate, 1000 + Math.random() * 2000);
        }
      });
    };

    animate();

    return () => {
      isMounted = false;
    };
  }, []);

  return (
    <Animated.View
      style={[
        styles.sparkle,
        {
          left: data.x,
          top: data.y,
          opacity,
          transform: [{ scale }],
        },
      ]}
    >
      <View style={styles.sparkleInner} />
      <View style={[styles.sparkleArm, styles.sparkleArmH]} />
      <View style={[styles.sparkleArm, styles.sparkleArmV]} />
    </Animated.View>
  );
});

interface FireworksEffectProps {
  active?: boolean;
}

export default function FireworksEffect({ active = true }: FireworksEffectProps) {
  // Pre-generate all particle data to avoid recalculation on re-renders
  const particlesData = useMemo(() => {
    const colors1 = ['#FFD700', '#FFA500', '#FF6B35', '#FFEB3B'];
    const colors2 = ['#FF6B9D', '#CE82FF', '#9C27B0', '#E91E63'];
    const colors3 = ['#58CC02', '#1CB0F6', '#00BCD4', '#4CAF50'];

    const bursts = [
      { x: width * 0.2, y: height * 0.25, colors: colors1, count: 10, baseDelay: 0 },
      { x: width * 0.8, y: height * 0.2, colors: colors2, count: 10, baseDelay: 500 },
      { x: width * 0.5, y: height * 0.15, colors: colors3, count: 10, baseDelay: 1000 },
      { x: width * 0.3, y: height * 0.35, colors: colors2, count: 8, baseDelay: 1500 },
      { x: width * 0.7, y: height * 0.3, colors: colors1, count: 8, baseDelay: 2000 },
    ];

    const particles: ParticleData[] = [];
    let particleId = 0;

    bursts.forEach((burst) => {
      for (let i = 0; i < burst.count; i++) {
        particles.push({
          id: particleId++,
          delay: burst.baseDelay + i * 50,
          startX: burst.x,
          startY: burst.y,
          color: burst.colors[i % burst.colors.length],
          size: 4 + Math.random() * 6,
          angle: Math.random() * Math.PI * 2,
          distance: 80 + Math.random() * 120,
        });
      }
    });

    return particles;
  }, []);

  const sparklesData = useMemo(() => {
    const sparkles: SparkleData[] = [];
    for (let i = 0; i < 12; i++) {
      sparkles.push({
        id: i,
        delay: i * 200,
        x: Math.random() * width * 0.8 + width * 0.1,
        y: Math.random() * height * 0.4 + height * 0.1,
      });
    }
    return sparkles;
  }, []);

  if (!active) return null;

  return (
    <View style={styles.container} pointerEvents="none">
      {particlesData.map((particle) => (
        <Particle key={particle.id} data={particle} />
      ))}
      {sparklesData.map((sparkle) => (
        <Sparkle key={sparkle.id} data={sparkle} />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    ...StyleSheet.absoluteFillObject,
    zIndex: 10,
  },
  particle: {
    position: 'absolute',
    shadowColor: '#FFF',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.8,
    shadowRadius: 4,
  },
  sparkle: {
    position: 'absolute',
    width: 20,
    height: 20,
    justifyContent: 'center',
    alignItems: 'center',
  },
  sparkleInner: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#FFD700',
    shadowColor: '#FFD700',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 1,
    shadowRadius: 6,
  },
  sparkleArm: {
    position: 'absolute',
    backgroundColor: '#FFD700',
  },
  sparkleArmH: {
    width: 16,
    height: 2,
    borderRadius: 1,
  },
  sparkleArmV: {
    width: 2,
    height: 16,
    borderRadius: 1,
  },
});
