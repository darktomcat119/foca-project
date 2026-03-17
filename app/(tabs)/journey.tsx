/**
 * Journey Map Screen
 * Visual progression map with milestone regions and rewards
 */

import { Image as ExpoImage } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { useFocusEffect, useRouter } from 'expo-router';
import React, { useCallback, useRef, useState } from 'react';
import {
  Dimensions,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import Animated, {
  FadeInDown,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { GlassCard } from '../components/ui/GlassCard';
import StatsHeader from '../components/StatsHeader';
import { auth } from '../firebaseConfig';
import { useTheme } from '../hooks/useTheme';
import { FlameIcon, SparkleIcon, TrophyIcon } from '../components/icons';
import logger from '../utils/logger';
import { safeGoBack } from '../utils/navigation';

const { width } = Dimensions.get('window');

// ============================================================================
// JOURNEY MILESTONES
// ============================================================================

interface JourneyMilestone {
  day: number;
  title: string;
  region: string;
  emoji: string;
  reward: string;
  color: string;
  description: string;
}

const MILESTONES: JourneyMilestone[] = [
  { day: 1,   title: 'Primeiro Passo',       region: 'Mar da Clareza',      emoji: '🌊', reward: '10 moedas',           color: '#4FC3F7', description: 'Voce comecou sua jornada!' },
  { day: 3,   title: 'Triplo Combo',          region: 'Mar da Clareza',      emoji: '🐚', reward: '15 moedas',           color: '#29B6F6', description: '3 dias seguidos!' },
  { day: 7,   title: 'Semana Completa',       region: 'Ilha do Foco',        emoji: '🏝️', reward: '25 moedas + caixa',   color: '#66BB6A', description: 'Uma semana inteira!' },
  { day: 14,  title: 'Duas Semanas',          region: 'Ilha do Foco',        emoji: '🌴', reward: '40 moedas',           color: '#43A047', description: 'Consistencia!' },
  { day: 21,  title: 'Tres Semanas',          region: 'Montanha das Tarefas', emoji: '⛰️', reward: '50 moedas + caixa',  color: '#8D6E63', description: 'Quase um mes!' },
  { day: 30,  title: 'Um Mes!',               region: 'Montanha das Tarefas', emoji: '🏔️', reward: '75 moedas + skin',   color: '#795548', description: 'Um mes inteiro!' },
  { day: 50,  title: 'Meio Centenario',       region: 'Farol da Sequencia',  emoji: '🔥', reward: '100 moedas + caixa',  color: '#FF7043', description: '50 dias incriveis!' },
  { day: 75,  title: 'Tres Quartos',          region: 'Farol da Sequencia',  emoji: '💪', reward: '120 moedas',          color: '#F4511E', description: 'Imparavel!' },
  { day: 100, title: 'Centenario',            region: 'Pico da Excelencia',  emoji: '💎', reward: '200 moedas + skin',   color: '#AB47BC', description: '100 dias! Lendario!' },
  { day: 200, title: 'Duplo Centenario',      region: 'Pico da Excelencia',  emoji: '👑', reward: '300 moedas + skin',   color: '#7E57C2', description: 'Absolutamente incrivel!' },
  { day: 365, title: 'Um Ano Completo',       region: 'Templo da Maestria',  emoji: '🏆', reward: '500 moedas + lendario', color: '#FFB300', description: 'Maestria total!' },
];

const REGION_IMAGES: Record<string, any> = {
  'Mar da Clareza': require('@/assets/images/tasks/natureza.png'),
  'Ilha do Foco': require('@/assets/images/foco.png'),
  'Montanha das Tarefas': require('@/assets/images/tasks/ferramentas.png'),
  'Farol da Sequencia': require('@/assets/images/estrela.png'),
  'Pico da Excelencia': require('@/assets/images/desafio.png'),
  'Templo da Maestria': require('@/assets/images/diario.png'),
};

const REGIONS = [
  { name: 'Mar da Clareza',       emoji: '🌊', color: '#4FC3F7', startDay: 0,   endDay: 6 },
  { name: 'Ilha do Foco',         emoji: '🏝️', color: '#66BB6A', startDay: 7,   endDay: 20 },
  { name: 'Montanha das Tarefas', emoji: '⛰️', color: '#8D6E63', startDay: 21,  endDay: 49 },
  { name: 'Farol da Sequencia',   emoji: '🔥', color: '#FF7043', startDay: 50,  endDay: 99 },
  { name: 'Pico da Excelencia',   emoji: '💎', color: '#AB47BC', startDay: 100, endDay: 364 },
  { name: 'Templo da Maestria',   emoji: '🏆', color: '#FFB300', startDay: 365, endDay: 9999 },
];

export default function JourneyScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { colors, gradients, isDark } = useTheme();
  const scrollRef = useRef<ScrollView>(null);

  const [totalCheckIns, setTotalCheckIns] = useState(0);
  const [currentStreak, setCurrentStreak] = useState(0);
  const [userXP, setUserXP] = useState(0);
  const [userCoins, setUserCoins] = useState(0);
  const [refreshing, setRefreshing] = useState(false);

  // Pulsing animation for current milestone
  const pulseScale = useSharedValue(1);
  React.useEffect(() => {
    pulseScale.value = withRepeat(
      withSequence(
        withTiming(1.15, { duration: 800 }),
        withTiming(1, { duration: 800 })
      ),
      -1,
      true
    );
  }, []);

  const pulseAnimStyle = useAnimatedStyle(() => ({
    transform: [{ scale: pulseScale.value }],
  }));

  useFocusEffect(
    useCallback(() => {
      loadData();
    }, [])
  );

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await loadData();
    setRefreshing(false);
  }, []);

  const loadData = async () => {
    const user = auth().currentUser;
    if (!user) return;

    try {
      const firestore = require('@react-native-firebase/firestore').default;
      const userDoc = await firestore().collection('users').doc(user.uid).get();
      const data = userDoc.data();
      if (data) {
        setTotalCheckIns(data.totalCheckIns || 0);
        setCurrentStreak(data.currentStreak || 0);
        setUserXP(data.points || 0);
        setUserCoins(data.coins || 0);
      }
    } catch (error) {
      logger.error('Error loading journey data:', error);
    }
  };

  // Find current region
  const currentRegion = REGIONS.find(r => totalCheckIns >= r.startDay && totalCheckIns <= r.endDay) || REGIONS[0];

  // Find next milestone
  const nextMilestone = MILESTONES.find(m => m.day > totalCheckIns);
  const daysToNext = nextMilestone ? nextMilestone.day - totalCheckIns : 0;

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      <LinearGradient
        colors={[colors.backgroundGradientStart, colors.backgroundGradientEnd]}
        style={StyleSheet.absoluteFill}
      />

      <View style={[styles.decoCircle1, { backgroundColor: currentRegion.color + '15' }]} />
      <View style={[styles.decoCircle2, { backgroundColor: currentRegion.color + '10' }]} />

      <StatsHeader xp={userXP} coins={userCoins} streak={currentStreak} />

      <ScrollView
        ref={scrollRef}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.primary} />}
      >
        {/* Current Position */}
        <Animated.View entering={FadeInDown.delay(100).springify()}>
        <GlassCard intensity="medium" style={styles.positionCard}>
          <ExpoImage source={REGION_IMAGES[currentRegion.name]} style={styles.positionImage} contentFit="contain" />
          <Text style={[styles.positionRegion, { color: currentRegion.color }]}>
            {currentRegion.emoji} {currentRegion.name}
          </Text>
          <Text style={[styles.positionDays, { color: colors.text }]}>
            {totalCheckIns} check-ins realizados
          </Text>
          {nextMilestone && (
            <View style={styles.nextMilestoneRow}>
              <SparkleIcon size={16} />
              <Text style={[styles.nextMilestoneText, { color: colors.textSecondary }]}>
                Proximo marco em <Text style={{ fontWeight: '800', color: colors.primary }}>{daysToNext}</Text> dias
              </Text>
            </View>
          )}
        </GlassCard>
        </Animated.View>

        {/* Journey Path */}
        <View style={styles.pathContainer}>
          {MILESTONES.map((milestone, index) => {
            const isReached = totalCheckIns >= milestone.day;
            const isCurrent = !isReached && (index === 0 || totalCheckIns >= MILESTONES[index - 1].day);
            const progress = isCurrent && index > 0
              ? (totalCheckIns - MILESTONES[index - 1].day) / (milestone.day - MILESTONES[index - 1].day)
              : isReached ? 1 : 0;

            return (
              <Animated.View key={milestone.day} entering={FadeInDown.delay(200 + index * 60).springify()}>
              <View style={styles.milestoneItem}>
                {/* Connecting line */}
                {index > 0 && (
                  <View style={styles.connectionLine}>
                    <View
                      style={[
                        styles.lineBase,
                        { backgroundColor: isDark ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.06)' },
                      ]}
                    />
                    <View
                      style={[
                        styles.lineFilled,
                        {
                          backgroundColor: milestone.color,
                          height: `${Math.min(progress * 100, 100)}%`,
                        },
                      ]}
                    />
                  </View>
                )}

                {/* Milestone node */}
                <View style={styles.milestoneRow}>
                  {isCurrent ? (
                    <Animated.View style={[
                      styles.milestoneNode,
                      { backgroundColor: milestone.color + '30', borderColor: milestone.color },
                      pulseAnimStyle,
                    ]}>
                      <Text style={styles.milestoneEmoji}>{milestone.emoji}</Text>
                    </Animated.View>
                  ) : (
                    <View style={[
                      styles.milestoneNode,
                      {
                        backgroundColor: isReached ? milestone.color + '25' : isDark ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.04)',
                        borderColor: isReached ? milestone.color : isDark ? 'rgba(255,255,255,0.12)' : 'rgba(0,0,0,0.08)',
                        opacity: isReached ? 1 : 0.5,
                      },
                    ]}>
                      <Text style={[styles.milestoneEmoji, { opacity: isReached ? 1 : 0.4 }]}>
                        {isReached ? milestone.emoji : '🔒'}
                      </Text>
                    </View>
                  )}

                  <View style={styles.milestoneInfo}>
                    <View style={styles.milestoneHeader}>
                      <Text style={[styles.milestoneName, {
                        color: isReached ? colors.text : colors.textSecondary,
                        opacity: isReached || isCurrent ? 1 : 0.6,
                      }]}>
                        {milestone.title}
                      </Text>
                      <Text style={[styles.milestoneDay, { color: milestone.color }]}>
                        Dia {milestone.day}
                      </Text>
                    </View>
                    <Text style={[styles.milestoneRegion, { color: colors.textSecondary }]}>
                      {milestone.region}
                    </Text>
                    {isReached && (
                      <Text style={[styles.milestoneReward, { color: colors.coins }]}>
                        {milestone.reward}
                      </Text>
                    )}
                    {isCurrent && (
                      <View style={styles.progressBarContainer}>
                        <View style={[styles.progressBarBg, { backgroundColor: isDark ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.06)' }]}>
                          <View style={[styles.progressBarFill, { width: `${progress * 100}%`, backgroundColor: milestone.color }]} />
                        </View>
                        <Text style={[styles.progressText, { color: colors.textSecondary }]}>
                          {totalCheckIns}/{milestone.day}
                        </Text>
                      </View>
                    )}
                  </View>
                </View>
              </View>
              </Animated.View>
            );
          })}
        </View>

        {/* Back button */}
        <TouchableOpacity onPress={() => safeGoBack(router)} style={styles.backButton}>
          <Text style={[styles.backButtonText, { color: colors.primary }]}>Voltar</Text>
        </TouchableOpacity>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 16,
    paddingBottom: 40,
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

  // Position Card
  positionCard: {
    alignItems: 'center',
    paddingVertical: 24,
    marginBottom: 24,
  },
  positionImage: {
    width: 80,
    height: 80,
    marginBottom: 8,
  },
  positionRegion: {
    fontSize: 22,
    fontWeight: '800',
    marginBottom: 4,
  },
  positionDays: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 12,
  },
  nextMilestoneRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  nextMilestoneText: {
    fontSize: 14,
    fontWeight: '500',
  },

  // Path
  pathContainer: {
    paddingLeft: 8,
  },
  milestoneItem: {
    position: 'relative',
  },
  connectionLine: {
    position: 'absolute',
    left: 28,
    top: -32,
    width: 3,
    height: 32,
    overflow: 'hidden',
  },
  lineBase: {
    position: 'absolute',
    width: '100%',
    height: '100%',
    borderRadius: 2,
  },
  lineFilled: {
    position: 'absolute',
    width: '100%',
    borderRadius: 2,
    top: 0,
  },
  milestoneRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 14,
    marginBottom: 20,
  },
  milestoneNode: {
    width: 56,
    height: 56,
    borderRadius: 28,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  milestoneEmoji: {
    fontSize: 26,
  },
  milestoneInfo: {
    flex: 1,
    paddingTop: 4,
    gap: 4,
  },
  milestoneHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  milestoneName: {
    fontSize: 17,
    fontWeight: '800',
  },
  milestoneDay: {
    fontSize: 13,
    fontWeight: '700',
  },
  milestoneRegion: {
    fontSize: 13,
    fontWeight: '500',
  },
  milestoneReward: {
    fontSize: 13,
    fontWeight: '700',
  },
  progressBarContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 4,
  },
  progressBarBg: {
    flex: 1,
    height: 8,
    borderRadius: 4,
    overflow: 'hidden',
  },
  progressBarFill: {
    height: '100%',
    borderRadius: 4,
  },
  progressText: {
    fontSize: 12,
    fontWeight: '700',
  },

  // Back
  backButton: {
    alignSelf: 'center',
    paddingVertical: 12,
    paddingHorizontal: 24,
    marginTop: 16,
  },
  backButtonText: {
    fontSize: 16,
    fontWeight: '700',
  },
});
