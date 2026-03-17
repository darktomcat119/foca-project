/**
 * Event Banner Component
 * Shows active special events on the home screen
 */

import { LinearGradient } from 'expo-linear-gradient';
import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';

import { useTheme } from '../hooks/useTheme';
import { getEventTimeRemaining } from '../services/eventService';

interface EventBannerProps {
  name: string;
  description: string;
  emoji: string;
  colors: [string, string];
  endDate: Date;
  multiplier: number;
  onPress?: () => void;
}

export default function EventBanner({
  name,
  description,
  emoji,
  colors: eventColors,
  endDate,
  multiplier,
  onPress,
}: EventBannerProps) {
  const { colors } = useTheme();
  const timeLeft = getEventTimeRemaining(endDate);

  return (
    <TouchableOpacity onPress={onPress} activeOpacity={0.85} style={styles.wrapper}>
      <LinearGradient
        colors={eventColors}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.banner}
      >
        <View style={styles.content}>
          <Text style={styles.emoji}>{emoji}</Text>
          <View style={styles.info}>
            <Text style={styles.name} numberOfLines={1}>{name}</Text>
            <Text style={styles.description} numberOfLines={1}>{description}</Text>
          </View>
          {multiplier > 1 && (
            <View style={styles.multiplierBadge}>
              <Text style={styles.multiplierText}>{multiplier}x</Text>
            </View>
          )}
        </View>
        <Text style={styles.timer}>{timeLeft}</Text>
      </LinearGradient>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    marginHorizontal: 16,
    marginBottom: 12,
    borderRadius: 16,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 4,
  },
  banner: {
    padding: 14,
    borderRadius: 16,
  },
  content: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  emoji: {
    fontSize: 28,
  },
  info: {
    flex: 1,
    gap: 2,
  },
  name: {
    color: '#fff',
    fontSize: 15,
    fontWeight: '800',
  },
  description: {
    color: 'rgba(255,255,255,0.85)',
    fontSize: 12,
    fontWeight: '500',
  },
  multiplierBadge: {
    backgroundColor: 'rgba(255,255,255,0.25)',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 10,
  },
  multiplierText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '900',
  },
  timer: {
    color: 'rgba(255,255,255,0.8)',
    fontSize: 11,
    fontWeight: '600',
    textAlign: 'right',
    marginTop: 6,
  },
});
