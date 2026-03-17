/**
 * Stats Dashboard Screen
 * Weekly/monthly progress visualization with gamification data
 * Features: check-in heatmap, weekly bar chart, per-task stats
 */

import firestore from '@react-native-firebase/firestore';
import { Image as ExpoImage } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { useFocusEffect, useRouter } from 'expo-router';
import React, { useCallback, useState } from 'react';
import {
  Dimensions,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { GlassCard } from '../components/ui/GlassCard';
import StatsHeader from '../components/StatsHeader';
import { ThemeToggleIcon } from '../components/ui/ThemeToggle';
import { auth } from '../firebaseConfig';
import { useTheme } from '../hooks/useTheme';
import { calculateLevel } from '../services/gamificationService';
import { getAllActiveMissions, Mission } from '../services/missionService';
import { shareStats } from '../services/sharingService';
import { TOTAL_ACHIEVEMENTS } from '../data/achievements';
import { FlameIcon, StarIcon, SparkleIcon, TrophyIcon, ChartIcon, TargetIcon } from '../components/icons';
import { ShareIcon } from '../components/icons/ShareIcon';
import logger from '../utils/logger';
import { safeGoBack } from '../utils/navigation';

const { width } = Dimensions.get('window');
const HEATMAP_WEEKS = 12;
const HEATMAP_CELL_SIZE = Math.floor((width - 40 - 30 - 12 * 2) / HEATMAP_WEEKS); // fits 12 weeks

// Heatmap cell intensity data
interface HeatmapDay {
  date: string;
  completionRate: number; // 0-100
  isPartial: boolean;
}

export default function StatsScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { colors, gradients, isDark } = useTheme();

  const [userXP, setUserXP] = useState(0);
  const [userCoins, setUserCoins] = useState(0);
  const [currentStreak, setCurrentStreak] = useState(0);
  const [longestStreak, setLongestStreak] = useState(0);
  const [totalCheckIns, setTotalCheckIns] = useState(0);
  const [perfectDays, setPerfectDays] = useState(0);
  const [coinsLifetime, setCoinsLifetime] = useState(0);
  const [coinsSpent, setCoinsSpent] = useState(0);
  const [achievementsUnlocked, setAchievementsUnlocked] = useState(0);
  const [weeklyCheckIns, setWeeklyCheckIns] = useState<boolean[]>([false, false, false, false, false, false, false]);
  const [dailyMissions, setDailyMissions] = useState<Mission[]>([]);
  const [weeklyMissions, setWeeklyMissions] = useState<Mission[]>([]);
  const [heatmapData, setHeatmapData] = useState<HeatmapDay[]>([]);
  const [weeklyBarData, setWeeklyBarData] = useState<number[]>([0, 0, 0, 0]); // Last 4 weeks completion %
  const [taskStats, setTaskStats] = useState<{ name: string; rate: number }[]>([]);
  const [insights, setInsights] = useState<{ icon: string; text: string; color: string }[]>([]);
  const [refreshing, setRefreshing] = useState(false);

  useFocusEffect(
    useCallback(() => {
      loadStats();
    }, [])
  );

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await loadStats();
    setRefreshing(false);
  }, []);

  const loadStats = async () => {
    try {
      const user = auth().currentUser;
      if (!user) return;

      const userDoc = await firestore().collection('users').doc(user.uid).get();
      const data = userDoc.data();
      if (!data) return;

      setUserXP(data.points || 0);
      setUserCoins(data.coins || 0);
      setCurrentStreak(data.currentStreak || 0);
      setLongestStreak(data.longestStreak || 0);
      setTotalCheckIns(data.totalCheckIns || 0);
      setPerfectDays(data.perfectDays || 0);
      setCoinsLifetime(data.coinsLifetime || 0);
      setCoinsSpent(data.coinsSpent || 0);
      setAchievementsUnlocked((data.unlockedAchievements || []).length);

      // Load this week's check-in history
      await loadWeeklyHistory(user.uid);

      // Load heatmap data (12 weeks)
      await loadHeatmapData(user.uid);

      // Load missions
      const missions = await getAllActiveMissions(user.uid);
      setDailyMissions(missions.daily);
      setWeeklyMissions(missions.weekly);
    } catch (error) {
      logger.error('Error loading stats:', error);
    }
  };

  const loadWeeklyHistory = async (userId: string) => {
    try {
      const today = new Date();
      const dayOfWeek = today.getDay(); // 0=Sun
      const mondayOffset = dayOfWeek === 0 ? -6 : 1 - dayOfWeek;

      const weekDays: boolean[] = [];
      for (let i = 0; i < 7; i++) {
        const date = new Date(today);
        date.setDate(today.getDate() + mondayOffset + i);
        const dateStr = date.toISOString().split('T')[0];

        const checkIn = await firestore()
          .collection('users')
          .doc(userId)
          .collection('checkIns')
          .doc(dateStr)
          .get();

        weekDays.push(checkIn.exists() && !checkIn.data()?.isPartial);
      }

      setWeeklyCheckIns(weekDays);
    } catch (error) {
      logger.error('Error loading weekly history:', error);
    }
  };

  const loadHeatmapData = async (userId: string) => {
    try {
      const today = new Date();
      const startDate = new Date(today);
      startDate.setDate(startDate.getDate() - HEATMAP_WEEKS * 7);
      const startStr = startDate.toISOString().split('T')[0];

      const snapshot = await firestore()
        .collection('users')
        .doc(userId)
        .collection('checkIns')
        .where('date', '>=', startStr)
        .orderBy('date', 'asc')
        .get();

      const checkInMap: Record<string, { rate: number; partial: boolean; tasks: Record<string, boolean> }> = {};
      snapshot.docs.forEach(doc => {
        const d = doc.data();
        const total = d.totalTasks || 1;
        const completed = d.completedTasks || 0;
        checkInMap[d.date] = {
          rate: Math.round((completed / total) * 100),
          partial: d.isPartial || false,
          tasks: d.tasks || {},
        };
      });

      // Build heatmap array for the last N weeks
      const days: HeatmapDay[] = [];
      for (let i = HEATMAP_WEEKS * 7 - 1; i >= 0; i--) {
        const date = new Date(today);
        date.setDate(today.getDate() - i);
        const dateStr = date.toISOString().split('T')[0];
        const entry = checkInMap[dateStr];
        days.push({
          date: dateStr,
          completionRate: entry ? entry.rate : 0,
          isPartial: entry?.partial || false,
        });
      }
      setHeatmapData(days);

      // Calculate weekly bar data (last 4 weeks)
      const bars: number[] = [];
      for (let w = 3; w >= 0; w--) {
        let total = 0;
        let count = 0;
        for (let d = 0; d < 7; d++) {
          const idx = days.length - 1 - w * 7 - d;
          if (idx >= 0 && idx < days.length) {
            total += days[idx].completionRate;
            count++;
          }
        }
        bars.push(count > 0 ? Math.round(total / count) : 0);
      }
      setWeeklyBarData(bars);

      // Calculate per-task completion rates from recent check-ins
      const taskCounts: Record<string, { done: number; total: number; name: string }> = {};
      snapshot.docs.forEach(doc => {
        const d = doc.data();
        if (d.isPartial) return;
        const tasks = d.tasks || {};
        Object.entries(tasks).forEach(([taskId, completed]) => {
          if (!taskCounts[taskId]) {
            taskCounts[taskId] = { done: 0, total: 0, name: taskId };
          }
          taskCounts[taskId].total++;
          if (completed) taskCounts[taskId].done++;
        });
      });

      const taskStatsList = Object.values(taskCounts)
        .map(t => ({
          name: t.name.replace(/-/g, ' ').replace(/\b\w/g, c => c.toUpperCase()),
          rate: t.total > 0 ? Math.round((t.done / t.total) * 100) : 0,
        }))
        .sort((a, b) => b.rate - a.rate)
        .slice(0, 8);
      setTaskStats(taskStatsList);

      // Calculate productivity insights
      calculateInsights(days, bars, taskStatsList);
    } catch (error) {
      logger.error('Error loading heatmap data:', error);
    }
  };

  const calculateInsights = (
    days: HeatmapDay[],
    weeklyBars: number[],
    topTasks: { name: string; rate: number }[]
  ) => {
    const newInsights: { icon: string; text: string; color: string }[] = [];

    // 1. Best day of the week
    const dayTotals = [0, 0, 0, 0, 0, 0, 0];
    const dayCounts = [0, 0, 0, 0, 0, 0, 0];
    const dayNames = ['Domingo', 'Segunda', 'Terca', 'Quarta', 'Quinta', 'Sexta', 'Sabado'];

    days.forEach(d => {
      if (d.completionRate > 0) {
        const dow = new Date(d.date + 'T12:00:00').getDay();
        dayTotals[dow] += d.completionRate;
        dayCounts[dow]++;
      }
    });

    const dayAvgs = dayTotals.map((t, i) => dayCounts[i] > 0 ? Math.round(t / dayCounts[i]) : 0);
    const bestDayIdx = dayAvgs.indexOf(Math.max(...dayAvgs));
    if (dayAvgs[bestDayIdx] > 0) {
      newInsights.push({
        icon: '📅',
        text: `Seu melhor dia e ${dayNames[bestDayIdx]} (${dayAvgs[bestDayIdx]}% media)`,
        color: colors.success,
      });
    }

    // 2. Trend analysis (last 2 weeks vs previous 2 weeks)
    if (weeklyBars.length >= 4) {
      const recentAvg = (weeklyBars[2] + weeklyBars[3]) / 2;
      const olderAvg = (weeklyBars[0] + weeklyBars[1]) / 2;
      const diff = recentAvg - olderAvg;

      if (diff > 10) {
        newInsights.push({
          icon: '📈',
          text: `Voce esta melhorando! +${Math.round(diff)}% nas ultimas 2 semanas`,
          color: colors.success,
        });
      } else if (diff < -10) {
        newInsights.push({
          icon: '💪',
          text: `Semana mais leve — sem culpa! Voce consegue voltar`,
          color: colors.coins,
        });
      } else if (recentAvg > 0) {
        newInsights.push({
          icon: '⚡',
          text: `Consistencia solida! Mantendo ${Math.round(recentAvg)}% de media`,
          color: colors.primary,
        });
      }
    }

    // 3. Top task insight
    if (topTasks.length > 0 && topTasks[0].rate > 0) {
      newInsights.push({
        icon: '🏆',
        text: `Tarefa campeã: ${topTasks[0].name} (${topTasks[0].rate}%)`,
        color: colors.achievement,
      });
    }

    // 4. Active days count
    const activeDays = days.filter(d => d.completionRate > 0).length;
    const totalDays = days.length;
    if (activeDays > 0) {
      newInsights.push({
        icon: '🔥',
        text: `Ativo em ${activeDays} de ${totalDays} dias (${Math.round((activeDays / totalDays) * 100)}%)`,
        color: colors.streak,
      });
    }

    // 5. Weekend vs weekday insight
    let weekdayTotal = 0, weekdayCount = 0, weekendTotal = 0, weekendCount = 0;
    days.forEach(d => {
      if (d.completionRate > 0) {
        const dow = new Date(d.date + 'T12:00:00').getDay();
        if (dow === 0 || dow === 6) {
          weekendTotal += d.completionRate;
          weekendCount++;
        } else {
          weekdayTotal += d.completionRate;
          weekdayCount++;
        }
      }
    });
    const weekdayAvg = weekdayCount > 0 ? Math.round(weekdayTotal / weekdayCount) : 0;
    const weekendAvg = weekendCount > 0 ? Math.round(weekendTotal / weekendCount) : 0;
    if (weekdayAvg > 0 && weekendAvg > 0) {
      if (weekendAvg > weekdayAvg + 10) {
        newInsights.push({
          icon: '🌴',
          text: `Melhor nos fins de semana! (${weekendAvg}% vs ${weekdayAvg}%)`,
          color: colors.primary,
        });
      } else if (weekdayAvg > weekendAvg + 10) {
        newInsights.push({
          icon: '💼',
          text: `Mais focado durante a semana (${weekdayAvg}% vs ${weekendAvg}%)`,
          color: colors.primary,
        });
      }
    }

    setInsights(newInsights.slice(0, 5)); // Max 5 insights
  };

  const level = calculateLevel(userXP);
  const completionRate = totalCheckIns > 0 ? Math.round((perfectDays / totalCheckIns) * 100) : 0;
  const weekDayLabels = ['Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sab', 'Dom'];
  const weekBarLabels = ['3 sem', '2 sem', '1 sem', 'Atual'];

  // Heatmap color based on completion rate
  const getHeatmapColor = (rate: number) => {
    if (rate === 0) return isDark ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.04)';
    if (rate < 40) return colors.error + '40';
    if (rate < 70) return colors.coins + '60';
    if (rate < 100) return colors.success + '80';
    return colors.success; // 100%
  };

  const renderMissionCard = (mission: Mission, index: number) => (
    <View key={mission.id + index} style={[styles.missionCard, { backgroundColor: colors.glass.backgroundStrong, borderColor: colors.glass.border }]}>
      <View style={styles.missionHeader}>
        <Text style={styles.missionIcon}>{mission.icon}</Text>
        <View style={styles.missionInfo}>
          <Text style={[styles.missionTitle, { color: colors.text }]}>{mission.title}</Text>
          <Text style={[styles.missionDesc, { color: colors.textSecondary }]}>{mission.description}</Text>
        </View>
        {mission.completed ? (
          <View style={[styles.missionCompleteBadge, { backgroundColor: colors.success }]}>
            <Text style={styles.missionCompleteText}>✓</Text>
          </View>
        ) : (
          <View style={[styles.missionReward, { backgroundColor: colors.glass.background }]}>
            <Text style={[styles.missionRewardText, { color: colors.coins }]}>+{mission.reward.coins}🪙</Text>
          </View>
        )}
      </View>
      {!mission.completed && (
        <View style={styles.missionProgressContainer}>
          <View style={[styles.missionProgressBg, { backgroundColor: colors.glass.background }]}>
            <LinearGradient
              colors={gradients.primary.colors as [string, string]}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
              style={[styles.missionProgressFill, { width: `${Math.min(100, ((mission.progress || 0) / mission.requirement) * 100)}%` }]}
            />
          </View>
          <Text style={[styles.missionProgressText, { color: colors.textSecondary }]}>
            {mission.progress || 0}/{mission.requirement}
          </Text>
        </View>
      )}
    </View>
  );

  return (
    <View style={styles.container}>
      <LinearGradient
        colors={[colors.backgroundGradientStart, colors.backgroundGradientEnd]}
        style={StyleSheet.absoluteFill}
      />

      <View style={[styles.decorativeCircle, styles.circle1, { backgroundColor: colors.primary + '15' }]} />
      <View style={[styles.decorativeCircle, styles.circle2, { backgroundColor: colors.achievement + '10' }]} />

      <ScrollView
        contentContainerStyle={[styles.scrollContent, { paddingTop: insets.top + 10, paddingBottom: insets.bottom + 20 }]}
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.primary} colors={[colors.primary]} />}
      >
        {/* Header */}
        <View style={styles.headerRow}>
          <TouchableOpacity onPress={() => safeGoBack(router)} style={styles.backButton}>
            <Text style={[styles.backText, { color: colors.text }]}>←</Text>
          </TouchableOpacity>
          <Text style={[styles.title, { color: colors.text }]}>Estatisticas</Text>
          <View style={styles.headerActions}>
            <TouchableOpacity
              onPress={() => shareStats({
                totalCheckIns,
                streak: currentStreak,
                level: calculateLevel(userXP).level,
                achievementsUnlocked,
                totalAchievements: TOTAL_ACHIEVEMENTS,
              })}
              style={[styles.shareHeaderButton, { backgroundColor: colors.glass.background }]}
            >
              <ShareIcon size={18} color={colors.textSecondary} />
            </TouchableOpacity>
            <ThemeToggleIcon />
          </View>
        </View>

        {/* Stats Header */}
        <View style={styles.statsWrapper}>
          <StatsHeader xp={userXP} coins={userCoins} streak={currentStreak} compact />
        </View>

        {/* First-time user hint */}
        {totalCheckIns === 0 && (
          <GlassCard style={styles.card}>
            <View style={styles.firstTimeCard}>
              <Text style={styles.firstTimeEmoji}>📊</Text>
              <Text style={[styles.firstTimeTitle, { color: colors.text }]}>
                Suas estatisticas aparecerao aqui!
              </Text>
              <Text style={[styles.firstTimeSubtitle, { color: colors.textSecondary }]}>
                Faca seu primeiro check-in para comecar a acompanhar seu progresso.
              </Text>
            </View>
          </GlassCard>
        )}

        {/* Level Card */}
        <Animated.View entering={FadeInDown.delay(100).springify()}>
        <GlassCard style={styles.card}>
          <View style={styles.levelCardContent}>
            <Text style={[styles.cardTitle, { color: colors.text }]}>Nivel {level.level}</Text>
            <View style={styles.xpBarContainer}>
              <View style={[styles.xpBarBg, { backgroundColor: colors.glass.background }]}>
                <LinearGradient
                  colors={gradients.primary.colors as [string, string]}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 0 }}
                  style={[styles.xpBarFill, { width: `${Math.min(100, level.progress)}%` }]}
                />
              </View>
              <Text style={[styles.xpText, { color: colors.textSecondary }]}>
                {level.xpToNext > 0 ? `${level.xpToNext} XP para o proximo nivel` : 'Nivel maximo!'}
              </Text>
            </View>
          </View>
        </GlassCard>
        </Animated.View>

        {/* Check-in Heatmap */}
        <Animated.View entering={FadeInDown.delay(180).springify()}>
        <GlassCard style={styles.card}>
          <View style={styles.sectionHeaderRow}>
            <ExpoImage source={require('@/assets/images/tasks/grafico.png')} style={styles.sectionIcon} contentFit="contain" />
            <View>
              <Text style={[styles.cardTitle, { color: colors.text }]}>Historico de Check-ins</Text>
              <Text style={[styles.cardSubtitle, { color: colors.textSecondary }]}>Ultimas {HEATMAP_WEEKS} semanas</Text>
            </View>
          </View>

          {/* Day labels */}
          <View style={styles.heatmapContainer}>
            <View style={styles.heatmapDayLabels}>
              {['S', 'T', 'Q', 'Q', 'S', 'S', 'D'].map((label, i) => (
                <Text key={i} style={[styles.heatmapDayLabel, { color: colors.textSecondary, height: HEATMAP_CELL_SIZE, lineHeight: HEATMAP_CELL_SIZE }]}>
                  {i % 2 === 0 ? label : ''}
                </Text>
              ))}
            </View>

            {/* Heatmap grid */}
            <ScrollView horizontal showsHorizontalScrollIndicator={false}>
              <View style={styles.heatmapGrid}>
                {Array.from({ length: HEATMAP_WEEKS }).map((_, weekIdx) => (
                  <View key={weekIdx} style={styles.heatmapColumn}>
                    {Array.from({ length: 7 }).map((_, dayIdx) => {
                      const dataIdx = weekIdx * 7 + dayIdx;
                      const day = heatmapData[dataIdx];
                      const rate = day?.completionRate || 0;

                      return (
                        <View
                          key={dayIdx}
                          style={[
                            styles.heatmapCell,
                            {
                              width: HEATMAP_CELL_SIZE - 3,
                              height: HEATMAP_CELL_SIZE - 3,
                              borderRadius: 3,
                              backgroundColor: getHeatmapColor(rate),
                            },
                          ]}
                        />
                      );
                    })}
                  </View>
                ))}
              </View>
            </ScrollView>
          </View>

          {/* Legend */}
          <View style={styles.heatmapLegend}>
            <Text style={[styles.legendLabel, { color: colors.textSecondary }]}>Menos</Text>
            <View style={[styles.legendCell, { backgroundColor: getHeatmapColor(0) }]} />
            <View style={[styles.legendCell, { backgroundColor: getHeatmapColor(30) }]} />
            <View style={[styles.legendCell, { backgroundColor: getHeatmapColor(60) }]} />
            <View style={[styles.legendCell, { backgroundColor: getHeatmapColor(90) }]} />
            <View style={[styles.legendCell, { backgroundColor: getHeatmapColor(100) }]} />
            <Text style={[styles.legendLabel, { color: colors.textSecondary }]}>Mais</Text>
          </View>
        </GlassCard>
        </Animated.View>

        {/* Productivity Insights */}
        {insights.length > 0 && (
          <Animated.View entering={FadeInDown.delay(260).springify()}>
          <GlassCard style={styles.card}>
            <View style={styles.sectionHeaderRow}>
              <ExpoImage source={require('@/assets/images/habitos-regulares.png')} style={styles.sectionIcon} contentFit="contain" />
              <Text style={[styles.cardTitle, { color: colors.text }]}>Insights</Text>
            </View>
            {insights.map((insight, i) => (
              <View key={i} style={[styles.insightRow, i < insights.length - 1 && { marginBottom: 10 }]}>
                <Text style={styles.insightIcon}>{insight.icon}</Text>
                <Text style={[styles.insightText, { color: colors.text }]}>{insight.text}</Text>
              </View>
            ))}
          </GlassCard>
          </Animated.View>
        )}

        {/* Weekly Bar Chart */}
        <Animated.View entering={FadeInDown.delay(340).springify()}>
        <GlassCard style={styles.card}>
          <View style={styles.sectionHeaderRow}>
            <ExpoImage source={require('@/assets/images/tasks/grafico2.png')} style={styles.sectionIcon} contentFit="contain" />
            <Text style={[styles.cardTitle, { color: colors.text }]}>Desempenho Semanal</Text>
          </View>
          <View style={styles.barChartContainer}>
            {weeklyBarData.map((pct, i) => (
              <View key={i} style={styles.barColumn}>
                <View style={styles.barTrack}>
                  <View style={[styles.barTrackBg, { backgroundColor: colors.glass.background }]} />
                  <LinearGradient
                    colors={
                      pct >= 80
                        ? gradients.success.colors as [string, string]
                        : pct >= 50
                        ? [colors.coins, colors.coins + 'CC']
                        : gradients.error.colors as [string, string]
                    }
                    style={[styles.barFill, { height: `${Math.max(4, pct)}%` }]}
                  />
                </View>
                <Text style={[styles.barValue, { color: colors.text }]}>{pct}%</Text>
                <Text style={[styles.barLabel, { color: colors.textSecondary }]}>{weekBarLabels[i]}</Text>
              </View>
            ))}
          </View>
        </GlassCard>
        </Animated.View>

        {/* Weekly Activity (existing) */}
        <Animated.View entering={FadeInDown.delay(420).springify()}>
        <GlassCard style={styles.card}>
          <View style={styles.sectionHeaderRow}>
            <ExpoImage source={require('@/assets/images/semanas.png')} style={styles.sectionIcon} contentFit="contain" />
            <Text style={[styles.cardTitle, { color: colors.text }]}>Atividade da Semana</Text>
          </View>
          <View style={styles.weekGrid}>
            {weekDayLabels.map((day, i) => (
              <View key={day} style={styles.weekDayColumn}>
                <View style={[
                  styles.weekDayDot,
                  weeklyCheckIns[i]
                    ? { backgroundColor: colors.success }
                    : { backgroundColor: colors.glass.background, borderWidth: 1, borderColor: colors.glass.border }
                ]}>
                  {weeklyCheckIns[i] && <Text style={styles.weekDayCheck}>✓</Text>}
                </View>
                <Text style={[styles.weekDayLabel, { color: colors.textSecondary }]}>{day}</Text>
              </View>
            ))}
          </View>
          <Text style={[styles.weekSummary, { color: colors.textSecondary }]}>
            {weeklyCheckIns.filter(Boolean).length}/7 dias esta semana
          </Text>
        </GlassCard>
        </Animated.View>

        {/* Per-Task Stats */}
        {taskStats.length > 0 && (
          <Animated.View entering={FadeInDown.delay(500).springify()}>
          <GlassCard style={styles.card}>
            <View style={styles.sectionHeaderRow}>
              <ExpoImage source={require('@/assets/images/tasks/grafico3.png')} style={styles.sectionIcon} contentFit="contain" />
              <Text style={[styles.cardTitle, { color: colors.text }]}>Tarefas Mais Completadas</Text>
            </View>
            {taskStats.map((task, i) => (
              <View key={i} style={styles.taskStatRow}>
                <Text style={[styles.taskStatName, { color: colors.text }]} numberOfLines={1}>
                  {task.name}
                </Text>
                <View style={[styles.taskStatBarBg, { backgroundColor: colors.glass.background }]}>
                  <LinearGradient
                    colors={
                      task.rate >= 80
                        ? gradients.success.colors as [string, string]
                        : task.rate >= 50
                        ? [colors.coins, colors.coins + 'CC']
                        : gradients.error.colors as [string, string]
                    }
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 0 }}
                    style={[styles.taskStatBarFill, { width: `${Math.max(4, task.rate)}%` }]}
                  />
                </View>
                <Text style={[styles.taskStatPercent, { color: colors.textSecondary }]}>{task.rate}%</Text>
              </View>
            ))}
          </GlassCard>
          </Animated.View>
        )}

        {/* Stats Grid */}
        <Animated.View entering={FadeInDown.delay(580).springify()}>
        <View style={styles.statsGrid}>
          <GlassCard style={styles.statCard}>
            <FlameIcon size={28} />
            <Text style={[styles.statValue, { color: colors.text }]}>{longestStreak}</Text>
            <Text style={[styles.statLabel, { color: colors.textSecondary }]}>Maior Sequencia</Text>
          </GlassCard>

          <GlassCard style={styles.statCard}>
            <TrophyIcon size={28} color={colors.achievement} />
            <Text style={[styles.statValue, { color: colors.text }]}>{achievementsUnlocked}</Text>
            <Text style={[styles.statLabel, { color: colors.textSecondary }]}>Conquistas</Text>
          </GlassCard>

          <GlassCard style={styles.statCard}>
            <TargetIcon size={28} color={colors.success} />
            <Text style={[styles.statValue, { color: colors.text }]}>{completionRate}%</Text>
            <Text style={[styles.statLabel, { color: colors.textSecondary }]}>Taxa Perfeita</Text>
          </GlassCard>

          <GlassCard style={styles.statCard}>
            <SparkleIcon size={28} />
            <Text style={[styles.statValue, { color: colors.text }]}>{totalCheckIns}</Text>
            <Text style={[styles.statLabel, { color: colors.textSecondary }]}>Check-ins</Text>
          </GlassCard>
        </View>
        </Animated.View>

        {/* Economy Stats */}
        <Animated.View entering={FadeInDown.delay(660).springify()}>
        <GlassCard style={styles.card}>
          <View style={styles.sectionHeaderRow}>
            <ExpoImage source={require('@/assets/images/metas-padrao.png')} style={styles.sectionIcon} contentFit="contain" />
            <Text style={[styles.cardTitle, { color: colors.text }]}>Economia</Text>
          </View>
          <View style={styles.economyRow}>
            <View style={styles.economyStat}>
              <Text style={[styles.economyValue, { color: colors.coins }]}>🪙 {coinsLifetime}</Text>
              <Text style={[styles.economyLabel, { color: colors.textSecondary }]}>Total Ganho</Text>
            </View>
            <View style={[styles.economyDivider, { backgroundColor: colors.glass.border }]} />
            <View style={styles.economyStat}>
              <Text style={[styles.economyValue, { color: colors.error }]}>🪙 {coinsSpent}</Text>
              <Text style={[styles.economyLabel, { color: colors.textSecondary }]}>Total Gasto</Text>
            </View>
            <View style={[styles.economyDivider, { backgroundColor: colors.glass.border }]} />
            <View style={styles.economyStat}>
              <Text style={[styles.economyValue, { color: colors.success }]}>🪙 {userCoins}</Text>
              <Text style={[styles.economyLabel, { color: colors.textSecondary }]}>Saldo Atual</Text>
            </View>
          </View>
        </GlassCard>
        </Animated.View>

        {/* Daily Missions */}
        {dailyMissions.length > 0 && (
          <Animated.View entering={FadeInDown.delay(740).springify()}>
          <View style={styles.missionsSection}>
            <View style={styles.sectionHeaderRow}>
              <ExpoImage source={require('@/assets/images/habitos.png')} style={styles.sectionIcon} contentFit="contain" />
              <Text style={[styles.sectionTitle, { color: colors.text }]}>Missoes Diarias</Text>
            </View>
            {dailyMissions.map((m, i) => renderMissionCard(m, i))}
          </View>
          </Animated.View>
        )}

        {/* Weekly Missions */}
        {weeklyMissions.length > 0 && (
          <Animated.View entering={FadeInDown.delay(820).springify()}>
          <View style={styles.missionsSection}>
            <View style={styles.sectionHeaderRow}>
              <ExpoImage source={require('@/assets/images/metas-personalizadas.png')} style={styles.sectionIcon} contentFit="contain" />
              <Text style={[styles.sectionTitle, { color: colors.text }]}>Missoes Semanais</Text>
            </View>
            {weeklyMissions.map((m, i) => renderMissionCard(m, i))}
          </View>
          </Animated.View>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  scrollContent: { paddingHorizontal: 20 },

  decorativeCircle: { position: 'absolute', borderRadius: 999 },
  circle1: { width: 250, height: 250, top: -80, right: -80 },
  circle2: { width: 180, height: 180, bottom: 200, left: -60 },

  headerRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 20 },
  backButton: { width: 44, height: 44, borderRadius: 22, justifyContent: 'center', alignItems: 'center' },
  backText: { fontSize: 28, fontWeight: '600' },
  title: { fontSize: 28, fontWeight: '800' },
  headerActions: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  shareHeaderButton: { width: 38, height: 38, borderRadius: 19, alignItems: 'center', justifyContent: 'center' },

  statsWrapper: { marginBottom: 20 },

  firstTimeCard: { alignItems: 'center', paddingVertical: 24, paddingHorizontal: 16 },
  firstTimeEmoji: { fontSize: 40, marginBottom: 12 },
  firstTimeTitle: { fontSize: 17, fontWeight: '700', marginBottom: 6, textAlign: 'center' },
  firstTimeSubtitle: { fontSize: 14, textAlign: 'center', lineHeight: 20 },

  card: { marginBottom: 16 },
  cardSubtitle: { fontSize: 13, fontWeight: '500', marginBottom: 12 },

  // Level card
  levelCardContent: { gap: 12 },
  sectionHeaderRow: { flexDirection: 'row' as const, alignItems: 'center' as const, gap: 10, marginBottom: 4 },
  sectionIcon: { width: 48, height: 48 },
  cardTitle: { fontSize: 20, fontWeight: '700', marginBottom: 4 },
  xpBarContainer: { gap: 6 },
  xpBarBg: { height: 12, borderRadius: 6, overflow: 'hidden' },
  xpBarFill: { height: '100%', borderRadius: 6 },
  xpText: { fontSize: 13, fontWeight: '500' },

  // Heatmap
  heatmapContainer: { flexDirection: 'row', gap: 4 },
  heatmapDayLabels: { width: 16, gap: 3 },
  heatmapDayLabel: { fontSize: 10, fontWeight: '500', textAlign: 'center' },
  heatmapGrid: { flexDirection: 'row', gap: 3 },
  heatmapColumn: { gap: 3 },
  heatmapCell: {},
  heatmapLegend: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    gap: 4,
    marginTop: 10,
  },
  legendCell: { width: 12, height: 12, borderRadius: 2 },
  legendLabel: { fontSize: 10, fontWeight: '500' },

  // Insights
  insightRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  insightIcon: { fontSize: 22 },
  insightText: { flex: 1, fontSize: 14, fontWeight: '600', lineHeight: 20 },

  // Bar chart
  barChartContainer: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'flex-end',
    height: 140,
    marginTop: 12,
  },
  barColumn: { alignItems: 'center', gap: 6, flex: 1 },
  barTrack: { width: 36, height: 100, justifyContent: 'flex-end', borderRadius: 8, overflow: 'hidden' },
  barTrackBg: { ...StyleSheet.absoluteFillObject, borderRadius: 8 },
  barFill: { width: '100%', borderRadius: 8 },
  barValue: { fontSize: 13, fontWeight: '800' },
  barLabel: { fontSize: 11, fontWeight: '600' },

  // Per-task stats
  taskStatRow: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 10 },
  taskStatName: { width: 90, fontSize: 12, fontWeight: '600' },
  taskStatBarBg: { flex: 1, height: 10, borderRadius: 5, overflow: 'hidden' },
  taskStatBarFill: { height: '100%', borderRadius: 5 },
  taskStatPercent: { width: 36, fontSize: 12, fontWeight: '700', textAlign: 'right' },

  // Weekly activity
  weekGrid: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 12, marginBottom: 8 },
  weekDayColumn: { alignItems: 'center', gap: 6 },
  weekDayDot: { width: 36, height: 36, borderRadius: 18, justifyContent: 'center', alignItems: 'center' },
  weekDayCheck: { color: '#fff', fontSize: 16, fontWeight: '700' },
  weekDayLabel: { fontSize: 12, fontWeight: '600' },
  weekSummary: { fontSize: 14, fontWeight: '500', textAlign: 'center', marginTop: 4 },

  // Stats grid
  statsGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12, marginBottom: 16 },
  statCard: { width: (width - 52) / 2, alignItems: 'center', gap: 6, paddingVertical: 16 },
  statValue: { fontSize: 28, fontWeight: '800' },
  statLabel: { fontSize: 12, fontWeight: '600', textAlign: 'center' },

  // Economy
  economyRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-around', marginTop: 12 },
  economyStat: { alignItems: 'center', flex: 1 },
  economyValue: { fontSize: 18, fontWeight: '800', marginBottom: 4 },
  economyLabel: { fontSize: 11, fontWeight: '500' },
  economyDivider: { width: 1, height: 40 },

  // Missions
  missionsSection: { marginBottom: 16 },
  sectionTitle: { fontSize: 20, fontWeight: '700', marginBottom: 12 },
  missionCard: { borderRadius: 16, padding: 16, marginBottom: 10, borderWidth: 1 },
  missionHeader: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  missionIcon: { fontSize: 28 },
  missionInfo: { flex: 1 },
  missionTitle: { fontSize: 16, fontWeight: '700' },
  missionDesc: { fontSize: 13, marginTop: 2 },
  missionCompleteBadge: { width: 32, height: 32, borderRadius: 16, justifyContent: 'center', alignItems: 'center' },
  missionCompleteText: { color: '#fff', fontSize: 18, fontWeight: '800' },
  missionReward: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 10 },
  missionRewardText: { fontSize: 12, fontWeight: '700' },
  missionProgressContainer: { flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 10 },
  missionProgressBg: { flex: 1, height: 8, borderRadius: 4, overflow: 'hidden' },
  missionProgressFill: { height: '100%', borderRadius: 4 },
  missionProgressText: { fontSize: 12, fontWeight: '600', minWidth: 30 },
});
