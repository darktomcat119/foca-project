/**
 * HOME - Modern Daily Check-in Screen
 * Luxury glassmorphism UI with premium animations
 */

import firestore from '@react-native-firebase/firestore';
import { BlurView } from 'expo-blur';
import { LinearGradient } from 'expo-linear-gradient';
import { useFocusEffect, useRouter } from 'expo-router';
import React, { useCallback, useEffect, useState } from 'react';
import {
  Alert,
  Dimensions,
  Image,
  Modal,
  Platform,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  TouchableWithoutFeedback,
  View,
} from 'react-native';
import Animated, {
  Easing,
  interpolate,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { GlassCard } from '../components/ui/GlassCard';
import { GlassButton } from '../components/ui/GlassButton';
import { ThemeToggleIcon } from '../components/ui/ThemeToggle';
import StatsHeader from '../components/StatsHeader';
import { availableTasks } from '../data/onboardingSystem';
import { getDailyTip } from '../data/dailyTips';
import { clearAllData, getData } from '../dataManager';
import { auth } from '../firebaseConfig';
import { useCoachSkins } from '../hooks/useCoachSkins';
import { useTheme } from '../hooks/useTheme';
import { checkDailyLoginReward, DailyLoginResult } from '../services/gamificationService';
import { DailyTask } from '../types/checkin';
import { FlameIcon, TieredFlameIcon, CelebrationIcon, ShoppingBagIcon, TrophyIcon, SparkleIcon, UserIcon, CloseIcon, AlertIcon, ChartIcon, ControllerIcon } from '../components/icons';
import { HelpIcon } from '../components/icons/HelpIcon';
import { BellIcon } from '../components/icons/BellIcon';
import { checkAndApplyStreakFreeze } from '../services/powerUpService';
import gamificationHaptics from '../utils/hapticFeedback';
import logger from '../utils/logger';
import { setupAllNotifications } from '../services/notificationService';
import { initializeAudio } from '../services/soundService';
import { checkComebackBonus, claimComebackBonus, ComebackBonus } from '../services/comebackService';
import { getActiveEvents } from '../services/eventService';
import ComebackModal from '../components/ComebackModal';
import EventBanner from '../components/EventBanner';
import DailyLoginCalendar from '../components/DailyLoginCalendar';
import AdaptiveDifficultyModal from '../components/AdaptiveDifficultyModal';
import {
  assessDifficulty,
  shouldShowDifficultyPrompt,
  markDifficultyPromptShown,
  enableEasyMode,
  DifficultySuggestion,
} from '../services/adaptiveDifficultyService';

const { width, height } = Dimensions.get('window');

// Floating particle component for luxury effect
const FloatingParticle = ({ delay, size, color, startX, startY }: {
  delay: number;
  size: number;
  color: string;
  startX: number;
  startY: number;
}) => {
  const translateY = useSharedValue(0);
  const translateX = useSharedValue(0);
  const opacity = useSharedValue(0);
  const scale = useSharedValue(0.5);

  useEffect(() => {
    const startAnimation = () => {
      translateY.value = withRepeat(
        withSequence(
          withTiming(-80, { duration: 4000 + delay * 500, easing: Easing.out(Easing.ease) }),
          withTiming(0, { duration: 0 })
        ),
        -1,
        false
      );
      translateX.value = withRepeat(
        withSequence(
          withTiming(Math.random() > 0.5 ? 20 : -20, { duration: 2000 }),
          withTiming(Math.random() > 0.5 ? -15 : 15, { duration: 2000 })
        ),
        -1,
        true
      );
      opacity.value = withRepeat(
        withSequence(
          withTiming(0.8, { duration: 1000 }),
          withTiming(0.3, { duration: 2000 }),
          withTiming(0, { duration: 1000 })
        ),
        -1,
        false
      );
      scale.value = withRepeat(
        withSequence(
          withTiming(1, { duration: 2000 }),
          withTiming(0.5, { duration: 2000 })
        ),
        -1,
        true
      );
    };

    const timeout = setTimeout(startAnimation, delay * 600);
    return () => clearTimeout(timeout);
  }, []);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [
      { translateY: translateY.value },
      { translateX: translateX.value },
      { scale: scale.value },
    ],
    opacity: opacity.value,
  }));

  return (
    <Animated.View
      style={[
        {
          position: 'absolute',
          left: startX,
          top: startY,
          width: size,
          height: size,
          borderRadius: size / 2,
          backgroundColor: color,
        },
        animatedStyle,
      ]}
    />
  );
};

export default function DailyCheckinScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { currentSkin } = useCoachSkins();
  const { colors, gradients, isDark } = useTheme();

  const [userTasks, setUserTasks] = useState<DailyTask[]>([]);
  const [userName, setUserName] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [lastCheckIn, setLastCheckIn] = useState<string | null>(null);
  const [currentStreak, setCurrentStreak] = useState<number>(0);
  const [userXP, setUserXP] = useState<number>(0);
  const [userCoins, setUserCoins] = useState<number>(0);
  const [settingsModalVisible, setSettingsModalVisible] = useState(false);
  const [userEmail, setUserEmail] = useState('');
  const [comebackBonus, setComebackBonus] = useState<ComebackBonus | null>(null);
  const [showComebackModal, setShowComebackModal] = useState(false);
  const [activeEvents, setActiveEvents] = useState<any[]>([]);
  const [loginCalendarVisible, setLoginCalendarVisible] = useState(false);
  const [loginResult, setLoginResult] = useState<DailyLoginResult | null>(null);
  const [showDifficultyModal, setShowDifficultyModal] = useState(false);
  const [difficultySuggestion, setDifficultySuggestion] = useState<DifficultySuggestion | null>(null);
  const [difficultyRate, setDifficultyRate] = useState(0);
  const [refreshing, setRefreshing] = useState(false);

  // Play button animation
  const playButtonScale = useSharedValue(1);
  const playButtonGlow = useSharedValue(0);

  // Luxury glow ring animations
  const glowRing1 = useSharedValue(0);
  const glowRing2 = useSharedValue(0);
  const coachFloat = useSharedValue(0);
  const ringRotation = useSharedValue(0);

  useEffect(() => {
    // Subtle pulse animation for play button
    playButtonGlow.value = withRepeat(
      withSequence(
        withTiming(1, { duration: 1500 }),
        withTiming(0, { duration: 1500 })
      ),
      -1,
      true
    );

    // Luxury glow ring animations
    glowRing1.value = withRepeat(
      withSequence(
        withTiming(1, { duration: 2000, easing: Easing.inOut(Easing.ease) }),
        withTiming(0, { duration: 2000, easing: Easing.inOut(Easing.ease) })
      ),
      -1,
      true
    );

    glowRing2.value = withRepeat(
      withSequence(
        withTiming(0, { duration: 500 }),
        withTiming(1, { duration: 2000, easing: Easing.inOut(Easing.ease) }),
        withTiming(0, { duration: 2000, easing: Easing.inOut(Easing.ease) })
      ),
      -1,
      true
    );

    // Coach floating animation
    coachFloat.value = withRepeat(
      withSequence(
        withTiming(-8, { duration: 2000, easing: Easing.inOut(Easing.ease) }),
        withTiming(8, { duration: 2000, easing: Easing.inOut(Easing.ease) })
      ),
      -1,
      true
    );

    // Rotating accent ring
    ringRotation.value = withRepeat(
      withTiming(360, { duration: 20000, easing: Easing.linear }),
      -1,
      false
    );
  }, []);

  const playButtonAnimatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: playButtonScale.value }],
  }));

  // Animated styles for luxury effects - soft and subtle
  const glowRing1Style = useAnimatedStyle(() => ({
    opacity: interpolate(glowRing1.value, [0, 1], [0.15, 0.4]),
    transform: [{ scale: interpolate(glowRing1.value, [0, 1], [0.98, 1.02]) }],
  }));

  const glowRing2Style = useAnimatedStyle(() => ({
    opacity: interpolate(glowRing2.value, [0, 1], [0.08, 0.25]),
    transform: [{ scale: interpolate(glowRing2.value, [0, 1], [1, 1.08]) }],
  }));

  const coachFloatStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: coachFloat.value }],
  }));

  const ringRotationStyle = useAnimatedStyle(() => ({
    transform: [{ rotate: `${ringRotation.value}deg` }],
  }));

  const handlePlayPressIn = () => {
    playButtonScale.value = withSpring(0.95, { damping: 15 });
  };

  const handlePlayPressOut = () => {
    playButtonScale.value = withSpring(1, { damping: 15 });
  };

  useEffect(() => {
    loadUserData();
    checkDailyLogin();
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadUserData();
      checkDailyLogin();
    }, [])
  );

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await loadUserData();
    setRefreshing(false);
  }, []);

  const checkDailyLogin = async () => {
    try {
      const user = auth().currentUser;
      if (!user) return;

      // Initialize audio system
      initializeAudio().catch(() => {});

      // Set up push notifications with smart timing (non-blocking)
      setupAllNotifications(20, 0, user.uid).catch(err => logger.log('Notification setup error:', err));

      try {
        const { autoMigrateCurrentUser } = await import('../utils/migrateUserToGamification');
        await autoMigrateCurrentUser();
      } catch (migrationError) {
        logger.error('Migration error (non-blocking):', migrationError);
      }

      // ❄️ Check streak freeze auto-activation
      const freezeResult = await checkAndApplyStreakFreeze(user.uid);
      if (freezeResult.applied && freezeResult.message) {
        Alert.alert('Congelar Sequência! ❄️', freezeResult.message);
      }

      // 🎁 Check comeback bonus (lapsed user)
      const bonus = await checkComebackBonus(user.uid);
      if (bonus) {
        setComebackBonus(bonus);
        setShowComebackModal(true);
      }

      // 🎉 Load active events
      getActiveEvents().then(events => {
        setActiveEvents(events);
      }).catch(() => {});

      const result = await checkDailyLoginReward(user.uid);
      if (result) {
        setLoginResult(result);
        setLoginCalendarVisible(true);
        loadUserData();
      }

      // 🌿 Check adaptive difficulty (non-blocking)
      shouldShowDifficultyPrompt(user.uid).then(async (shouldShow) => {
        if (!shouldShow) return;
        const assessment = await assessDifficulty(user.uid);
        if (assessment.isStruggling && assessment.suggestion) {
          setDifficultySuggestion(assessment.suggestion);
          setDifficultyRate(assessment.recentCompletionRate);
          // Delay so it doesn't overlap with login calendar
          setTimeout(() => setShowDifficultyModal(true), 2000);
          await markDifficultyPromptShown(user.uid);
        }
      }).catch(() => {});
    } catch (error) {
      logger.error('Error checking daily login:', error);
    }
  };

  const loadUserData = async () => {
    try {
      setIsLoading(true);

      const userData = await getData('user');
      setUserName(userData?.displayName || 'amigo');
      setUserEmail(userData?.email || '');

      const user = auth().currentUser;
      if (user) {
        const userDoc = await firestore()
          .collection('users')
          .doc(user.uid)
          .get();

        const data = userDoc.data();
        const selectedTaskIds = data?.selectedTasks || [];

        const streak = data?.currentStreak || 0;
        setCurrentStreak(streak);

        const xp = data?.points || 0;
        const coins = data?.coins || 0;
        setUserXP(xp);
        setUserCoins(coins);

        const allTasks = await loadTasksFromIds(selectedTaskIds);

        const today = new Date().toISOString().split('T')[0];
        const todayCheckIn = await firestore()
          .collection('users')
          .doc(user.uid)
          .collection('checkIns')
          .doc(today)
          .get();

        const checkInData = todayCheckIn.data();

        const completedTaskIds = checkInData?.tasks
          ? Object.keys(checkInData.tasks).filter(id => checkInData.tasks[id] === true)
          : [];

        const validCompletedTaskIds = completedTaskIds.filter(id =>
          selectedTaskIds.includes(id)
        );

        const pendingTasks = allTasks.filter(
          (task: any) => !validCompletedTaskIds.includes(task.id)
        );

        setUserTasks(pendingTasks);

        const allTasksCompleted =
          validCompletedTaskIds.length === allTasks.length && allTasks.length > 0;
        if (allTasksCompleted && !checkInData?.isPartial) {
          setLastCheckIn(new Date().toISOString());
        } else {
          setLastCheckIn(null);
        }
      }
    } catch (error) {
      logger.error('Error loading user data:', error);
      Alert.alert('Erro', 'Nao foi possivel carregar suas tarefas.');
    } finally {
      setIsLoading(false);
    }
  };

  const loadTasksFromIds = async (taskIds: string[]): Promise<DailyTask[]> => {
    const selectedTasks = availableTasks
      .filter((task: any) => taskIds.includes(task.id))
      .map((task: any) => ({
        id: task.id,
        title: task.title,
        category: task.category as any,
        icon: task.icon,
        isCustom: task.isCustom || false,
      }));

    const user = auth().currentUser;
    let customTasks: DailyTask[] = [];

    if (user) {
      const userDoc = await firestore()
        .collection('users')
        .doc(user.uid)
        .get();

      const data = userDoc.data();
      const firestoreCustomTasks = data?.customTasks || [];

      customTasks = firestoreCustomTasks
        .filter((task: any) => taskIds.includes(task.id))
        .map((task: any) => ({
          id: task.id,
          title: task.title,
          category: task.category as any,
          icon: task.icon,
          isCustom: true,
        }));
    }

    return [...selectedTasks, ...customTasks];
  };

  const handleLogout = () => {
    Alert.alert(
      'Sair da conta',
      'Tem certeza que deseja sair?',
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Sair',
          style: 'destructive',
          onPress: async () => {
            try {
              setSettingsModalVisible(false);
              await auth().signOut();
              await clearAllData();
              router.replace('/login' as any);
            } catch (error) {
              logger.error('Logout error:', error);
              Alert.alert('Erro', 'Nao foi possivel sair. Tente novamente.');
            }
          },
        },
      ]
    );
  };

  const handleResetOnboarding = () => {
    Alert.alert(
      'Refazer Onboarding',
      'Isso vai reiniciar o tutorial inicial. Seus dados de progresso serao mantidos. Continuar?',
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Refazer',
          onPress: async () => {
            try {
              setSettingsModalVisible(false);
              const { setData } = await import('../dataManager');
              await setData('onboardingState', {
                isFirstTime: true,
                currentStep: 0,
                completedSteps: [],
                skippedSteps: [],
                startedAt: new Date().toISOString(),
                totalSteps: 5,
              });
              router.replace('/(tabs)/onboarding' as any);
            } catch (error) {
              logger.error('Reset onboarding error:', error);
            }
          },
        },
      ]
    );
  };

  const handlePlayPress = () => {
    if (userTasks.length === 0) {
      Alert.alert(
        'Sem tarefas',
        'Voce ainda nao tem tarefas configuradas. Quer adicionar algumas agora?',
        [
          { text: 'Cancelar', style: 'cancel' },
          { text: 'Adicionar', onPress: () => router.push('/tarefas' as any) },
        ]
      );
      return;
    }
    gamificationHaptics.buttonPress();
    router.push('/(tabs)/mode-selection' as any);
  };

  const alreadyCheckedToday = lastCheckIn !== null && userTasks.length === 0;

  return (
    <View style={styles.container}>
      {/* Gradient Background */}
      <LinearGradient
        colors={[colors.backgroundGradientStart, colors.backgroundGradientEnd]}
        style={StyleSheet.absoluteFill}
      />

      {/* Decorative blur circles */}
      <View style={[styles.decorativeCircle, styles.decorativeCircle1, { backgroundColor: colors.primary + '20' }]} />
      <View style={[styles.decorativeCircle, styles.decorativeCircle2, { backgroundColor: colors.secondary + '15' }]} />

      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={[
          styles.scrollContent,
          { paddingTop: insets.top + 10, paddingBottom: insets.bottom + 20 },
        ]}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor={colors.primary}
            colors={[colors.primary]}
          />
        }
      >
        {/* Header with Theme Toggle */}
        <View style={styles.headerRow}>
          <View style={styles.headerTextContainer}>
            <Text style={[styles.greeting, { color: colors.text }]}>
              Ola, {userName}!
            </Text>
            <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
              {alreadyCheckedToday
                ? 'Todas as tarefas completas!'
                : userTasks.length > 0
                ? `${userTasks.length} ${userTasks.length === 1 ? 'tarefa pendente' : 'tarefas pendentes'}`
                : 'Configure suas tarefas para comecar!'}
            </Text>
            {userTasks.length === 0 && !alreadyCheckedToday && (
              <Image source={require('@/assets/images/ghost.png')} style={{ width: 40, height: 40, marginTop: 4, opacity: 0.6 }} resizeMode="contain" />
            )}
          </View>
          <View style={styles.headerActions}>
            <ThemeToggleIcon style={styles.themeToggle} />
            <TouchableOpacity
              style={[styles.profileButton, { backgroundColor: isDark ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.06)' }]}
              onPress={() => setSettingsModalVisible(true)}
              activeOpacity={0.7}
            >
              <UserIcon size={22} color={colors.text} />
            </TouchableOpacity>
          </View>
        </View>

        {/* Stats Header with Glass Effect */}
        <View style={styles.statsWrapper}>
          <StatsHeader xp={userXP} coins={userCoins} streak={currentStreak} />
        </View>

        {/* Daily Surprise Tip Card */}
        {(() => {
          const tip = getDailyTip();
          return (
            <View style={styles.tipCardWrapper}>
              <GlassCard intensity="light" style={styles.tipCard} noPadding>
                <View style={styles.tipCardContent}>
                  <Text style={styles.tipEmoji}>{tip.emoji}</Text>
                  <View style={styles.tipTextContainer}>
                    <Text style={[styles.tipTitle, { color: colors.primary }]}>{tip.title}</Text>
                    <Text style={[styles.tipText, { color: colors.text }]}>{tip.text}</Text>
                  </View>
                </View>
              </GlassCard>
            </View>
          );
        })()}

        {/* Active Events Banners */}
        {activeEvents.length > 0 && activeEvents.map((event: any) => (
          <EventBanner
            key={event.id}
            name={event.name}
            description={event.description}
            emoji={event.emoji}
            colors={event.colors}
            endDate={event.endDate}
            multiplier={event.multiplier || 1}
          />
        ))}

        {/* Coach Container with Luxury Effects */}
        <View style={styles.coachSection}>
          {/* Floating particles for atmosphere */}
          <View style={styles.particlesContainer}>
            <FloatingParticle delay={0} size={8} color={colors.primary + '60'} startX={20} startY={100} />
            <FloatingParticle delay={1} size={6} color={colors.coins + '50'} startX={width * 0.7} startY={120} />
            <FloatingParticle delay={2} size={10} color={colors.secondary + '40'} startX={40} startY={180} />
            <FloatingParticle delay={3} size={5} color={colors.streak + '50'} startX={width * 0.6} startY={80} />
            <FloatingParticle delay={4} size={7} color={colors.primary + '40'} startX={width * 0.5} startY={200} />
          </View>

          {/* Animated glow rings */}
          <View style={styles.glowContainer}>
            <Animated.View style={[styles.glowRing, styles.glowRing1, glowRing1Style, { borderColor: colors.primary + '40' }]} />
            <Animated.View style={[styles.glowRing, styles.glowRing2, glowRing2Style, { borderColor: colors.secondary + '30' }]} />

            {/* Rotating accent ring with dots */}
            <Animated.View style={[styles.accentRing, ringRotationStyle]}>
              <View style={[styles.accentDot, { backgroundColor: colors.primary, top: 0, left: '50%', marginLeft: -3 }]} />
              <View style={[styles.accentDot, { backgroundColor: colors.coins, bottom: 0, left: '50%', marginLeft: -3 }]} />
              <View style={[styles.accentDot, { backgroundColor: colors.streak, left: 0, top: '50%', marginTop: -3 }]} />
              <View style={[styles.accentDot, { backgroundColor: colors.secondary, right: 0, top: '50%', marginTop: -3 }]} />
            </Animated.View>

            {/* Coach container with soft edges */}
            <Animated.View style={[styles.coachCard, coachFloatStyle]}>
              {/* Soft outer glow */}
              <View style={[styles.coachSoftGlow, { backgroundColor: isDark ? colors.primary + '15' : colors.primary + '10' }]} />

              {/* Background circle - decorative backdrop only */}
              <LinearGradient
                colors={isDark
                  ? ['rgba(25,25,45,0.5)', 'rgba(15,15,35,0.55)']
                  : ['rgba(255,255,255,0.9)', 'rgba(245,248,255,0.85)']}
                style={styles.coachCardGradient}
              >
                {Platform.OS === 'ios' && (
                  <BlurView
                    intensity={isDark ? 50 : 30}
                    tint={isDark ? 'dark' : 'light'}
                    style={StyleSheet.absoluteFill}
                  />
                )}
              </LinearGradient>

              {/* Coach Image */}
              <Image
                source={currentSkin.source}
                style={styles.coachImage}
                resizeMode="contain"
              />

              {/* Soft bottom fade - blends seal into background */}
              <LinearGradient
                colors={['transparent', 'transparent', isDark ? 'rgba(15,15,35,0.3)' : 'rgba(245,248,255,0.3)', isDark ? 'rgba(15,15,35,0.6)' : 'rgba(245,248,255,0.6)']}
                locations={[0, 0.6, 0.85, 1]}
                style={styles.coachBottomFade}
              />

              {/* Sparkle accents */}
              <View style={styles.sparkleTopLeft}>
                <SparkleIcon size={16} color={colors.coins + 'CC'} />
              </View>
              <View style={styles.sparkleBottomRight}>
                <SparkleIcon size={14} color={colors.primary + 'CC'} />
              </View>
            </Animated.View>
          </View>

          {/* Streak Badge */}
          {currentStreak > 0 && (
            <View style={styles.streakBadgeContainer}>
              <LinearGradient
                colors={gradients.streak.colors as [string, string]}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={styles.streakBadge}
              >
                <TieredFlameIcon size={26} streak={currentStreak} />
                <Text style={styles.streakText}>
                  {currentStreak} {currentStreak === 1 ? 'dia' : 'dias'}
                </Text>
              </LinearGradient>
            </View>
          )}

          {/* Play Button with Luxury Glow */}
          {!alreadyCheckedToday && (
            <Animated.View style={[styles.playButtonContainer, playButtonAnimatedStyle]}>
              <TouchableOpacity
                onPress={handlePlayPress}
                onPressIn={handlePlayPressIn}
                onPressOut={handlePlayPressOut}
                disabled={isLoading}
                activeOpacity={0.9}
              >
                {/* Outer glow effect */}
                <View style={[styles.playButtonGlow, { backgroundColor: colors.primary + '30' }]} />
                <View style={styles.playButtonOuter}>
                  {Platform.OS === 'ios' && (
                    <BlurView
                      intensity={isDark ? 60 : 40}
                      tint={isDark ? 'dark' : 'light'}
                      style={StyleSheet.absoluteFill}
                    />
                  )}
                  <LinearGradient
                    colors={gradients.primary.colors as [string, string]}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 1 }}
                    style={styles.playButtonGradient}
                  >
                    <View style={styles.playIconContainer}>
                      <Text style={styles.playIcon}>▶</Text>
                    </View>
                  </LinearGradient>
                </View>
              </TouchableOpacity>
              <Text style={[styles.playLabel, { color: colors.textSecondary }]}>
                Iniciar Check-in
              </Text>
            </Animated.View>
          )}

          {/* Completed Message */}
          {alreadyCheckedToday && (
            <View style={styles.completedCardWrapper}>
              <LinearGradient
                colors={['rgba(255, 215, 0, 0.15)', 'rgba(255, 140, 0, 0.25)', 'rgba(147, 51, 234, 0.15)']}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={styles.completedCardBorder}
              >
                <View style={[styles.completedCardInner, { backgroundColor: colors.glass.backgroundStrong }]}>
                  {/* Decorative glow */}
                  <View style={[styles.completedGlow, { backgroundColor: colors.coins + '20' }]} />

                  <View style={styles.completedIconContainer}>
                    <LinearGradient
                      colors={gradients.coins.colors as [string, string]}
                      start={{ x: 0, y: 0 }}
                      end={{ x: 1, y: 1 }}
                      style={styles.completedIconCircle}
                    >
                      <CelebrationIcon size={40} color="#FFC800" />
                    </LinearGradient>
                  </View>

                  <Text style={[styles.completedTitle, { color: colors.text }]}>
                    Parabéns!
                  </Text>
                  <Text style={[styles.completedText, { color: colors.textSecondary }]}>
                    Todas as tarefas completas hoje
                  </Text>

                  {/* XP Badge */}
                  <View style={styles.completedBadgeRow}>
                    <LinearGradient
                      colors={gradients.streak.colors as [string, string]}
                      start={{ x: 0, y: 0 }}
                      end={{ x: 1, y: 0 }}
                      style={styles.completedBadge}
                    >
                      <FlameIcon size={16} />
                      <Text style={styles.completedBadgeText}>Check-in completo!</Text>
                    </LinearGradient>
                  </View>
                </View>
              </LinearGradient>
            </View>
          )}
        </View>

        {/* Action Buttons */}
        <View style={styles.actionsContainer}>
          {alreadyCheckedToday ? (
            <>
              <GlassButton
                title="+ Adicionar Mais Tarefas"
                onPress={() => router.push('/tarefas' as any)}
                variant="primary"
                fullWidth
              />
              <GlassButton
                title="Ver Minhas Tarefas"
                onPress={() => router.push('/task-streaks' as any)}
                variant="secondary"
                fullWidth
                style={styles.buttonSpacing}
              />
            </>
          ) : (
            <>
              <GlassButton
                title="Gerenciar Tarefas"
                onPress={() => router.push('/tarefas' as any)}
                variant="secondary"
                fullWidth
              />
              <GlassButton
                title="Ver Minhas Tarefas"
                onPress={() => router.push('/task-streaks' as any)}
                variant="ghost"
                fullWidth
                style={styles.buttonSpacing}
              />
            </>
          )}

          {/* Quick Actions Row */}
          <View style={styles.quickActionsRow}>
            <TouchableOpacity
              style={styles.quickActionCard}
              onPress={() => router.push('/(tabs)/shop' as any)}
              activeOpacity={0.8}
            >
              <LinearGradient
                colors={gradients.coins.colors as [string, string]}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={styles.quickActionGradient}
              >
                <ShoppingBagIcon size={34} color="#fff" />
                <Text style={styles.quickActionLabel}>Loja</Text>
              </LinearGradient>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.quickActionCard}
              onPress={() => router.push('/(tabs)/achievements' as any)}
              activeOpacity={0.8}
            >
              <LinearGradient
                colors={gradients.achievement.colors as [string, string]}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={styles.quickActionGradient}
              >
                <TrophyIcon size={34} color="#fff" />
                <Text style={styles.quickActionLabel}>Conquistas</Text>
              </LinearGradient>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.quickActionCard}
              onPress={() => router.push('/(tabs)/stats' as any)}
              activeOpacity={0.8}
            >
              <LinearGradient
                colors={gradients.primary.colors as [string, string]}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={styles.quickActionGradient}
              >
                <ChartIcon size={34} color="#fff" />
                <Text style={styles.quickActionLabel}>Stats</Text>
              </LinearGradient>
            </TouchableOpacity>
          </View>
        </View>
      </ScrollView>

      {/* Daily Login Calendar Modal */}
      <DailyLoginCalendar
        visible={loginCalendarVisible}
        onClose={() => setLoginCalendarVisible(false)}
        currentDay={loginResult?.dayInCycle || 1}
        loginStreak={loginResult?.loginStreak || 1}
        coinsEarned={loginResult?.reward.amount || 0}
      />

      {/* Adaptive Difficulty Modal */}
      <AdaptiveDifficultyModal
        visible={showDifficultyModal}
        suggestion={difficultySuggestion}
        completionRate={difficultyRate}
        onAction={async (suggestion) => {
          setShowDifficultyModal(false);
          const user = auth().currentUser;
          if (!user) return;
          if (suggestion === 'easy_mode') {
            await enableEasyMode(user.uid, 3);
            Alert.alert('Modo Leve ativado!', 'Nos proximos 3 dias, vamos focar em menos tarefas.');
          } else if (suggestion === 'reduce_tasks') {
            router.push('/(tabs)/mode-selection' as any);
          } else if (suggestion === 'take_break') {
            router.push('/(tabs)/shop' as any);
          }
        }}
        onDismiss={() => setShowDifficultyModal(false)}
      />

      {/* Comeback Modal */}
      <ComebackModal
        visible={showComebackModal}
        bonus={comebackBonus}
        onClaim={async () => {
          const user = auth().currentUser;
          if (user && comebackBonus) {
            await claimComebackBonus(user.uid, comebackBonus);
            setShowComebackModal(false);
            setComebackBonus(null);
            loadUserData();
          }
        }}
      />

      {/* Settings/Profile Modal */}
      <Modal
        visible={settingsModalVisible}
        animationType="slide"
        transparent
        onRequestClose={() => setSettingsModalVisible(false)}
      >
        <TouchableWithoutFeedback onPress={() => setSettingsModalVisible(false)}>
          <View style={styles.modalOverlay}>
            <TouchableWithoutFeedback onPress={(e) => e.stopPropagation()}>
              <View style={[styles.modalCard, { backgroundColor: isDark ? 'rgba(26, 31, 58, 0.98)' : 'rgba(255, 255, 255, 0.98)' }]}>
                <LinearGradient
                  colors={isDark
                    ? ['rgba(255, 255, 255, 0.08)', 'rgba(255, 255, 255, 0.03)']
                    : ['rgba(0, 0, 0, 0.02)', 'rgba(0, 0, 0, 0.05)']}
                  style={styles.modalGradient}
                />

                {/* Close button */}
                <TouchableOpacity
                  style={[styles.modalCloseButton, { backgroundColor: isDark ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.06)' }]}
                  onPress={() => setSettingsModalVisible(false)}
                >
                  <CloseIcon size={22} color={colors.text} />
                </TouchableOpacity>

                {/* Profile section */}
                <View style={styles.modalProfileSection}>
                  <View style={[styles.modalAvatar, { backgroundColor: colors.primary + '20' }]}>
                    <UserIcon size={32} color={colors.primary} />
                  </View>
                  <Text style={[styles.modalUserName, { color: colors.text }]}>{userName}</Text>
                  {userEmail ? (
                    <Text style={[styles.modalUserEmail, { color: colors.textSecondary }]}>{userEmail}</Text>
                  ) : null}
                </View>

                {/* Divider */}
                <View style={[styles.modalDivider, { backgroundColor: isDark ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.08)' }]} />

                <ScrollView
                  showsVerticalScrollIndicator={false}
                  bounces={true}
                  contentContainerStyle={styles.modalScrollContent}
                >
                {/* Action buttons */}
                <View style={styles.modalActions}>
                  <TouchableOpacity
                    style={[styles.modalActionItem, { backgroundColor: isDark ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.03)' }]}
                    onPress={() => {
                      setSettingsModalVisible(false);
                      router.push('/tarefas' as any);
                    }}
                    activeOpacity={0.7}
                  >
                    <View style={[styles.modalActionIcon, { backgroundColor: colors.primary + '20' }]}>
                      <SparkleIcon size={20} color={colors.primary} />
                    </View>
                    <Text style={[styles.modalActionText, { color: colors.text }]}>Gerenciar Tarefas</Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={[styles.modalActionItem, { backgroundColor: isDark ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.03)' }]}
                    onPress={() => {
                      setSettingsModalVisible(false);
                      router.push('/task-streaks' as any);
                    }}
                    activeOpacity={0.7}
                  >
                    <View style={[styles.modalActionIcon, { backgroundColor: colors.streak + '20' }]}>
                      <FlameIcon size={20} color={colors.streak} />
                    </View>
                    <Text style={[styles.modalActionText, { color: colors.text }]}>Minhas Sequencias</Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={[styles.modalActionItem, { backgroundColor: isDark ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.03)' }]}
                    onPress={() => {
                      setSettingsModalVisible(false);
                      router.push('/(tabs)/journey' as any);
                    }}
                    activeOpacity={0.7}
                  >
                    <View style={[styles.modalActionIcon, { backgroundColor: colors.streak + '20' }]}>
                      <FlameIcon size={20} />
                    </View>
                    <Text style={[styles.modalActionText, { color: colors.text }]}>Mapa da Jornada</Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={[styles.modalActionItem, { backgroundColor: isDark ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.03)' }]}
                    onPress={() => {
                      setSettingsModalVisible(false);
                      router.push('/(tabs)/skins' as any);
                    }}
                    activeOpacity={0.7}
                  >
                    <View style={[styles.modalActionIcon, { backgroundColor: colors.achievement + '20' }]}>
                      <SparkleIcon size={20} color={colors.achievement} />
                    </View>
                    <Text style={[styles.modalActionText, { color: colors.text }]}>Skins da Foca</Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={[styles.modalActionItem, { backgroundColor: isDark ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.03)' }]}
                    onPress={() => {
                      setSettingsModalVisible(false);
                      router.push('/(tabs)/shop' as any);
                    }}
                    activeOpacity={0.7}
                  >
                    <View style={[styles.modalActionIcon, { backgroundColor: colors.coins + '20' }]}>
                      <ShoppingBagIcon size={20} color={colors.coins} />
                    </View>
                    <Text style={[styles.modalActionText, { color: colors.text }]}>Loja</Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={[styles.modalActionItem, { backgroundColor: isDark ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.03)' }]}
                    onPress={() => {
                      setSettingsModalVisible(false);
                      router.push('/(tabs)/league' as any);
                    }}
                    activeOpacity={0.7}
                  >
                    <View style={[styles.modalActionIcon, { backgroundColor: colors.info + '20' }]}>
                      <TrophyIcon size={20} color={colors.info} />
                    </View>
                    <Text style={[styles.modalActionText, { color: colors.text }]}>Liga Semanal</Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={[styles.modalActionItem, { backgroundColor: isDark ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.03)' }]}
                    onPress={() => {
                      setSettingsModalVisible(false);
                      router.push('/(tabs)/friends' as any);
                    }}
                    activeOpacity={0.7}
                  >
                    <View style={[styles.modalActionIcon, { backgroundColor: colors.success + '20' }]}>
                      <UserIcon size={20} color={colors.success} />
                    </View>
                    <Text style={[styles.modalActionText, { color: colors.text }]}>Amigos</Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={[styles.modalActionItem, { backgroundColor: isDark ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.03)' }]}
                    onPress={() => {
                      setSettingsModalVisible(false);
                      router.push('/(tabs)/achievements' as any);
                    }}
                    activeOpacity={0.7}
                  >
                    <View style={[styles.modalActionIcon, { backgroundColor: colors.coins + '20' }]}>
                      <TrophyIcon size={20} color={colors.coins} />
                    </View>
                    <Text style={[styles.modalActionText, { color: colors.text }]}>Conquistas</Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={[styles.modalActionItem, { backgroundColor: isDark ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.03)' }]}
                    onPress={() => {
                      setSettingsModalVisible(false);
                      router.push('/(tabs)/stats' as any);
                    }}
                    activeOpacity={0.7}
                  >
                    <View style={[styles.modalActionIcon, { backgroundColor: colors.primary + '20' }]}>
                      <ChartIcon size={20} color={colors.primary} />
                    </View>
                    <Text style={[styles.modalActionText, { color: colors.text }]}>Estatísticas</Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={[styles.modalActionItem, { backgroundColor: isDark ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.03)' }]}
                    onPress={() => {
                      setSettingsModalVisible(false);
                      router.push('/(tabs)/inventory' as any);
                    }}
                    activeOpacity={0.7}
                  >
                    <View style={[styles.modalActionIcon, { backgroundColor: colors.achievement + '20' }]}>
                      <ControllerIcon size={20} color={colors.achievement} />
                    </View>
                    <Text style={[styles.modalActionText, { color: colors.text }]}>Inventário</Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={[styles.modalActionItem, { backgroundColor: isDark ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.03)' }]}
                    onPress={() => {
                      setSettingsModalVisible(false);
                      router.push('/(tabs)/settings' as any);
                    }}
                    activeOpacity={0.7}
                  >
                    <View style={[styles.modalActionIcon, { backgroundColor: colors.textSecondary + '20' }]}>
                      <BellIcon size={20} color={colors.textSecondary} />
                    </View>
                    <Text style={[styles.modalActionText, { color: colors.text }]}>Configuracoes</Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={[styles.modalActionItem, { backgroundColor: isDark ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.03)' }]}
                    onPress={() => {
                      setSettingsModalVisible(false);
                      router.push('/(tabs)/help' as any);
                    }}
                    activeOpacity={0.7}
                  >
                    <View style={[styles.modalActionIcon, { backgroundColor: colors.info + '20' }]}>
                      <HelpIcon size={20} color={colors.info} />
                    </View>
                    <Text style={[styles.modalActionText, { color: colors.text }]}>Ajuda & FAQ</Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={[styles.modalActionItem, { backgroundColor: isDark ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.03)' }]}
                    onPress={handleResetOnboarding}
                    activeOpacity={0.7}
                  >
                    <View style={[styles.modalActionIcon, { backgroundColor: colors.warning + '20' }]}>
                      <AlertIcon size={20} color={colors.warning} />
                    </View>
                    <Text style={[styles.modalActionText, { color: colors.text }]}>Refazer Tutorial</Text>
                  </TouchableOpacity>
                </View>

                {/* Logout button */}
                <TouchableOpacity
                  style={styles.logoutButton}
                  onPress={handleLogout}
                  activeOpacity={0.7}
                >
                  <LinearGradient
                    colors={gradients.error.colors as [string, string]}
                    start={gradients.error.start}
                    end={gradients.error.end}
                    style={styles.logoutGradient}
                  >
                    <Text style={styles.logoutText}>Sair da Conta</Text>
                  </LinearGradient>
                </TouchableOpacity>
                </ScrollView>
              </View>
            </TouchableWithoutFeedback>
          </View>
        </TouchableWithoutFeedback>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    paddingHorizontal: 20,
  },

  // Decorative elements
  decorativeCircle: {
    position: 'absolute',
    borderRadius: 999,
  },
  decorativeCircle1: {
    width: 300,
    height: 300,
    top: -100,
    right: -100,
  },
  decorativeCircle2: {
    width: 200,
    height: 200,
    bottom: 100,
    left: -80,
  },

  // Header
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 20,
  },
  headerTextContainer: {
    flex: 1,
  },
  greeting: {
    fontSize: 32,
    fontWeight: '800',
    marginBottom: 4,
  },
  subtitle: {
    fontSize: 16,
    fontWeight: '500',
  },
  themeToggle: {
    marginLeft: 16,
  },

  // Stats
  statsWrapper: {
    marginBottom: 24,
  },

  // Daily Tip Card
  tipCardWrapper: {
    paddingHorizontal: 20,
    marginBottom: 16,
  },
  tipCard: {
    borderRadius: 16,
  },
  tipCardContent: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 14,
    gap: 12,
  },
  tipEmoji: {
    fontSize: 28,
  },
  tipTextContainer: {
    flex: 1,
    gap: 2,
  },
  tipTitle: {
    fontSize: 13,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  tipText: {
    fontSize: 14,
    fontWeight: '500',
    lineHeight: 20,
  },

  // Coach Section with Luxury Effects
  coachSection: {
    alignItems: 'center',
    marginBottom: 32,
    minHeight: 340,
  },
  particlesContainer: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    zIndex: 0,
  },
  glowContainer: {
    width: width * 0.85,
    maxWidth: 360,
    aspectRatio: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  glowRing: {
    position: 'absolute',
    borderRadius: 999,
    borderWidth: 1.5,
  },
  glowRing1: {
    width: '95%',
    height: '95%',
  },
  glowRing2: {
    width: '105%',
    height: '105%',
  },
  accentRing: {
    position: 'absolute',
    width: '95%',
    height: '95%',
    borderRadius: 999,
  },
  accentDot: {
    position: 'absolute',
    width: 6,
    height: 6,
    borderRadius: 3,
    opacity: 0.7,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.2,
    shadowRadius: 3,
    elevation: 3,
  },
  coachCard: {
    width: '80%',
    aspectRatio: 1,
    borderRadius: 999,
    overflow: 'hidden',
    justifyContent: 'center',
    alignItems: 'center',
  },
  coachSoftGlow: {
    position: 'absolute',
    width: '115%',
    height: '115%',
    borderRadius: 999,
    opacity: 0.8,
  },
  coachCardGradient: {
    width: '100%',
    height: '100%',
    borderRadius: 999,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.15,
    shadowRadius: 30,
    elevation: 12,
  },
  coachImage: {
    position: 'absolute',
    width: '90%',
    height: '90%',
    top: '5%',
  },
  coachBottomFade: {
    position: 'absolute',
    bottom: -2,
    left: 0,
    right: 0,
    height: '40%',
    borderBottomLeftRadius: 999,
    borderBottomRightRadius: 999,
  },
  sparkleTopLeft: {
    position: 'absolute',
    top: '12%',
    left: '12%',
    opacity: 0.8,
  },
  sparkleBottomRight: {
    position: 'absolute',
    bottom: '15%',
    right: '15%',
    opacity: 0.7,
  },

  // Streak Badge
  streakBadgeContainer: {
    marginTop: -20,
    zIndex: 10,
  },
  streakBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 25,
    shadowColor: '#F97316',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 6,
  },
  streakText: {
    fontSize: 16,
    fontWeight: '700',
    color: '#FFFFFF',
    marginLeft: 8,
  },

  // Play Button with Luxury Glow
  playButtonContainer: {
    alignItems: 'center',
    marginTop: 24,
  },
  playButtonGlow: {
    position: 'absolute',
    width: 120,
    height: 120,
    borderRadius: 60,
    top: -16,
    left: -16,
  },
  playButtonOuter: {
    width: 88,
    height: 88,
    borderRadius: 44,
    overflow: 'hidden',
    shadowColor: '#3470B2',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.5,
    shadowRadius: 20,
    elevation: 16,
  },
  playButtonGradient: {
    width: '100%',
    height: '100%',
    justifyContent: 'center',
    alignItems: 'center',
  },
  playIconContainer: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: 'rgba(255,255,255,0.15)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  playIcon: {
    fontSize: 28,
    color: '#FFFFFF',
    marginLeft: 4,
  },
  playLabel: {
    marginTop: 16,
    fontSize: 15,
    fontWeight: '700',
    letterSpacing: 0.5,
  },

  // Completed Card
  completedCardWrapper: {
    marginTop: 24,
  },
  completedCardBorder: {
    borderRadius: 24,
    padding: 2,
  },
  completedCardInner: {
    borderRadius: 22,
    alignItems: 'center',
    paddingVertical: 28,
    paddingHorizontal: 32,
    overflow: 'hidden',
  },
  completedGlow: {
    position: 'absolute',
    width: 200,
    height: 200,
    borderRadius: 100,
    top: -60,
    right: -40,
  },
  completedIconContainer: {
    marginBottom: 16,
  },
  completedIconCircle: {
    width: 72,
    height: 72,
    borderRadius: 36,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#FFD700',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.4,
    shadowRadius: 12,
    elevation: 6,
  },
  completedTitle: {
    fontSize: 28,
    fontWeight: '800',
    marginBottom: 6,
  },
  completedText: {
    fontSize: 16,
    fontWeight: '500',
  },
  completedBadgeRow: {
    marginTop: 16,
  },
  completedBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
  },
  completedBadgeText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '700',
  },

  // Actions
  actionsContainer: {
    marginTop: 8,
  },
  buttonSpacing: {
    marginTop: 12,
  },

  // Quick Actions
  quickActionsRow: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 20,
  },
  quickActionCard: {
    flex: 1,
    borderRadius: 16,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 8,
    elevation: 4,
  },
  quickActionGradient: {
    paddingVertical: 22,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
  },
  quickActionLabel: {
    fontSize: 15,
    fontWeight: '800',
    color: '#FFFFFF',
    letterSpacing: 0.2,
  },

  // Header actions
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  profileButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(128,128,128,0.15)',
  },

  // Settings Modal
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.6)',
    justifyContent: 'flex-end',
  },
  modalCard: {
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    padding: 24,
    paddingTop: 32,
    maxHeight: '90%',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -10 },
    shadowOpacity: 0.3,
    shadowRadius: 20,
    elevation: 20,
  },
  modalScrollContent: {
    paddingBottom: 8,
  },
  modalGradient: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
  },
  modalCloseButton: {
    position: 'absolute',
    top: 16,
    right: 16,
    width: 36,
    height: 36,
    borderRadius: 18,
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 1,
  },
  modalProfileSection: {
    alignItems: 'center',
    marginBottom: 20,
  },
  modalAvatar: {
    width: 64,
    height: 64,
    borderRadius: 32,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 12,
  },
  modalUserName: {
    fontSize: 22,
    fontWeight: '800',
    marginBottom: 4,
  },
  modalUserEmail: {
    fontSize: 14,
    fontWeight: '500',
  },
  modalDivider: {
    height: 1,
    marginBottom: 16,
  },
  modalActions: {
    gap: 8,
    marginBottom: 20,
  },
  modalActionItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 14,
    paddingHorizontal: 16,
    borderRadius: 14,
    gap: 14,
  },
  modalActionIcon: {
    width: 40,
    height: 40,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalActionText: {
    fontSize: 16,
    fontWeight: '600',
  },
  logoutButton: {
    borderRadius: 16,
    overflow: 'hidden',
    marginTop: 4,
  },
  logoutGradient: {
    paddingVertical: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  logoutText: {
    fontSize: 16,
    fontWeight: '700',
    color: '#FFFFFF',
    letterSpacing: 0.5,
  },
});
