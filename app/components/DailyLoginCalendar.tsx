/**
 * Daily Login Calendar Modal
 * Shows a 7-day reward cycle with visual progress
 * Highlights today's reward and combo streak bonus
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
import { DAILY_LOGIN_REWARDS } from '../types/gamification';
import { CoinIcon, SparkleIcon, CheckIcon, FlameIcon } from './icons';

const { width } = Dimensions.get('window');

interface DailyLoginCalendarProps {
  visible: boolean;
  onClose: () => void;
  currentDay: number;       // 1-7 (which day in the cycle was just claimed)
  loginStreak: number;      // Total consecutive login days
  coinsEarned: number;      // Coins earned today
}

export default function DailyLoginCalendar({
  visible,
  onClose,
  currentDay,
  loginStreak,
  coinsEarned,
}: DailyLoginCalendarProps) {
  const { colors, gradients, isDark } = useTheme();

  return (
    <Modal visible={visible} transparent animationType="fade">
      <View style={styles.overlay}>
        <View style={[styles.container, { backgroundColor: isDark ? 'rgba(15,15,35,0.97)' : 'rgba(255,255,255,0.97)' }]}>
          {/* Header */}
          <View style={styles.header}>
            <SparkleIcon size={28} />
            <Text style={[styles.title, { color: colors.text }]}>Login Diario</Text>
          </View>

          <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
            Entre todos os dias para ganhar recompensas!
          </Text>

          {/* 7-Day Grid */}
          <View style={styles.daysGrid}>
            {DAILY_LOGIN_REWARDS.map((reward, index) => {
              const dayNum = index + 1;
              const isClaimed = dayNum < currentDay || (dayNum === currentDay);
              const isToday = dayNum === currentDay;
              const isFuture = dayNum > currentDay;

              return (
                <View key={dayNum} style={styles.dayWrapper}>
                  <View
                    style={[
                      styles.dayCard,
                      {
                        backgroundColor: isClaimed
                          ? 'transparent'
                          : isDark ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.03)',
                        borderColor: isToday ? colors.primary : isClaimed ? colors.success + '60' : colors.glass.border,
                        borderWidth: isToday ? 2.5 : 1,
                      },
                    ]}
                  >
                    {isClaimed && (
                      <LinearGradient
                        colors={isToday
                          ? gradients.primary.colors as [string, string]
                          : [colors.success + '30', colors.success + '10']
                        }
                        style={StyleSheet.absoluteFill}
                      />
                    )}

                    <Text style={[styles.dayLabel, { color: isClaimed ? '#fff' : colors.textSecondary }]}>
                      Dia {dayNum}
                    </Text>

                    {/* Coin reward */}
                    <View style={styles.coinRow}>
                      <CoinIcon size={16} />
                      <Text style={[
                        styles.coinAmount,
                        { color: isClaimed ? '#fff' : colors.coins, fontWeight: dayNum === 7 ? '900' : '700' }
                      ]}>
                        {reward.coins}
                      </Text>
                    </View>

                    {/* Check mark for claimed days */}
                    {isClaimed && !isToday && (
                      <View style={styles.checkMark}>
                        <CheckIcon size={14} color="#fff" />
                      </View>
                    )}

                    {/* Today indicator */}
                    {isToday && (
                      <View style={[styles.todayBadge, { backgroundColor: '#fff' }]}>
                        <Text style={[styles.todayText, { color: colors.primary }]}>Hoje!</Text>
                      </View>
                    )}

                    {/* Day 7 special badge */}
                    {dayNum === 7 && (
                      <View style={[styles.specialBadge, { backgroundColor: isClaimed ? 'rgba(255,255,255,0.3)' : colors.coins + '20' }]}>
                        <Text style={[styles.specialText, { color: isClaimed ? '#fff' : colors.coins }]}>Bonus!</Text>
                      </View>
                    )}
                  </View>
                </View>
              );
            })}
          </View>

          {/* Today's reward highlight */}
          <LinearGradient
            colors={gradients.primary.colors as [string, string]}
            start={gradients.primary.start}
            end={gradients.primary.end}
            style={styles.rewardBanner}
          >
            <CoinIcon size={24} />
            <Text style={styles.rewardText}>+{coinsEarned} moedas ganhas hoje!</Text>
          </LinearGradient>

          {/* Streak info */}
          {loginStreak > 1 && (
            <View style={[styles.streakRow, { backgroundColor: colors.streak + '15' }]}>
              <FlameIcon size={20} />
              <Text style={[styles.streakText, { color: colors.streak }]}>
                {loginStreak} dias consecutivos de login!
              </Text>
            </View>
          )}

          {/* Combo bonus info */}
          {loginStreak >= 7 && (
            <View style={[styles.comboRow, { backgroundColor: colors.achievement + '15' }]}>
              <SparkleIcon size={18} />
              <Text style={[styles.comboText, { color: colors.achievement }]}>
                Combo x{Math.floor(loginStreak / 7)}! Bonus de ciclo completo ativo
              </Text>
            </View>
          )}

          {/* Close button */}
          <TouchableOpacity onPress={onClose} activeOpacity={0.8} style={styles.closeWrapper}>
            <LinearGradient
              colors={gradients.primary.colors as [string, string]}
              style={styles.closeButton}
            >
              <Text style={styles.closeButtonText}>Incrivel!</Text>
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
    width: width * 0.9,
    borderRadius: 28,
    padding: 24,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 16 },
    shadowOpacity: 0.3,
    shadowRadius: 32,
    elevation: 20,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 4,
  },
  title: {
    fontSize: 24,
    fontWeight: '800',
  },
  subtitle: {
    fontSize: 14,
    fontWeight: '500',
    marginBottom: 20,
  },

  // Days grid - 4 on top, 3 on bottom
  daysGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: 8,
    marginBottom: 20,
  },
  dayWrapper: {
    width: (width * 0.9 - 48 - 24) / 4, // 4 per row with gap
  },
  dayCard: {
    borderRadius: 14,
    paddingVertical: 10,
    paddingHorizontal: 4,
    alignItems: 'center',
    gap: 4,
    overflow: 'hidden',
    minHeight: 72,
    justifyContent: 'center',
  },
  dayLabel: {
    fontSize: 10,
    fontWeight: '600',
    textTransform: 'uppercase',
  },
  coinRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
  },
  coinAmount: {
    fontSize: 16,
  },
  checkMark: {
    position: 'absolute',
    top: 4,
    right: 4,
    width: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: 'rgba(255,255,255,0.3)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  todayBadge: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 8,
    marginTop: 2,
  },
  todayText: {
    fontSize: 9,
    fontWeight: '800',
    textTransform: 'uppercase',
  },
  specialBadge: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
  },
  specialText: {
    fontSize: 9,
    fontWeight: '800',
  },

  // Reward banner
  rewardBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 20,
    paddingVertical: 14,
    borderRadius: 16,
    width: '100%',
    justifyContent: 'center',
    marginBottom: 12,
  },
  rewardText: {
    color: '#fff',
    fontSize: 17,
    fontWeight: '800',
  },

  // Streak
  streakRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 12,
    width: '100%',
    justifyContent: 'center',
    marginBottom: 8,
  },
  streakText: {
    fontSize: 14,
    fontWeight: '700',
  },

  // Combo
  comboRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 12,
    width: '100%',
    justifyContent: 'center',
    marginBottom: 8,
  },
  comboText: {
    fontSize: 13,
    fontWeight: '700',
  },

  // Close
  closeWrapper: {
    width: '100%',
    borderRadius: 16,
    overflow: 'hidden',
    marginTop: 8,
  },
  closeButton: {
    paddingVertical: 16,
    alignItems: 'center',
    borderRadius: 16,
  },
  closeButtonText: {
    color: '#fff',
    fontSize: 18,
    fontWeight: '800',
  },
});
