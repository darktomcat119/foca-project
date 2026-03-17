/**
 * Achievements Gallery Screen - Modern Glass Design
 * Shows all achievements with beautiful glass cards
 */

import firestore from '@react-native-firebase/firestore';
import { BlurView } from 'expo-blur';
import { LinearGradient } from 'expo-linear-gradient';
import { useFocusEffect, useRouter } from 'expo-router';
import React, { useCallback, useState } from 'react';
import {
  FlatList,
  Platform,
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
  withSpring,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ACHIEVEMENTS, TOTAL_ACHIEVEMENTS } from '../data/achievements';
import { auth } from '../firebaseConfig';
import { useTheme } from '../hooks/useTheme';
import { LockedIcon, StarIcon, CoinIcon } from '../components/icons';
import { ShareIcon } from '../components/icons/ShareIcon';
import { ThemeToggleIcon } from '../components/ui/ThemeToggle';
import { shareAchievement } from '../services/sharingService';
import { Achievement, AchievementCategory } from '../types/gamification';
import logger from '../utils/logger';
import { safeGoBack } from '../utils/navigation';
import { RARITY_COLORS } from '../theme/rarity';

export default function AchievementsScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { colors, gradients, isDark } = useTheme();

  const [unlockedAchievementIds, setUnlockedAchievementIds] = useState<string[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<AchievementCategory | 'all'>('all');
  const [isLoading, setIsLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const [userStats, setUserStats] = useState({
    streak: 0,
    totalCheckIns: 0,
    perfectDays: 0,
    level: 0,
    coinsLifetime: 0,
  });

  useFocusEffect(
    useCallback(() => {
      loadAchievements();
    }, [])
  );

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await loadAchievements();
    setRefreshing(false);
  }, []);

  const loadAchievements = async () => {
    try {
      setIsLoading(true);
      const user = auth().currentUser;
      if (!user) return;

      const userDoc = await firestore()
        .collection('users')
        .doc(user.uid)
        .get();

      const data = userDoc.data();
      setUnlockedAchievementIds(data?.unlockedAchievements || []);

      setUserStats({
        streak: data?.currentStreak || 0,
        totalCheckIns: data?.totalCheckIns || 0,
        perfectDays: data?.perfectDays || 0,
        level: data?.level || 0,
        coinsLifetime: data?.coinsLifetime || 0,
      });
    } catch (error) {
      logger.error('Error loading achievements:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const isUnlocked = (achievementId: string): boolean => {
    return unlockedAchievementIds.includes(achievementId);
  };

  const getProgress = (achievement: Achievement): { current: number; required: number; percentage: number } => {
    let current = 0;

    switch (achievement.requirementType) {
      case 'streak_days':
        current = userStats.streak;
        break;
      case 'total_checkins':
        current = userStats.totalCheckIns;
        break;
      case 'perfect_checkins':
        current = userStats.perfectDays;
        break;
      case 'special_condition':
        if (achievement.id === 'xp-master' || achievement.id === 'legendary-status') {
          current = userStats.level;
        } else if (achievement.id === 'coin-collector') {
          current = userStats.coinsLifetime;
        }
        break;
    }

    const percentage = Math.min((current / achievement.requirement) * 100, 100);
    return { current, required: achievement.requirement, percentage };
  };

  const getRarityGradient = (rarity: string): [string, string] => {
    return RARITY_COLORS[rarity] || RARITY_COLORS.common;
  };

  const renderAchievementCard = ({ item, index }: { item: [string, Achievement]; index: number }) => {
    const [id, achievement] = item;
    const unlocked = isUnlocked(id);
    const progress = getProgress(achievement);
    const rarityGradient = getRarityGradient(achievement.rarity);

    return (
      <Animated.View
        entering={FadeInDown.delay(index * 50).springify()}
        style={styles.cardWrapper}
      >
        <View style={[styles.card, { opacity: unlocked ? 1 : 0.7 }]}>
          {/* Glass Background */}
          {Platform.OS === 'ios' && (
            <BlurView
              intensity={isDark ? 60 : 40}
              tint={isDark ? 'dark' : 'light'}
              style={StyleSheet.absoluteFill}
            />
          )}
          <View
            style={[
              StyleSheet.absoluteFill,
              styles.cardGlassOverlay,
              {
                backgroundColor: unlocked
                  ? colors.glass.backgroundStrong
                  : colors.glass.background,
                borderColor: unlocked ? colors.glass.border : colors.glass.borderLight,
              },
            ]}
          />

          {/* Content */}
          <View style={styles.cardContent}>
            {/* Icon */}
            <View style={styles.iconSection}>
              <LinearGradient
                colors={unlocked ? rarityGradient : [colors.border, colors.borderLight]}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={styles.iconContainer}
              >
                {unlocked ? (
                  <Text style={styles.icon}>{achievement.icon}</Text>
                ) : (
                  <LockedIcon size={32} color={colors.textMuted} />
                )}
              </LinearGradient>
            </View>

            {/* Share button for unlocked */}
            {unlocked && (
              <TouchableOpacity
                onPress={() => shareAchievement({
                  name: achievement.name,
                  description: achievement.description,
                  rarity: achievement.rarity,
                  icon: achievement.icon,
                })}
                style={[styles.shareIconButton, { backgroundColor: colors.glass.background }]}
                activeOpacity={0.7}
              >
                <ShareIcon size={16} color={colors.textSecondary} />
              </TouchableOpacity>
            )}

            {/* Info */}
            <View style={styles.infoSection}>
              <Text
                style={[
                  styles.achievementName,
                  { color: unlocked ? colors.text : colors.textMuted },
                ]}
              >
                {achievement.name}
              </Text>

              <Text
                style={[
                  styles.achievementDescription,
                  { color: colors.textSecondary },
                ]}
                numberOfLines={2}
              >
                {unlocked ? achievement.description : '???'}
              </Text>

              {/* Progress Bar */}
              {!unlocked && progress.percentage > 0 && (
                <View style={styles.progressSection}>
                  <View
                    style={[
                      styles.progressBar,
                      { backgroundColor: colors.border },
                    ]}
                  >
                    <LinearGradient
                      colors={gradients.primary.colors as [string, string]}
                      start={{ x: 0, y: 0 }}
                      end={{ x: 1, y: 0 }}
                      style={[styles.progressFill, { width: `${progress.percentage}%` }]}
                    />
                  </View>
                  <Text style={[styles.progressText, { color: colors.textMuted }]}>
                    {progress.current} / {progress.required}
                  </Text>
                </View>
              )}

              {/* Rewards & Rarity */}
              <View style={styles.rewardRow}>
                {achievement.reward.xp > 0 && (
                  <View style={[styles.rewardBadge, { backgroundColor: colors.xpLight }]}>
                    <View style={styles.rewardContent}>
                      <StarIcon size={14} color={colors.xp} />
                      <Text style={[styles.rewardText, { color: colors.xp }]}>
                        {achievement.reward.xp}
                      </Text>
                    </View>
                  </View>
                )}
                {achievement.reward.coins > 0 && (
                  <View style={[styles.rewardBadge, { backgroundColor: colors.coinsLight }]}>
                    <View style={styles.rewardContent}>
                      <CoinIcon size={14} color={colors.coins} />
                      <Text style={[styles.rewardText, { color: colors.coins }]}>
                        {achievement.reward.coins}
                      </Text>
                    </View>
                  </View>
                )}
                <LinearGradient
                  colors={rarityGradient}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 0 }}
                  style={styles.rarityBadge}
                >
                  <Text style={styles.rarityText}>
                    {achievement.rarity.toUpperCase()}
                  </Text>
                </LinearGradient>
              </View>
            </View>
          </View>
        </View>
      </Animated.View>
    );
  };

  const filteredAchievements = Object.entries(ACHIEVEMENTS).filter(([id, achievement]) => {
    if (selectedCategory === 'all') return true;
    return achievement.category === selectedCategory;
  });

  const unlockedCount = unlockedAchievementIds.length;
  const progressPercentage = Math.round((unlockedCount / TOTAL_ACHIEVEMENTS) * 100);

  return (
    <View style={styles.container}>
      {/* Gradient Background */}
      <LinearGradient
        colors={[colors.backgroundGradientStart, colors.backgroundGradientEnd]}
        style={StyleSheet.absoluteFill}
      />

      {/* Decorative circles */}
      <View
        style={[
          styles.decorativeCircle,
          styles.decorativeCircle1,
          { backgroundColor: colors.achievement + '20' },
        ]}
      />
      <View
        style={[
          styles.decorativeCircle,
          styles.decorativeCircle2,
          { backgroundColor: colors.xp + '15' },
        ]}
      />

      {/* Header */}
      <View style={[styles.header, { paddingTop: insets.top + 10 }]}>
        {/* Navigation Row */}
        <View style={styles.headerNavRow}>
          <TouchableOpacity
            onPress={() => safeGoBack(router)}
            style={styles.backButton}
          >
            <Text style={[styles.backButtonText, { color: colors.text }]}>←</Text>
          </TouchableOpacity>
          <ThemeToggleIcon />
        </View>

        <Text style={[styles.title, { color: colors.text }]}>Conquistas</Text>
        <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
          {unlockedCount} / {TOTAL_ACHIEVEMENTS} desbloqueadas
        </Text>

        {/* Overall Progress */}
        <View style={styles.overallProgressContainer}>
          <View
            style={[
              styles.overallProgress,
              { backgroundColor: colors.border },
            ]}
          >
            <LinearGradient
              colors={gradients.achievement.colors as [string, string]}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
              style={[styles.overallProgressFill, { width: `${progressPercentage}%` }]}
            />
          </View>
          <Text style={[styles.progressPercent, { color: colors.achievement }]}>
            {progressPercentage}%
          </Text>
        </View>
      </View>

      {/* Category Filter */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.filterRow}
      >
        <FilterButton
          label="Todas"
          category="all"
          selected={selectedCategory}
          onPress={setSelectedCategory}
          colors={colors}
          gradients={gradients}
        />
        <FilterButton
          label="Sequencia"
          category="streak"
          selected={selectedCategory}
          onPress={setSelectedCategory}
          colors={colors}
          gradients={gradients}
        />
        <FilterButton
          label="Tarefas"
          category="task"
          selected={selectedCategory}
          onPress={setSelectedCategory}
          colors={colors}
          gradients={gradients}
        />
        <FilterButton
          label="Perfeito"
          category="perfect"
          selected={selectedCategory}
          onPress={setSelectedCategory}
          colors={colors}
          gradients={gradients}
        />
        <FilterButton
          label="Especial"
          category="special"
          selected={selectedCategory}
          onPress={setSelectedCategory}
          colors={colors}
          gradients={gradients}
        />
      </ScrollView>

      {/* Achievements List */}
      <FlatList
        data={filteredAchievements}
        renderItem={renderAchievementCard}
        keyExtractor={([id]) => id}
        contentContainerStyle={[
          styles.listContent,
          { paddingBottom: insets.bottom + 20 },
        ]}
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.primary} colors={[colors.primary]} />}
        ListEmptyComponent={
          <View style={styles.emptyState}>
            <Text style={styles.emptyEmoji}>🏆</Text>
            <Text style={[styles.emptyTitle, { color: colors.text }]}>Nenhuma conquista ainda</Text>
            <Text style={[styles.emptySubtitle, { color: colors.textSecondary }]}>
              Continue fazendo check-ins para desbloquear conquistas!
            </Text>
          </View>
        }
      />
    </View>
  );
}

const FilterButton = React.memo(function FilterButton({
  label,
  category,
  selected,
  onPress,
  colors,
  gradients,
}: {
  label: string;
  category: AchievementCategory | 'all';
  selected: AchievementCategory | 'all';
  onPress: (category: AchievementCategory | 'all') => void;
  colors: any;
  gradients: any;
}) {
  const isSelected = selected === category;
  const scale = useSharedValue(1);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  const handlePressIn = () => {
    scale.value = withSpring(0.95, { damping: 15 });
  };

  const handlePressOut = () => {
    scale.value = withSpring(1, { damping: 15 });
  };

  return (
    <Animated.View style={animatedStyle}>
      <TouchableOpacity
        onPress={() => onPress(category)}
        onPressIn={handlePressIn}
        onPressOut={handlePressOut}
        activeOpacity={0.9}
      >
        {isSelected ? (
          <LinearGradient
            colors={gradients.achievement.colors as [string, string]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.filterButton}
          >
            <Text style={styles.filterButtonTextSelected}>{label}</Text>
          </LinearGradient>
        ) : (
          <View
            style={[
              styles.filterButton,
              { backgroundColor: colors.glass.background },
            ]}
          >
            <Text style={[styles.filterButtonText, { color: colors.textSecondary }]}>
              {label}
            </Text>
          </View>
        )}
      </TouchableOpacity>
    </Animated.View>
  );
});

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },

  // Decorative
  decorativeCircle: {
    position: 'absolute',
    borderRadius: 999,
  },
  decorativeCircle1: {
    width: 280,
    height: 280,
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
  header: {
    paddingHorizontal: 20,
    paddingBottom: 16,
  },
  headerNavRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  backButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    justifyContent: 'center',
    alignItems: 'center',
  },
  backButtonText: {
    fontSize: 28,
    fontWeight: '600',
  },
  title: {
    fontSize: 32,
    fontWeight: '800',
    marginBottom: 4,
  },
  subtitle: {
    fontSize: 16,
    fontWeight: '500',
    marginBottom: 12,
  },
  overallProgressContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  overallProgress: {
    flex: 1,
    height: 10,
    borderRadius: 5,
    overflow: 'hidden',
  },
  overallProgressFill: {
    height: '100%',
    borderRadius: 5,
  },
  progressPercent: {
    fontSize: 16,
    fontWeight: '800',
    minWidth: 45,
  },

  // Filter Row
  filterRow: {
    paddingLeft: 20,
    paddingRight: 40,
    paddingVertical: 12,
    gap: 10,
    flexDirection: 'row',
    alignItems: 'center',
  },
  filterButton: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 20,
    minHeight: 40,
    justifyContent: 'center',
    alignItems: 'center',
  },
  filterButtonText: {
    fontSize: 14,
    fontWeight: '600',
  },
  filterButtonTextSelected: {
    fontSize: 14,
    fontWeight: '700',
    color: '#FFFFFF',
  },

  // List
  listContent: {
    padding: 20,
    paddingTop: 8,
  },

  // Empty state
  emptyState: {
    alignItems: 'center',
    paddingVertical: 60,
    paddingHorizontal: 40,
  },
  emptyEmoji: {
    fontSize: 48,
    marginBottom: 16,
  },
  emptyTitle: {
    fontSize: 18,
    fontWeight: '700',
    marginBottom: 8,
  },
  emptySubtitle: {
    fontSize: 14,
    textAlign: 'center',
    lineHeight: 20,
  },

  // Card
  cardWrapper: {
    marginBottom: 14,
  },
  card: {
    borderRadius: 20,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.1,
    shadowRadius: 16,
    elevation: 6,
  },
  cardGlassOverlay: {
    borderWidth: 1,
    borderRadius: 20,
  },
  cardContent: {
    flexDirection: 'row',
    padding: 16,
  },
  shareIconButton: {
    position: 'absolute',
    top: 10,
    right: 10,
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 2,
  },
  iconSection: {
    marginRight: 14,
  },
  iconContainer: {
    width: 64,
    height: 64,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
  },
  icon: {
    fontSize: 32,
  },
  infoSection: {
    flex: 1,
  },
  achievementName: {
    fontSize: 17,
    fontWeight: '700',
    marginBottom: 4,
  },
  achievementDescription: {
    fontSize: 13,
    lineHeight: 18,
    marginBottom: 10,
  },

  // Progress
  progressSection: {
    marginBottom: 10,
  },
  progressBar: {
    height: 6,
    borderRadius: 3,
    overflow: 'hidden',
    marginBottom: 4,
  },
  progressFill: {
    height: '100%',
    borderRadius: 3,
  },
  progressText: {
    fontSize: 11,
    fontWeight: '600',
  },

  // Rewards
  rewardRow: {
    flexDirection: 'row',
    gap: 8,
    flexWrap: 'wrap',
  },
  rewardBadge: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 10,
  },
  rewardContent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  rewardText: {
    fontSize: 12,
    fontWeight: '700',
  },
  rarityBadge: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 10,
  },
  rarityText: {
    fontSize: 10,
    fontWeight: '800',
    color: '#FFFFFF',
    letterSpacing: 0.5,
  },
});
