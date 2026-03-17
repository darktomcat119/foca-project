/**
 * Quick / Hyperfocus Mode Check-in Screen
 * Rapid-fire task completion — tap all tasks at once, no conversation flow.
 * ADHD-friendly: minimal friction, instant feedback, fast completion.
 */

import firestore from '@react-native-firebase/firestore';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import React, { useEffect, useState } from 'react';
import {
  Alert,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import Animated, { FadeInDown, useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { GlassCard } from '../components/ui/GlassCard';
import RewardSummary from '../components/RewardSummary';
import MysteryBoxModal from '../components/MysteryBoxModal';
import { CheckIcon, CloseIcon, FlameIcon, SparkleIcon, PartyIcon } from '../components/icons';
import { availableTasks } from '../data/onboardingSystem';
import { getData, setData } from '../dataManager';
import { auth } from '../firebaseConfig';
import { useTheme } from '../hooks/useTheme';
import { DailyTask } from '../types/checkin';
import { CoinReward, MysteryBox } from '../types/gamification';
import {
  awardCoins,
  calculateCheckInCoins,
  calculateLevel,
  calculateStreakBonusXP,
  checkAchievements,
} from '../services/gamificationService';
import { consumeDoubleXP } from '../services/powerUpService';
import { checkMysteryBoxMilestones } from '../services/mysteryBoxService';
import { updateMissionProgress } from '../services/missionService';
import { onCheckInComplete as notifyCheckInComplete } from '../services/notificationService';
import { gamificationSounds } from '../services/soundService';
import { addWeeklyXP } from '../services/leagueService';
import { postActivity } from '../services/friendsService';
import { getEventXPMultiplier, getEventCoinMultiplier } from '../services/eventService';
import { updateChallengeProgress } from '../services/challengeService';
import logger from '../utils/logger';
import { safeGoBack } from '../utils/navigation';
import gamificationHaptics from '../utils/hapticFeedback';

export default function QuickCheckInScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { colors, gradients } = useTheme();

  const [tasks, setTasks] = useState<DailyTask[]>([]);
  const [completions, setCompletions] = useState<Record<string, boolean>>({});
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Reward summary state
  const [showRewardSummary, setShowRewardSummary] = useState(false);
  const [rewardData, setRewardData] = useState<{
    xpEarned: number;
    coinRewards: CoinReward[];
    newAchievements: string[];
    leveledUp: boolean;
    newLevel?: number;
    streakReached?: number;
    currentStreak?: number;
  }>({ xpEarned: 0, coinRewards: [], newAchievements: [], leveledUp: false });

  // Mystery box state
  const [earnedBox, setEarnedBox] = useState<MysteryBox | null>(null);
  const [showMysteryBox, setShowMysteryBox] = useState(false);

  // Button animation
  const finishScale = useSharedValue(1);
  const finishAnimStyle = useAnimatedStyle(() => ({
    transform: [{ scale: finishScale.value }],
  }));

  useEffect(() => {
    loadTasks();
  }, []);

  const loadTasks = async () => {
    try {
      setIsLoading(true);
      const user = auth().currentUser;
      if (!user) { router.replace('/login'); return; }

      const userDoc = await firestore().collection('users').doc(user.uid).get();
      const data = userDoc.data();
      const selectedTaskIds: string[] = data?.selectedTasks || [];

      // Load standard tasks
      const standardTasks: DailyTask[] = selectedTaskIds
        .map(id => availableTasks.find(t => t.id === id))
        .filter(t => t != null) as DailyTask[];

      // Load custom tasks
      const customTasks: DailyTask[] = (data?.customTasks || [])
        .filter((t: any) => selectedTaskIds.includes(t.id))
        .map((t: any) => ({ id: t.id, title: t.title, category: t.category, icon: t.icon, isCustom: true }));

      const allTasks = [...standardTasks, ...customTasks];

      // Filter out already completed tasks from today
      const today = new Date().toISOString().split('T')[0];
      const todayCheckIn = await firestore()
        .collection('users').doc(user.uid)
        .collection('checkIns').doc(today).get();
      const existingTasks = todayCheckIn.data()?.tasks || {};
      const completedIds = Object.keys(existingTasks).filter(id => existingTasks[id] === true);

      const pendingTasks = allTasks.filter(t => !completedIds.includes(t.id));

      if (pendingTasks.length === 0) {
        Alert.alert('Tudo completo!', 'Voce ja completou todas as tarefas de hoje!', [
          { text: 'OK', onPress: () => safeGoBack(router) },
        ]);
        return;
      }

      setTasks(pendingTasks);
      // Initialize all as checked (quick mode = assume you did everything)
      const initial: Record<string, boolean> = {};
      pendingTasks.forEach(t => { initial[t.id] = true; });
      setCompletions(initial);
    } catch (error) {
      logger.error('Error loading tasks:', error);
      Alert.alert('Erro', 'Nao foi possivel carregar suas tarefas');
    } finally {
      setIsLoading(false);
    }
  };

  const toggleTask = (taskId: string) => {
    const wasCompleted = completions[taskId];
    setCompletions(prev => ({ ...prev, [taskId]: !prev[taskId] }));
    if (!wasCompleted) {
      gamificationSounds.checkInYes();
      gamificationHaptics.success();
    } else {
      gamificationHaptics.buttonPress();
    }
  };

  const selectAll = () => {
    const allOn: Record<string, boolean> = {};
    tasks.forEach(t => { allOn[t.id] = true; });
    setCompletions(allOn);
  };

  const deselectAll = () => {
    const allOff: Record<string, boolean> = {};
    tasks.forEach(t => { allOff[t.id] = false; });
    setCompletions(allOff);
  };

  const completedCount = Object.values(completions).filter(Boolean).length;

  const handleSubmit = async () => {
    if (isSubmitting) return;
    setIsSubmitting(true);

    try {
      const user = auth().currentUser;
      if (!user) return;

      const today = new Date().toISOString().split('T')[0];

      // Merge with existing check-in data
      const existingCheckIn = await firestore()
        .collection('users').doc(user.uid)
        .collection('checkIns').doc(today).get();
      const existingTasks = existingCheckIn.data()?.tasks || {};

      const tasksRecord: Record<string, boolean> = { ...existingTasks };
      tasks.forEach(t => { tasksRecord[t.id] = completions[t.id] || false; });

      const totalCompleted = Object.values(tasksRecord).filter(v => v === true).length;

      // XP calculation with multipliers
      const xpMultiplier = await consumeDoubleXP(user.uid);
      const eventXPMult = await getEventXPMultiplier();
      const totalXPMult = xpMultiplier * eventXPMult;
      const xpEarned = totalCompleted * 10 * totalXPMult;

      // Save check-in
      const checkInData = {
        date: today,
        tasks: tasksRecord,
        totalTasks: tasks.length,
        completedTasks: totalCompleted,
        xpEarned,
        isPartial: false,
        quickMode: true,
        timestamp: new Date(),
      };
      await firestore()
        .collection('users').doc(user.uid)
        .collection('checkIns').doc(today).set(checkInData);

      // Update user XP
      const userData = await getData('user') || {};
      const currentXP = userData?.points || 0;
      const newXP = currentXP + xpEarned;
      userData.points = newXP;
      await setData('user', userData);

      await firestore().collection('users').doc(user.uid).update({
        points: newXP,
        lastCheckIn: new Date().toISOString(),
        totalCheckIns: firestore.FieldValue.increment(1),
      });

      // Calculate streak
      const streak = await calculateStreakFromHistory(user.uid);

      // Streak bonus XP
      const streakBonusXP = calculateStreakBonusXP(streak);
      if (streakBonusXP > 0) {
        const bonusXP = newXP + streakBonusXP;
        userData.points = bonusXP;
        await setData('user', userData);
        await firestore().collection('users').doc(user.uid).update({ points: bonusXP });
      }

      // Coins
      const eventCoinMult = await getEventCoinMultiplier();
      const coinRewards = calculateCheckInCoins(totalCompleted, tasks.length, streak);
      for (const reward of coinRewards) {
        const amount = Math.round(reward.amount * eventCoinMult);
        await awardCoins(user.uid, amount, reward.type, reward.reason);
      }

      // Perfect day
      if (totalCompleted === tasks.length && tasks.length > 0) {
        await firestore().collection('users').doc(user.uid).update({
          perfectDays: firestore.FieldValue.increment(1),
        });
      }

      // Achievements
      const newAchievements = await checkAchievements(user.uid);

      // Level up check
      const totalXPEarned = newXP + streakBonusXP;
      const oldLevel = calculateLevel(currentXP).level;
      const { level: newLevel } = calculateLevel(totalXPEarned);
      const leveledUp = newLevel > oldLevel;
      if (leveledUp) {
        gamificationSounds.levelUp();
        gamificationHaptics.levelUp();
      }

      // Mystery box
      const userDocForStats = await firestore().collection('users').doc(user.uid).get();
      const totalCheckIns = userDocForStats.data()?.totalCheckIns || 0;
      const perfectDays = userDocForStats.data()?.perfectDays || 0;
      const mysteryBox = await checkMysteryBoxMilestones(user.uid, totalCheckIns, streak, perfectDays);
      if (mysteryBox) setEarnedBox(mysteryBox);

      // Missions
      const missionAction = totalCompleted === tasks.length ? 'perfect_checkin' : 'complete_checkin';
      await updateMissionProgress(user.uid, missionAction as any);
      if (totalCompleted === tasks.length) await updateMissionProgress(user.uid, 'complete_all_tasks');

      // Challenges
      updateChallengeProgress(user.uid, 'check_ins', 1).catch(() => {});
      updateChallengeProgress(user.uid, 'xp_earned', xpEarned).catch(() => {});
      updateChallengeProgress(user.uid, 'streak', streak).catch(() => {});
      if (totalCompleted === tasks.length) updateChallengeProgress(user.uid, 'perfect_days', 1).catch(() => {});

      // Notifications + league + friends
      notifyCheckInComplete(user.uid).catch(() => {});
      addWeeklyXP(user.uid, xpEarned).catch(() => {});
      if (totalCompleted === tasks.length) postActivity(user.uid, 'perfect_day', 'completou todas as tarefas! 💯').catch(() => {});
      if (streak >= 7 && streak % 7 === 0) postActivity(user.uid, 'streak', `alcancou ${streak} dias de sequencia! 🔥`).catch(() => {});
      if (leveledUp) postActivity(user.uid, 'level_up', `subiu para o nivel ${newLevel}! ⭐`).catch(() => {});

      // Save streaks
      const newTaskStreaks: Record<string, number> = {};
      for (const t of tasks) {
        newTaskStreaks[t.id] = completions[t.id] ? 1 : 0; // Simplified for quick mode
      }
      await firestore().collection('users').doc(user.uid).update({
        currentStreak: streak,
        taskStreaks: newTaskStreaks,
      });

      const longestStreak = userDocForStats.data()?.longestStreak || 0;
      if (streak > longestStreak) {
        await firestore().collection('users').doc(user.uid).update({ longestStreak: streak });
      }

      gamificationSounds.checkInComplete();
      gamificationHaptics.checkInComplete();

      // Show reward summary
      const displayCoinRewards = eventCoinMult > 1
        ? coinRewards.map(r => ({ ...r, amount: Math.round(r.amount * eventCoinMult) }))
        : coinRewards;

      setRewardData({
        xpEarned,
        coinRewards: displayCoinRewards,
        newAchievements,
        leveledUp,
        newLevel: leveledUp ? newLevel : undefined,
        streakReached: streak >= 3 ? streak : undefined,
        currentStreak: streak,
      });
      setShowRewardSummary(true);
    } catch (error) {
      logger.error('Error submitting quick check-in:', error);
      Alert.alert('Erro', 'Nao foi possivel salvar seu check-in.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const calculateStreakFromHistory = async (userId: string): Promise<number> => {
    try {
      const today = new Date();
      const sixtyDaysAgo = new Date(today);
      sixtyDaysAgo.setDate(sixtyDaysAgo.getDate() - 60);

      const checkIns = await firestore()
        .collection('users').doc(userId)
        .collection('checkIns')
        .where('date', '>=', sixtyDaysAgo.toISOString().split('T')[0])
        .orderBy('date', 'desc')
        .get();

      const completeDates = checkIns.docs
        .filter(d => !d.data().isPartial)
        .map(d => d.data().date);

      let streak = 1;
      const currentDate = new Date(today);
      currentDate.setDate(currentDate.getDate() - 1);

      for (let i = 0; i < 60; i++) {
        const dateStr = currentDate.toISOString().split('T')[0];
        if (completeDates.includes(dateStr)) {
          streak++;
        } else {
          break;
        }
        currentDate.setDate(currentDate.getDate() - 1);
      }
      return streak;
    } catch {
      return 1;
    }
  };

  const handleRewardClose = () => {
    setShowRewardSummary(false);
    if (earnedBox) {
      setTimeout(() => setShowMysteryBox(true), 400);
    } else {
      router.replace('/(tabs)/daily-checkin');
    }
  };

  const handleMysteryBoxClose = () => {
    setShowMysteryBox(false);
    setEarnedBox(null);
    router.replace('/(tabs)/daily-checkin');
  };

  if (isLoading) {
    return (
      <View style={[styles.container, { paddingTop: insets.top }]}>
        <LinearGradient colors={[colors.backgroundGradientStart, colors.backgroundGradientEnd]} style={StyleSheet.absoluteFill} />
      </View>
    );
  }

  return (
    <View style={[styles.container, { paddingTop: insets.top, paddingBottom: insets.bottom }]}>
      <LinearGradient colors={[colors.backgroundGradientStart, colors.backgroundGradientEnd]} style={StyleSheet.absoluteFill} />

      {/* Decorative background circles */}
      <View style={[styles.decoCircle1, { backgroundColor: colors.primary + '15' }]} />
      <View style={[styles.decoCircle2, { backgroundColor: colors.streak + '10' }]} />

      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => safeGoBack(router)} style={[styles.backBtn, { backgroundColor: colors.glass.background, borderColor: colors.glass.border }]}>
          <Text style={[styles.backBtnText, { color: colors.text }]}>←</Text>
        </TouchableOpacity>
        <View style={styles.headerCenter}>
          <FlameIcon size={22} />
          <Text style={[styles.headerTitle, { color: colors.text }]}>Modo Rapido</Text>
        </View>
        <View style={[styles.counterBadge, { backgroundColor: colors.primary + '20', borderColor: colors.primary + '40' }]}>
          <Text style={[styles.counterText, { color: colors.primary }]}>
            {completedCount}/{tasks.length}
          </Text>
        </View>
      </View>

      {/* Quick select buttons */}
      <Animated.View entering={FadeInDown.delay(100).springify()} style={styles.quickActions}>
        <TouchableOpacity onPress={selectAll} style={[styles.quickBtn, { backgroundColor: colors.success + '15', borderColor: colors.success + '40' }]}>
          <Text style={[styles.quickBtnText, { color: colors.success }]}>Marcar tudo</Text>
        </TouchableOpacity>
        <TouchableOpacity onPress={deselectAll} style={[styles.quickBtn, { backgroundColor: colors.error + '15', borderColor: colors.error + '40' }]}>
          <Text style={[styles.quickBtnText, { color: colors.error }]}>Desmarcar tudo</Text>
        </TouchableOpacity>
      </Animated.View>

      {/* Tasks list */}
      <ScrollView style={styles.taskList} contentContainerStyle={styles.taskListContent} showsVerticalScrollIndicator={false}>
        {tasks.map((task, index) => {
          const isCompleted = completions[task.id] || false;
          return (
            <Animated.View key={task.id} entering={FadeInDown.delay(200 + index * 50).springify()}>
            <TouchableOpacity
              onPress={() => toggleTask(task.id)}
              activeOpacity={0.7}
              style={[
                styles.taskRow,
                {
                  backgroundColor: isCompleted ? colors.success + '12' : colors.glass.background,
                  borderColor: isCompleted ? colors.success + '40' : colors.glass.border,
                },
              ]}
            >
              <View style={[
                styles.checkbox,
                {
                  backgroundColor: isCompleted ? colors.success : 'transparent',
                  borderColor: isCompleted ? colors.success : colors.textSecondary + '50',
                },
              ]}>
                {isCompleted && <CheckIcon size={18} color="#fff" />}
              </View>
              <Text
                style={[
                  styles.taskTitle,
                  { color: isCompleted ? colors.text : colors.textSecondary },
                  !isCompleted && styles.taskTitleUnchecked,
                ]}
                numberOfLines={2}
              >
                {task.title}
              </Text>
            </TouchableOpacity>
            </Animated.View>
          );
        })}
      </ScrollView>

      {/* Submit button */}
      <View style={styles.submitContainer}>
        <Animated.View style={finishAnimStyle}>
          <TouchableOpacity
            onPress={handleSubmit}
            onPressIn={() => { finishScale.value = withSpring(0.95, { damping: 15 }); }}
            onPressOut={() => { finishScale.value = withSpring(1, { damping: 15 }); }}
            disabled={isSubmitting}
            activeOpacity={0.9}
          >
            <LinearGradient
              colors={completedCount === tasks.length
                ? (gradients.premium.colors as [string, string])
                : (gradients.primary.colors as [string, string])
              }
              style={[styles.submitBtn, { shadowColor: colors.primary, borderColor: colors.primary + '40' }]}
            >
              <View style={styles.submitContent}>
                {completedCount === tasks.length ? <PartyIcon size={24} color="#fff" /> : <SparkleIcon size={24} />}
                <Text style={styles.submitText}>
                  {isSubmitting ? 'Salvando...' : `Finalizar (${completedCount}/${tasks.length})`}
                </Text>
              </View>
            </LinearGradient>
          </TouchableOpacity>
        </Animated.View>
      </View>

      {/* Reward Summary */}
      <RewardSummary
        visible={showRewardSummary}
        onClose={handleRewardClose}
        xpEarned={rewardData.xpEarned}
        coinRewards={rewardData.coinRewards}
        newAchievements={rewardData.newAchievements}
        leveledUp={rewardData.leveledUp}
        newLevel={rewardData.newLevel}
        streakReached={rewardData.streakReached}
        currentStreak={rewardData.currentStreak}
      />

      {/* Mystery Box */}
      <MysteryBoxModal
        visible={showMysteryBox}
        box={earnedBox}
        userId={auth().currentUser?.uid || ''}
        onClose={handleMysteryBoxClose}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  decoCircle1: {
    position: 'absolute',
    width: 250,
    height: 250,
    borderRadius: 125,
    top: -80,
    right: -80,
  },
  decoCircle2: {
    position: 'absolute',
    width: 180,
    height: 180,
    borderRadius: 90,
    bottom: 100,
    left: -60,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  backBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
  },
  backBtnText: {
    fontSize: 24,
    fontWeight: '600',
  },
  headerCenter: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: '800',
  },
  counterBadge: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 12,
    borderWidth: 1,
  },
  counterText: {
    fontSize: 16,
    fontWeight: '800',
  },
  quickActions: {
    flexDirection: 'row',
    paddingHorizontal: 16,
    gap: 10,
    marginBottom: 12,
  },
  quickBtn: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
  },
  quickBtnText: {
    fontSize: 13,
    fontWeight: '700',
  },
  taskList: {
    flex: 1,
  },
  taskListContent: {
    paddingHorizontal: 16,
    paddingBottom: 16,
    gap: 8,
  },
  taskRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 16,
    borderRadius: 16,
    borderWidth: 1,
    gap: 14,
  },
  checkbox: {
    width: 28,
    height: 28,
    borderRadius: 8,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  taskTitle: {
    flex: 1,
    fontSize: 16,
    fontWeight: '700',
    lineHeight: 22,
  },
  taskTitleUnchecked: {
    opacity: 0.6,
  },
  submitContainer: {
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  submitBtn: {
    borderRadius: 24,
    paddingVertical: 20,
    alignItems: 'center',
    borderWidth: 1.5,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.4,
    shadowRadius: 16,
    elevation: 8,
  },
  submitContent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  submitText: {
    color: '#fff',
    fontSize: 20,
    fontWeight: '800',
  },
});
