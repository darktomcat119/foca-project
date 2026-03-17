/**
 * Friends Screen
 * Add friends, view activity feed, manage friend list
 */

import { Image as ExpoImage } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { useFocusEffect, useRouter } from 'expo-router';
import React, { useCallback, useState } from 'react';
import {
  Alert,
  FlatList,
  RefreshControl,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { GlassCard } from '../components/ui/GlassCard';
import StatsHeader from '../components/StatsHeader';
import { auth } from '../firebaseConfig';
import { useTheme } from '../hooks/useTheme';
import {
  FriendProfile,
  FriendRequest,
  ActivityFeedItem,
  getOrCreateFriendCode,
  sendFriendRequest,
  getPendingRequests,
  respondToRequest,
  getFriendsList,
  getFriendsActivity,
  removeFriend,
} from '../services/friendsService';
import { FlameIcon, UserIcon, SparkleIcon, CloseIcon, CheckIcon } from '../components/icons';
import { LEAGUE_CONFIG } from '../services/leagueService';
import { LeagueType } from '../types/gamification';
import logger from '../utils/logger';
import { safeGoBack } from '../utils/navigation';

export default function FriendsScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { colors, gradients, isDark } = useTheme();

  const [activeTab, setActiveTab] = useState<'friends' | 'feed' | 'requests'>('friends');
  const [friendCode, setFriendCode] = useState('');
  const [myCode, setMyCode] = useState('');
  const [addCodeInput, setAddCodeInput] = useState('');
  const [friends, setFriends] = useState<FriendProfile[]>([]);
  const [requests, setRequests] = useState<FriendRequest[]>([]);
  const [activity, setActivity] = useState<ActivityFeedItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const [userXP, setUserXP] = useState(0);
  const [userCoins, setUserCoins] = useState(0);
  const [currentStreak, setCurrentStreak] = useState(0);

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
      setIsLoading(true);

      const firestore = require('@react-native-firebase/firestore').default;
      const userDoc = await firestore().collection('users').doc(user.uid).get();
      const data = userDoc.data();
      if (data) {
        setUserXP(data.points || 0);
        setUserCoins(data.coins || 0);
        setCurrentStreak(data.currentStreak || 0);
      }

      const [code, friendsList, pendingReqs, feed] = await Promise.all([
        getOrCreateFriendCode(user.uid),
        getFriendsList(user.uid),
        getPendingRequests(user.uid),
        getFriendsActivity(user.uid),
      ]);

      setMyCode(code);
      setFriends(friendsList);
      setRequests(pendingReqs);
      setActivity(feed);
    } catch (error) {
      logger.error('Error loading friends data:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleAddFriend = async () => {
    const user = auth().currentUser;
    if (!user || !addCodeInput.trim()) return;

    const result = await sendFriendRequest(user.uid, addCodeInput.trim());
    Alert.alert(result.success ? 'Sucesso!' : 'Ops!', result.message);

    if (result.success) {
      setAddCodeInput('');
    }
  };

  const handleAcceptRequest = async (requestId: string) => {
    await respondToRequest(requestId, true);
    loadData();
  };

  const handleRejectRequest = async (requestId: string) => {
    await respondToRequest(requestId, false);
    setRequests(prev => prev.filter(r => r.id !== requestId));
  };

  const handleRemoveFriend = (friend: FriendProfile) => {
    const user = auth().currentUser;
    if (!user) return;

    Alert.alert(
      'Remover amigo',
      `Deseja remover ${friend.displayName} da sua lista de amigos?`,
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Remover',
          style: 'destructive',
          onPress: async () => {
            await removeFriend(user.uid, friend.userId);
            setFriends(prev => prev.filter(f => f.userId !== friend.userId));
          },
        },
      ]
    );
  };

  const renderFriend = useCallback(({ item, index }: { item: FriendProfile; index: number }) => (
    <Animated.View entering={FadeInDown.delay(index * 50).springify()}>
      <FriendRow item={item} colors={colors} isDark={isDark} onLongPress={handleRemoveFriend} />
    </Animated.View>
  ), [colors, isDark]);

  const renderRequest = useCallback(({ item, index }: { item: FriendRequest; index: number }) => (
    <Animated.View entering={FadeInDown.delay(index * 50).springify()}>
      <RequestRow item={item} colors={colors} isDark={isDark} onAccept={handleAcceptRequest} onReject={handleRejectRequest} />
    </Animated.View>
  ), [colors, isDark]);

  const renderActivity = useCallback(({ item, index }: { item: ActivityFeedItem; index: number }) => (
    <Animated.View entering={FadeInDown.delay(index * 50).springify()}>
      <ActivityRow item={item} colors={colors} isDark={isDark} />
    </Animated.View>
  ), [colors, isDark]);

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      <LinearGradient
        colors={[colors.backgroundGradientStart, colors.backgroundGradientEnd]}
        style={StyleSheet.absoluteFill}
      />

      <View style={[styles.decoCircle1, { backgroundColor: colors.primary + '12' }]} />

      <StatsHeader xp={userXP} coins={userCoins} streak={currentStreak} />

      {/* My Code Card */}
      <GlassCard intensity="medium" style={styles.codeCard}>
        <ExpoImage source={require('@/assets/images/redes.png')} style={{ width: 56, height: 56, marginBottom: 8 }} contentFit="contain" />
        <Text style={[styles.codeLabel, { color: colors.textSecondary }]}>Seu codigo de amigo</Text>
        <Text style={[styles.codeValue, { color: colors.primary }]}>{myCode || '...'}</Text>
        <Text style={[styles.codeHint, { color: colors.textSecondary }]}>Compartilhe com amigos!</Text>
      </GlassCard>

      {/* Add Friend Input */}
      <View style={styles.addSection}>
        <TextInput
          style={[styles.addInput, {
            backgroundColor: isDark ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.04)',
            color: colors.text,
            borderColor: colors.glass.border,
          }]}
          placeholder="Codigo do amigo..."
          placeholderTextColor={colors.textSecondary}
          value={addCodeInput}
          onChangeText={setAddCodeInput}
          autoCapitalize="characters"
          maxLength={6}
        />
        <TouchableOpacity
          onPress={handleAddFriend}
          activeOpacity={0.8}
          disabled={!addCodeInput.trim()}
        >
          <LinearGradient
            colors={gradients.primary.colors as [string, string]}
            style={[styles.addButton, { opacity: addCodeInput.trim() ? 1 : 0.5 }]}
          >
            <Text style={styles.addButtonText}>Adicionar</Text>
          </LinearGradient>
        </TouchableOpacity>
      </View>

      {/* Tabs */}
      <View style={styles.tabRow}>
        {(['friends', 'feed', 'requests'] as const).map(tab => (
          <TouchableOpacity
            key={tab}
            style={[
              styles.tab,
              activeTab === tab && { borderBottomColor: colors.primary, borderBottomWidth: 2 },
            ]}
            onPress={() => setActiveTab(tab)}
          >
            <Text style={[
              styles.tabText,
              { color: activeTab === tab ? colors.primary : colors.textSecondary },
            ]}>
              {tab === 'friends' ? `Amigos (${friends.length})` :
               tab === 'feed' ? 'Atividade' :
               `Pedidos (${requests.length})`}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {/* Content */}
      {activeTab === 'friends' && (
        <FlatList
          data={friends}
          keyExtractor={item => item.userId}
          renderItem={renderFriend}
          contentContainerStyle={styles.listContent}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.primary} colors={[colors.primary]} />}
          ListEmptyComponent={
            <View style={styles.emptyContainer}>
              <ExpoImage source={require('@/assets/images/comunidade1.png')} style={styles.emptyImage} contentFit="contain" />
              <Text style={[styles.emptyText, { color: colors.textSecondary }]}>
                Nenhum amigo ainda. Compartilhe seu codigo!
              </Text>
            </View>
          }
        />
      )}

      {activeTab === 'feed' && (
        <FlatList
          data={activity}
          keyExtractor={item => item.id}
          renderItem={renderActivity}
          contentContainerStyle={styles.listContent}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.primary} colors={[colors.primary]} />}
          ListEmptyComponent={
            <View style={styles.emptyContainer}>
              <ExpoImage source={require('@/assets/images/comunidade2.png')} style={styles.emptyImage} contentFit="contain" />
              <Text style={[styles.emptyText, { color: colors.textSecondary }]}>
                Nenhuma atividade recente dos amigos.
              </Text>
            </View>
          }
        />
      )}

      {activeTab === 'requests' && (
        <FlatList
          data={requests}
          keyExtractor={item => item.id}
          renderItem={renderRequest}
          contentContainerStyle={styles.listContent}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.primary} colors={[colors.primary]} />}
          ListEmptyComponent={
            <View style={styles.emptyContainer}>
              <ExpoImage source={require('@/assets/images/comunidade3.png')} style={styles.emptyImage} contentFit="contain" />
              <Text style={[styles.emptyText, { color: colors.textSecondary }]}>
                Nenhuma solicitacao pendente.
              </Text>
            </View>
          }
        />
      )}

      {/* Back button */}
      <TouchableOpacity
        onPress={() => safeGoBack(router)}
        style={styles.backButton}
      >
        <Text style={[styles.backButtonText, { color: colors.primary }]}>Voltar</Text>
      </TouchableOpacity>
    </View>
  );
}

const TYPE_EMOJI: Record<string, string> = {
  streak: '🔥',
  level_up: '⭐',
  achievement: '🏆',
  perfect_day: '💯',
  league_promotion: '💎',
};

const FriendRow = React.memo(function FriendRow({
  item,
  colors,
  isDark,
  onLongPress,
}: {
  item: FriendProfile;
  colors: any;
  isDark: boolean;
  onLongPress: (item: FriendProfile) => void;
}) {
  return (
    <TouchableOpacity
      style={[styles.friendRow, { backgroundColor: isDark ? 'rgba(255,255,255,0.04)' : 'rgba(0,0,0,0.02)' }]}
      onLongPress={() => onLongPress(item)}
      activeOpacity={0.7}
    >
      <View style={[styles.friendAvatar, { backgroundColor: colors.primary + '20' }]}>
        <Text style={styles.friendAvatarEmoji}>{item.avatar || '👤'}</Text>
      </View>
      <View style={styles.friendInfo}>
        <Text style={[styles.friendName, { color: colors.text }]}>{item.displayName}</Text>
        <View style={styles.friendMeta}>
          {item.currentStreak > 0 && (
            <View style={styles.friendMetaItem}>
              <FlameIcon size={14} />
              <Text style={[styles.friendMetaText, { color: colors.streak }]}>{item.currentStreak}</Text>
            </View>
          )}
          <Text style={[styles.friendMetaText, { color: colors.textSecondary }]}>Nivel {item.level}</Text>
          {item.leagueType && (
            <Text style={styles.friendLeague}>
              {LEAGUE_CONFIG[item.leagueType as LeagueType]?.emoji || ''}
            </Text>
          )}
        </View>
      </View>
    </TouchableOpacity>
  );
});

const RequestRow = React.memo(function RequestRow({
  item,
  colors,
  isDark,
  onAccept,
  onReject,
}: {
  item: FriendRequest;
  colors: any;
  isDark: boolean;
  onAccept: (id: string) => void;
  onReject: (id: string) => void;
}) {
  return (
    <View style={[styles.requestRow, { backgroundColor: isDark ? 'rgba(255,255,255,0.04)' : 'rgba(0,0,0,0.02)' }]}>
      <View style={[styles.friendAvatar, { backgroundColor: colors.primary + '20' }]}>
        <Text style={styles.friendAvatarEmoji}>{item.fromAvatar || '👤'}</Text>
      </View>
      <View style={styles.friendInfo}>
        <Text style={[styles.friendName, { color: colors.text }]}>{item.fromName}</Text>
        <Text style={[styles.requestLabel, { color: colors.textSecondary }]}>Quer ser seu amigo</Text>
      </View>
      <View style={styles.requestActions}>
        <TouchableOpacity
          style={[styles.requestButton, { backgroundColor: colors.success }]}
          onPress={() => onAccept(item.id)}
        >
          <CheckIcon size={18} color="#fff" />
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.requestButton, { backgroundColor: colors.error + '80' }]}
          onPress={() => onReject(item.id)}
        >
          <CloseIcon size={18} color="#fff" />
        </TouchableOpacity>
      </View>
    </View>
  );
});

const ActivityRow = React.memo(function ActivityRow({
  item,
  colors,
  isDark,
}: {
  item: ActivityFeedItem;
  colors: any;
  isDark: boolean;
}) {
  const getTimeAgo = (date: Date): string => {
    const diffMs = Date.now() - date.getTime();
    const diffMins = Math.floor(diffMs / (1000 * 60));
    if (diffMins < 60) return `${diffMins}min`;
    const diffHours = Math.floor(diffMins / 60);
    if (diffHours < 24) return `${diffHours}h`;
    const diffDays = Math.floor(diffHours / 24);
    return `${diffDays}d`;
  };

  return (
    <View style={[styles.activityRow, { backgroundColor: isDark ? 'rgba(255,255,255,0.04)' : 'rgba(0,0,0,0.02)' }]}>
      <Text style={styles.activityEmoji}>{TYPE_EMOJI[item.type] || '✨'}</Text>
      <View style={styles.activityContent}>
        <Text style={[styles.activityText, { color: colors.text }]}>
          <Text style={{ fontWeight: '800' }}>{item.displayName}</Text> {item.message}
        </Text>
        <Text style={[styles.activityTime, { color: colors.textSecondary }]}>
          {getTimeAgo(item.timestamp)}
        </Text>
      </View>
    </View>
  );
});

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  decoCircle1: {
    position: 'absolute',
    width: 200,
    height: 200,
    borderRadius: 100,
    top: -60,
    right: -60,
  },

  // Code Card
  codeCard: {
    marginHorizontal: 16,
    marginTop: 8,
    alignItems: 'center',
    paddingVertical: 16,
  },
  codeLabel: {
    fontSize: 12,
    fontWeight: '600',
    textTransform: 'uppercase',
    letterSpacing: 1,
  },
  codeValue: {
    fontSize: 32,
    fontWeight: '900',
    letterSpacing: 4,
    marginVertical: 4,
  },
  codeHint: {
    fontSize: 12,
    fontWeight: '500',
  },

  // Add Friend
  addSection: {
    flexDirection: 'row',
    marginHorizontal: 16,
    marginVertical: 12,
    gap: 10,
  },
  addInput: {
    flex: 1,
    height: 48,
    borderRadius: 14,
    paddingHorizontal: 16,
    fontSize: 16,
    fontWeight: '700',
    letterSpacing: 2,
    borderWidth: 1,
  },
  addButton: {
    height: 48,
    paddingHorizontal: 20,
    borderRadius: 14,
    justifyContent: 'center',
  },
  addButtonText: {
    color: '#fff',
    fontSize: 15,
    fontWeight: '700',
  },

  // Tabs
  tabRow: {
    flexDirection: 'row',
    marginHorizontal: 16,
    marginBottom: 8,
    gap: 4,
  },
  tab: {
    flex: 1,
    paddingVertical: 10,
    alignItems: 'center',
    borderBottomWidth: 2,
    borderBottomColor: 'transparent',
  },
  tabText: {
    fontSize: 13,
    fontWeight: '700',
  },

  // Lists
  listContent: {
    paddingHorizontal: 16,
    paddingBottom: 80,
  },

  // Friend Row
  friendRow: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 14,
    borderRadius: 16,
    marginBottom: 8,
    gap: 12,
  },
  friendAvatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
  friendAvatarEmoji: {
    fontSize: 22,
  },
  friendInfo: {
    flex: 1,
    gap: 4,
  },
  friendName: {
    fontSize: 16,
    fontWeight: '700',
  },
  friendMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  friendMetaItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
  },
  friendMetaText: {
    fontSize: 13,
    fontWeight: '600',
  },
  friendLeague: {
    fontSize: 16,
  },

  // Request Row
  requestRow: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 14,
    borderRadius: 16,
    marginBottom: 8,
    gap: 12,
  },
  requestLabel: {
    fontSize: 13,
    fontWeight: '500',
  },
  requestActions: {
    flexDirection: 'row',
    gap: 8,
  },
  requestButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },

  // Activity Row
  activityRow: {
    flexDirection: 'row',
    padding: 14,
    borderRadius: 16,
    marginBottom: 8,
    gap: 12,
    alignItems: 'flex-start',
  },
  activityEmoji: {
    fontSize: 24,
    marginTop: 2,
  },
  activityContent: {
    flex: 1,
    gap: 4,
  },
  activityText: {
    fontSize: 14,
    lineHeight: 20,
  },
  activityTime: {
    fontSize: 12,
    fontWeight: '500',
  },

  // Empty
  emptyContainer: {
    alignItems: 'center',
    paddingVertical: 40,
    gap: 12,
  },
  emptyImage: {
    width: 120,
    height: 120,
  },
  emptyText: {
    fontSize: 15,
    fontWeight: '600',
    textAlign: 'center',
    paddingHorizontal: 20,
  },

  // Back
  backButton: {
    position: 'absolute',
    bottom: 16,
    alignSelf: 'center',
    paddingVertical: 10,
    paddingHorizontal: 24,
  },
  backButtonText: {
    fontSize: 16,
    fontWeight: '700',
  },
});
