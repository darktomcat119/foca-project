/**
 * League Leaderboard Screen
 * Weekly competitive leagues with rankings, promotion/demotion
 */

import { LinearGradient } from 'expo-linear-gradient';
import { useFocusEffect, useRouter } from 'expo-router';
import React, { useCallback, useMemo, useState } from 'react';
import {
  Alert,
  FlatList,
  RefreshControl,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import Animated, { FadeInDown, useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { GlassCard } from '../components/ui/GlassCard';
import StatsHeader from '../components/StatsHeader';
import { auth } from '../firebaseConfig';
import { useTheme } from '../hooks/useTheme';
import { LeagueParticipant, LeagueType } from '../types/gamification';
import {
  getLeaderboard,
  getLastWeekResults,
  toggleLeagueOptOut,
  pauseLeague,
  resumeLeague,
  checkLeaguePauseStatus,
  LEAGUE_CONFIG,
  getDaysRemainingInWeek,
} from '../services/leagueService';
import { FlameIcon, TrophyIcon, StarIcon, SparkleIcon } from '../components/icons';
import logger from '../utils/logger';
import { safeGoBack } from '../utils/navigation';

export default function LeagueScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { colors, gradients, isDark } = useTheme();

  const [participants, setParticipants] = useState<LeagueParticipant[]>([]);
  const [userRank, setUserRank] = useState(0);
  const [leagueType, setLeagueType] = useState<LeagueType>('bronze');
  const [daysLeft, setDaysLeft] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [isOptedOut, setIsOptedOut] = useState(false);
  const [lastWeekResults, setLastWeekResults] = useState<{
    rank: number;
    promoted: boolean;
    demoted: boolean;
    leagueType: LeagueType;
    coinsEarned: number;
  } | null>(null);

  const [pausedUntil, setPausedUntil] = useState<Date | null>(null);

  const [userXP, setUserXP] = useState(0);
  const [userCoins, setUserCoins] = useState(0);
  const [currentStreak, setCurrentStreak] = useState(0);
  const [refreshing, setRefreshing] = useState(false);

  useFocusEffect(
    useCallback(() => {
      loadLeagueData();
    }, [])
  );

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await loadLeagueData();
    setRefreshing(false);
  }, []);

  const loadLeagueData = async () => {
    const user = auth().currentUser;
    if (!user) return;

    try {
      setIsLoading(true);

      // Load user stats for header
      const firestore = require('@react-native-firebase/firestore').default;
      const userDoc = await firestore().collection('users').doc(user.uid).get();
      const data = userDoc.data();
      if (data) {
        setUserXP(data.points || 0);
        setUserCoins(data.coins || 0);
        setCurrentStreak(data.currentStreak || 0);
      }

      // Load leaderboard
      const leaderboard = await getLeaderboard(user.uid);
      setParticipants(leaderboard.participants);
      setUserRank(leaderboard.userRank);
      setLeagueType(leaderboard.leagueType);
      setDaysLeft(leaderboard.daysLeft);

      // Check if opted out or paused
      if (data?.leagueOptedOut) {
        setIsOptedOut(true);
      }

      // Check pause status
      const pauseDate = await checkLeaguePauseStatus(user.uid);
      setPausedUntil(pauseDate);
      if (pauseDate) {
        setIsOptedOut(true); // Show opted-out UI when paused
      }

      // Load last week results
      const results = await getLastWeekResults(user.uid);
      setLastWeekResults(results);
    } catch (error) {
      logger.error('Error loading league data:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleResumeLeague = () => {
    const user = auth().currentUser;
    if (!user) return;

    Alert.alert(
      'Voltar para a Liga',
      'Deseja retomar sua participacao nas ligas semanais?',
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Voltar!',
          onPress: async () => {
            if (pausedUntil) {
              await resumeLeague(user.uid);
              setPausedUntil(null);
            } else {
              await toggleLeagueOptOut(user.uid, false);
            }
            setIsOptedOut(false);
            loadLeagueData();
          },
        },
      ]
    );
  };

  const handlePauseLeague = () => {
    const user = auth().currentUser;
    if (!user) return;

    Alert.alert(
      'Pausar Liga',
      'Precisa de uma pausa? Sem problema! Escolha por quanto tempo:',
      [
        {
          text: '1 semana',
          onPress: async () => {
            const until = await pauseLeague(user.uid, 1);
            setPausedUntil(until);
            setIsOptedOut(true);
          },
        },
        {
          text: '2 semanas',
          onPress: async () => {
            const until = await pauseLeague(user.uid, 2);
            setPausedUntil(until);
            setIsOptedOut(true);
          },
        },
        {
          text: 'Sair permanentemente',
          style: 'destructive',
          onPress: async () => {
            await toggleLeagueOptOut(user.uid, true);
            setPausedUntil(null);
            setIsOptedOut(true);
          },
        },
        { text: 'Cancelar', style: 'cancel' },
      ]
    );
  };

  const config = LEAGUE_CONFIG[leagueType];
  const userId = auth().currentUser?.uid;

  const renderParticipant = useCallback(({ item, index }: { item: LeagueParticipant; index: number }) => (
    <ParticipantRow
      item={item}
      index={index}
      userId={userId}
      totalParticipants={participants.length}
      leagueType={leagueType}
      colors={colors}
      isDark={isDark}
    />
  ), [userId, participants.length, leagueType, colors, isDark]);

  if (isOptedOut) {
    const getPauseDaysLeft = () => {
      if (!pausedUntil) return 0;
      const now = new Date();
      return Math.max(0, Math.ceil((pausedUntil.getTime() - now.getTime()) / (1000 * 60 * 60 * 24)));
    };
    const pauseDays = getPauseDaysLeft();

    return (
      <View style={[styles.container, { paddingTop: insets.top }]}>
        <LinearGradient
          colors={[colors.backgroundGradientStart, colors.backgroundGradientEnd]}
          style={StyleSheet.absoluteFill}
        />
        <StatsHeader xp={userXP} coins={userCoins} streak={currentStreak} />
        <View style={styles.optedOutContainer}>
          <Text style={styles.optedOutEmoji}>{pausedUntil ? '😴' : '🏆'}</Text>
          <Text style={[styles.optedOutTitle, { color: colors.text }]}>
            {pausedUntil ? 'Liga Pausada' : 'Ligas Semanais'}
          </Text>
          <Text style={[styles.optedOutDesc, { color: colors.textSecondary }]}>
            {pausedUntil
              ? `Sua liga esta pausada. Voce volta automaticamente em ${pauseDays} dia${pauseDays !== 1 ? 's' : ''}! Descanse sem culpa.`
              : 'Compete com outros jogadores semanalmente! Suba de liga e ganhe recompensas exclusivas.'
            }
          </Text>
          {pausedUntil && (
            <View style={[styles.pauseInfoCard, { backgroundColor: colors.primary + '10', borderColor: colors.primary + '25' }]}>
              <Text style={[styles.pauseInfoText, { color: colors.primary }]}>
                Retorno automatico: {pausedUntil.toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' })}
              </Text>
            </View>
          )}
          <TouchableOpacity onPress={handleResumeLeague} activeOpacity={0.8}>
            <LinearGradient
              colors={gradients.primary.colors as [string, string]}
              style={styles.joinButton}
            >
              <Text style={styles.joinButtonText}>
                {pausedUntil ? 'Voltar Agora' : 'Participar das Ligas'}
              </Text>
            </LinearGradient>
          </TouchableOpacity>
          <TouchableOpacity onPress={() => safeGoBack(router)} style={styles.backButton}>
            <Text style={[styles.backButtonText, { color: colors.primary }]}>Voltar</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      <LinearGradient
        colors={[colors.backgroundGradientStart, colors.backgroundGradientEnd]}
        style={StyleSheet.absoluteFill}
      />

      {/* Decorative circles */}
      <View style={[styles.decoCircle1, { backgroundColor: config.colors[0] + '15' }]} />
      <View style={[styles.decoCircle2, { backgroundColor: config.colors[1] + '10' }]} />

      <StatsHeader xp={userXP} coins={userCoins} streak={currentStreak} />

      <FlatList
        data={participants}
        keyExtractor={(item) => item.userId}
        renderItem={renderParticipant}
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.primary} colors={[colors.primary]} />}
        ListHeaderComponent={
          <View>
            {/* League Header */}
            <GlassCard intensity="medium" style={styles.leagueHeader}>
              <LinearGradient
                colors={config.colors}
                style={styles.leagueBadge}
              >
                <Text style={styles.leagueEmoji}>{config.emoji}</Text>
                <Text style={styles.leagueName}>Liga {config.label}</Text>
              </LinearGradient>

              <View style={styles.leagueStats}>
                <View style={styles.leagueStat}>
                  <Text style={[styles.leagueStatValue, { color: colors.primary }]}>#{userRank}</Text>
                  <Text style={[styles.leagueStatLabel, { color: colors.textSecondary }]}>Posicao</Text>
                </View>
                <View style={[styles.statDivider, { backgroundColor: colors.glass.border }]} />
                <View style={styles.leagueStat}>
                  <Text style={[styles.leagueStatValue, { color: colors.text }]}>{participants.length}</Text>
                  <Text style={[styles.leagueStatLabel, { color: colors.textSecondary }]}>Jogadores</Text>
                </View>
                <View style={[styles.statDivider, { backgroundColor: colors.glass.border }]} />
                <View style={styles.leagueStat}>
                  <Text style={[styles.leagueStatValue, { color: colors.streak }]}>{daysLeft}d</Text>
                  <Text style={[styles.leagueStatLabel, { color: colors.textSecondary }]}>Restantes</Text>
                </View>
              </View>
            </GlassCard>

            {/* Last Week Results */}
            {lastWeekResults && (
              <GlassCard intensity="light" style={styles.lastWeekCard}>
                <Text style={[styles.lastWeekTitle, { color: colors.textSecondary }]}>Semana passada</Text>
                <View style={styles.lastWeekRow}>
                  <Text style={styles.lastWeekEmoji}>
                    {lastWeekResults.promoted ? '🎉' : lastWeekResults.demoted ? '😢' : '✨'}
                  </Text>
                  <Text style={[styles.lastWeekText, { color: colors.text }]}>
                    {lastWeekResults.promoted
                      ? `Promovido! Agora na liga ${LEAGUE_CONFIG[lastWeekResults.leagueType].label}`
                      : lastWeekResults.demoted
                        ? `Rebaixado para ${LEAGUE_CONFIG[lastWeekResults.leagueType].label}`
                        : `${lastWeekResults.rank}o lugar`
                    }
                  </Text>
                  <Text style={[styles.lastWeekCoins, { color: colors.coins }]}>
                    +{lastWeekResults.coinsEarned} 🪙
                  </Text>
                </View>
              </GlassCard>
            )}

            {/* Promotion/Demotion Legend */}
            <View style={styles.legendRow}>
              <View style={styles.legendItem}>
                <View style={[styles.legendDot, { backgroundColor: colors.success }]} />
                <Text style={[styles.legendText, { color: colors.textSecondary }]}>Top 15 - Promocao</Text>
              </View>
              {leagueType !== 'bronze' && (
                <View style={styles.legendItem}>
                  <View style={[styles.legendDot, { backgroundColor: colors.error }]} />
                  <Text style={[styles.legendText, { color: colors.textSecondary }]}>Ultimos 5 - Rebaixamento</Text>
                </View>
              )}
            </View>

            {/* Rankings Title */}
            <Text style={[styles.rankingsTitle, { color: colors.text }]}>Rankings</Text>
          </View>
        }
        ListFooterComponent={
          <View style={styles.footer}>
            <TouchableOpacity
              onPress={handlePauseLeague}
              style={[styles.optOutButton, { borderColor: colors.glass.border }]}
            >
              <Text style={[styles.optOutText, { color: colors.textSecondary }]}>Pausar participacao</Text>
            </TouchableOpacity>

            <TouchableOpacity
              onPress={() => safeGoBack(router)}
              style={styles.backButton}
            >
              <Text style={[styles.backButtonText, { color: colors.primary }]}>Voltar</Text>
            </TouchableOpacity>
          </View>
        }
        ListEmptyComponent={
          isLoading ? (
            <View style={styles.emptyContainer}>
              <Text style={[styles.emptyText, { color: colors.textSecondary }]}>Carregando liga...</Text>
            </View>
          ) : (
            <View style={styles.emptyContainer}>
              <Text style={styles.emptyEmoji}>🏆</Text>
              <Text style={[styles.emptyText, { color: colors.textSecondary }]}>
                Aguardando mais jogadores...
              </Text>
            </View>
          )
        }
      />
    </View>
  );
}

const ParticipantRow = React.memo(function ParticipantRow({
  item,
  index,
  userId,
  totalParticipants,
  leagueType,
  colors,
  isDark,
}: {
  item: LeagueParticipant;
  index: number;
  userId: string | undefined;
  totalParticipants: number;
  leagueType: LeagueType;
  colors: any;
  isDark: boolean;
}) {
  const isCurrentUser = item.userId === userId;
  const rank = index + 1;
  const isPromotionZone = rank <= 15;
  const isDemotionZone = rank > totalParticipants - 5 && totalParticipants > 10;

  return (
    <Animated.View entering={FadeInDown.delay(index * 50).springify()}>
    <View
      style={[
        styles.participantRow,
        {
          backgroundColor: isCurrentUser
            ? colors.primary + '15'
            : isDark ? 'rgba(255,255,255,0.03)' : 'rgba(0,0,0,0.02)',
          borderColor: isCurrentUser
            ? colors.primary + '40'
            : 'transparent',
          borderWidth: isCurrentUser ? 1.5 : 0,
        },
      ]}
    >
      <View style={[styles.rankBadge, {
        backgroundColor: rank <= 3
          ? rank === 1 ? '#FFB300' : rank === 2 ? '#B0BEC5' : '#CD7F32'
          : isDark ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.06)',
      }]}>
        <Text style={[styles.rankText, {
          color: rank <= 3 ? '#fff' : colors.textSecondary,
          fontWeight: rank <= 3 ? '800' : '700',
        }]}>
          {rank}
        </Text>
      </View>

      <View style={styles.participantInfo}>
        <View style={[styles.avatarCircle, { backgroundColor: colors.primary + '20' }]}>
          <Text style={styles.avatarEmoji}>
            {item.avatar || (rank <= 3 ? '🏆' : '👤')}
          </Text>
        </View>
        <View style={styles.nameColumn}>
          <Text style={[styles.participantName, { color: colors.text }]} numberOfLines={1}>
            {isCurrentUser ? 'Voce' : item.displayName}
          </Text>
          {isPromotionZone && (
            <Text style={[styles.zoneLabel, { color: colors.success }]}>Zona de promocao</Text>
          )}
          {isDemotionZone && leagueType !== 'bronze' && (
            <Text style={[styles.zoneLabel, { color: colors.error }]}>Zona de rebaixamento</Text>
          )}
        </View>
      </View>

      <Text style={[styles.xpValue, { color: colors.primary }]}>
        {item.weeklyXP} XP
      </Text>
    </View>
    </Animated.View>
  );
});

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  listContent: {
    paddingHorizontal: 16,
    paddingBottom: 32,
  },

  // Decorative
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

  // League Header
  leagueHeader: {
    alignItems: 'center',
    marginBottom: 16,
    paddingVertical: 24,
  },
  leagueBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 20,
    marginBottom: 20,
  },
  leagueEmoji: {
    fontSize: 28,
  },
  leagueName: {
    color: '#fff',
    fontSize: 22,
    fontWeight: '800',
  },
  leagueStats: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
  },
  leagueStat: {
    alignItems: 'center',
    gap: 2,
  },
  leagueStatValue: {
    fontSize: 22,
    fontWeight: '800',
  },
  leagueStatLabel: {
    fontSize: 12,
    fontWeight: '600',
  },
  statDivider: {
    width: 1,
    height: 32,
  },

  // Last Week
  lastWeekCard: {
    marginBottom: 16,
    paddingVertical: 14,
  },
  lastWeekTitle: {
    fontSize: 12,
    fontWeight: '600',
    textTransform: 'uppercase',
    letterSpacing: 1,
    marginBottom: 8,
  },
  lastWeekRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  lastWeekEmoji: {
    fontSize: 24,
  },
  lastWeekText: {
    fontSize: 15,
    fontWeight: '600',
    flex: 1,
  },
  lastWeekCoins: {
    fontSize: 14,
    fontWeight: '700',
  },

  // Legend
  legendRow: {
    flexDirection: 'row',
    gap: 16,
    marginBottom: 16,
    paddingHorizontal: 4,
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  legendDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  legendText: {
    fontSize: 12,
    fontWeight: '500',
  },

  // Rankings
  rankingsTitle: {
    fontSize: 18,
    fontWeight: '800',
    marginBottom: 12,
    paddingHorizontal: 4,
  },

  // Participant Row
  participantRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 14,
    borderRadius: 16,
    marginBottom: 8,
    gap: 12,
  },
  rankBadge: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rankText: {
    fontSize: 16,
  },
  participantInfo: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  avatarCircle: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarEmoji: {
    fontSize: 20,
  },
  nameColumn: {
    flex: 1,
    gap: 2,
  },
  participantName: {
    fontSize: 15,
    fontWeight: '700',
  },
  zoneLabel: {
    fontSize: 11,
    fontWeight: '600',
  },
  xpValue: {
    fontSize: 16,
    fontWeight: '800',
  },

  // Footer
  footer: {
    alignItems: 'center',
    gap: 12,
    marginTop: 24,
    paddingBottom: 32,
  },
  optOutButton: {
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 12,
    borderWidth: 1,
  },
  optOutText: {
    fontSize: 14,
    fontWeight: '600',
  },
  backButton: {
    paddingVertical: 8,
  },
  backButtonText: {
    fontSize: 16,
    fontWeight: '700',
  },

  // Empty
  emptyContainer: {
    alignItems: 'center',
    paddingVertical: 40,
    gap: 12,
  },
  emptyEmoji: {
    fontSize: 48,
  },
  emptyText: {
    fontSize: 16,
    fontWeight: '600',
    textAlign: 'center',
  },

  // Opted Out
  optedOutContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 32,
    gap: 16,
  },
  optedOutEmoji: {
    fontSize: 64,
  },
  optedOutTitle: {
    fontSize: 28,
    fontWeight: '800',
  },
  optedOutDesc: {
    fontSize: 16,
    fontWeight: '500',
    textAlign: 'center',
    lineHeight: 24,
  },
  pauseInfoCard: {
    paddingHorizontal: 20,
    paddingVertical: 14,
    borderRadius: 16,
    borderWidth: 1,
    marginBottom: 8,
  },
  pauseInfoText: {
    fontSize: 14,
    fontWeight: '700',
    textAlign: 'center',
  },
  joinButton: {
    paddingHorizontal: 32,
    paddingVertical: 18,
    borderRadius: 20,
    marginTop: 8,
  },
  joinButtonText: {
    color: '#fff',
    fontSize: 18,
    fontWeight: '800',
  },
});
