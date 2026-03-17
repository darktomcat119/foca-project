/**
 * Power-Up Inventory Screen
 * View owned power-ups, activate them, and see mystery boxes
 */

import firestore from '@react-native-firebase/firestore';
import { LinearGradient } from 'expo-linear-gradient';
import { useFocusEffect, useRouter } from 'expo-router';
import React, { useCallback, useState } from 'react';
import {
  Alert,
  FlatList,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import Animated, { FadeInDown, useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { GlassCard } from '../components/ui/GlassCard';
import MysteryBoxModal from '../components/MysteryBoxModal';
import StatsHeader from '../components/StatsHeader';
import { ThemeToggleIcon } from '../components/ui/ThemeToggle';
import { auth } from '../firebaseConfig';
import { useTheme } from '../hooks/useTheme';
import { POWER_UPS, MysteryBox, UserPowerUp } from '../types/gamification';
import {
  activateDoubleXP,
  activateMotivationBoost,
  canRepairStreak,
  repairStreak,
  PowerUpStatus,
  getOwnedPowerUps,
} from '../services/powerUpService';
import { getUnopenedBoxes } from '../services/mysteryBoxService';
import gamificationHaptics from '../utils/hapticFeedback';
import { gamificationSounds } from '../services/soundService';
import logger from '../utils/logger';
import { safeGoBack } from '../utils/navigation';
import { RARITY_COLORS, RARITY_LABELS, RARITY_EMOJIS } from '../theme/rarity';

export default function InventoryScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { colors, gradients, isDark } = useTheme();

  const [userXP, setUserXP] = useState(0);
  const [userCoins, setUserCoins] = useState(0);
  const [currentStreak, setCurrentStreak] = useState(0);
  const [ownedPowerUps, setOwnedPowerUps] = useState<PowerUpStatus[]>([]);
  const [mysteryBoxes, setMysteryBoxes] = useState<any[]>([]);
  const [doubleXPActive, setDoubleXPActive] = useState(false);

  // Mystery Box Modal
  const [selectedBox, setSelectedBox] = useState<MysteryBox | null>(null);
  const [showBoxModal, setShowBoxModal] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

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
    try {
      const user = auth().currentUser;
      if (!user) return;

      const userDoc = await firestore().collection('users').doc(user.uid).get();
      const data = userDoc.data();
      if (!data) return;

      setUserXP(data.points || 0);
      setUserCoins(data.coins || 0);
      setCurrentStreak(data.currentStreak || 0);
      setDoubleXPActive(data.doubleXPActive === true);

      // Load owned power-ups
      const powerUps = await getOwnedPowerUps(user.uid);
      setOwnedPowerUps(powerUps);

      // Load mystery boxes
      const boxes = await getUnopenedBoxes(user.uid);
      setMysteryBoxes(boxes);
    } catch (error) {
      logger.error('Error loading inventory:', error);
    }
  };

  const handleActivatePowerUp = async (powerUp: PowerUpStatus) => {
    const user = auth().currentUser;
    if (!user) return;

    if (powerUp.id === 'double-xp') {
      Alert.alert('Ativar XP Dobrado?', 'Seu próximo check-in dará 2x XP!', [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Ativar',
          onPress: async () => {
            const result = await activateDoubleXP(user.uid);
            if (result.success) {
              gamificationHaptics.powerUpPurchased();
              gamificationSounds.powerUpActivated();
              Alert.alert('Ativado! ⚡', result.message);
              loadData();
            } else {
              Alert.alert('Erro', result.message);
            }
          },
        },
      ]);
    } else if (powerUp.id === 'streak-repair') {
      const check = await canRepairStreak(user.uid);
      if (!check.canRepair) {
        Alert.alert('Indisponível', 'Só funciona quando sua sequência foi quebrada nas últimas 24h.');
        return;
      }
      Alert.alert('Reparar Sequência?', `Restaurar ${check.previousStreak} dias?\n(${check.hoursLeft}h restantes)`, [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Reparar',
          onPress: async () => {
            const result = await repairStreak(user.uid);
            if (result.success) {
              gamificationHaptics.streakMilestone();
              gamificationSounds.streakMilestone();
              Alert.alert('Reparado! 🔧', result.message);
              loadData();
            } else {
              Alert.alert('Erro', result.message);
            }
          },
        },
      ]);
    } else if (powerUp.id === 'motivation-boost') {
      const result = await activateMotivationBoost(user.uid);
      if (result.success && result.boostMessage) {
        gamificationHaptics.levelUp();
        gamificationSounds.powerUpActivated();
        Alert.alert('Boost de Motivação! 💪', result.boostMessage);
        loadData();
      }
    } else if (powerUp.id === 'streak-freeze') {
      Alert.alert('Info ❄️', 'Congelar Sequência se ativa automaticamente quando você perder um dia!');
    } else if (powerUp.id === 'time-travel') {
      Alert.alert('Info ⏰', 'Viagem no Tempo será ativada quando houver um check-in perdido de ontem.');
    } else if (powerUp.id === 'task-swap') {
      Alert.alert('Info 🔄', 'Use Trocar Tarefa na tela de Gerenciar Tarefas.');
    }
  };

  const handleOpenBox = (box: any) => {
    setSelectedBox(box);
    setShowBoxModal(true);
  };

  const handleBoxModalClose = () => {
    setShowBoxModal(false);
    setSelectedBox(null);
    loadData();
  };

  const getCategoryColor = (category: string): [string, string] => {
    switch (category) {
      case 'streak': return gradients.streak.colors as [string, string];
      case 'xp': return gradients.xp.colors as [string, string];
      default: return gradients.info.colors as [string, string];
    }
  };

  return (
    <View style={styles.container}>
      <LinearGradient
        colors={[colors.backgroundGradientStart, colors.backgroundGradientEnd]}
        style={StyleSheet.absoluteFill}
      />

      <View style={[styles.decorativeCircle, styles.circle1, { backgroundColor: colors.primary + '15' }]} />
      <View style={[styles.decorativeCircle, styles.circle2, { backgroundColor: colors.coins + '10' }]} />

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
          <Text style={[styles.title, { color: colors.text }]}>Inventário</Text>
          <ThemeToggleIcon />
        </View>

        <View style={styles.statsWrapper}>
          <StatsHeader xp={userXP} coins={userCoins} streak={currentStreak} compact />
        </View>

        {/* Double XP Status */}
        {doubleXPActive && (
          <GlassCard style={styles.activeCard}>
            <LinearGradient
              colors={gradients.xp.colors as [string, string]}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
              style={styles.activeBadge}
            >
              <Text style={styles.activeText}>⚡ XP Dobrado ATIVO — próximo check-in dará 2x!</Text>
            </LinearGradient>
          </GlassCard>
        )}

        {/* Power-Ups Section */}
        <Animated.View entering={FadeInDown.delay(100).springify()}>
        <Text style={[styles.sectionTitle, { color: colors.text }]}>Power-Ups</Text>

        {ownedPowerUps.length === 0 ? (
          <GlassCard style={styles.emptyCard}>
            <Text style={[styles.emptyText, { color: colors.textSecondary }]}>
              Nenhum power-up no inventário.
            </Text>
            <TouchableOpacity
              onPress={() => router.push('/(tabs)/shop' as any)}
              activeOpacity={0.8}
            >
              <LinearGradient colors={gradients.coins.colors as [string, string]} style={styles.shopButton}>
                <Text style={styles.shopButtonText}>Ir à Loja</Text>
              </LinearGradient>
            </TouchableOpacity>
          </GlassCard>
        ) : (
          <View style={styles.powerUpGrid}>
            {ownedPowerUps.map((pu) => (
              <PowerUpInventoryCard
                key={pu.id}
                powerUp={pu}
                onActivate={handleActivatePowerUp}
                getCategoryColor={getCategoryColor}
                colors={colors}
                gradients={gradients}
              />
            ))}
          </View>
        )}
        </Animated.View>

        {/* Mystery Boxes Section */}
        <Animated.View entering={FadeInDown.delay(200).springify()}>
        <Text style={[styles.sectionTitle, { color: colors.text, marginTop: 24 }]}>
          Caixas Misteriosas {mysteryBoxes.length > 0 && `(${mysteryBoxes.length})`}
        </Text>

        {mysteryBoxes.length === 0 ? (
          <GlassCard style={styles.emptyCard}>
            <Text style={styles.emptyEmoji}>📦</Text>
            <Text style={[styles.emptyText, { color: colors.textSecondary }]}>
              Nenhuma caixa para abrir. Continue fazendo check-ins para ganhar!
            </Text>
          </GlassCard>
        ) : (
          <View style={styles.boxGrid}>
            {mysteryBoxes.map((box, i) => {
              const rc = {
                emoji: RARITY_EMOJIS[box.rarity] || RARITY_EMOJIS.common,
                label: RARITY_LABELS[box.rarity] || RARITY_LABELS.common,
                colors: RARITY_COLORS[box.rarity] || RARITY_COLORS.common,
              };

              return (
                <TouchableOpacity
                  key={box.id || i}
                  onPress={() => handleOpenBox(box)}
                  activeOpacity={0.8}
                  style={styles.boxCard}
                >
                  <GlassCard style={styles.boxCardInner} noPadding>
                    <View style={styles.boxCardContent}>
                      <Text style={styles.boxEmoji}>{rc.emoji}</Text>
                      <LinearGradient colors={rc.colors} style={styles.boxRarityBadge}>
                        <Text style={styles.boxRarityText}>{rc.label}</Text>
                      </LinearGradient>
                      <Text style={[styles.boxReason, { color: colors.textSecondary }]} numberOfLines={1}>
                        {box.reason || 'Marco atingido'}
                      </Text>
                    </View>
                  </GlassCard>
                </TouchableOpacity>
              );
            })}
          </View>
        )}
        </Animated.View>
      </ScrollView>

      {/* Mystery Box Modal */}
      <MysteryBoxModal
        visible={showBoxModal}
        box={selectedBox}
        userId={auth().currentUser?.uid || ''}
        onClose={handleBoxModalClose}
      />
    </View>
  );
}

// ============================================================================
// Power-Up Inventory Card Component
// ============================================================================

function PowerUpInventoryCard({
  powerUp,
  onActivate,
  getCategoryColor,
  colors,
  gradients,
}: {
  powerUp: PowerUpStatus;
  onActivate: (pu: PowerUpStatus) => void;
  getCategoryColor: (cat: string) => [string, string];
  colors: any;
  gradients: any;
}) {
  const scale = useSharedValue(1);
  const animStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  return (
    <Animated.View style={[styles.puCard, animStyle]}>
      <GlassCard style={styles.puCardInner} noPadding>
        <View style={styles.puCardContent}>
          <View style={styles.puHeader}>
            <Text style={styles.puIcon}>{powerUp.icon}</Text>
            <View style={styles.puQtyBadge}>
              <Text style={styles.puQtyText}>×{powerUp.quantity}</Text>
            </View>
          </View>

          <Text style={[styles.puName, { color: colors.text }]} numberOfLines={1}>{powerUp.name}</Text>

          <LinearGradient colors={getCategoryColor(powerUp.category)} style={styles.puCatBadge}>
            <Text style={styles.puCatText}>{powerUp.category}</Text>
          </LinearGradient>

          <TouchableOpacity
            onPress={() => {
              scale.value = withSpring(0.95, { damping: 15 });
              setTimeout(() => {
                scale.value = withSpring(1, { damping: 15 });
                onActivate(powerUp);
              }, 100);
            }}
            activeOpacity={0.8}
            style={styles.puActivateWrapper}
          >
            <LinearGradient colors={gradients.primary.colors as [string, string]} style={styles.puActivateButton}>
              <Text style={styles.puActivateText}>Usar</Text>
            </LinearGradient>
          </TouchableOpacity>
        </View>
      </GlassCard>
    </Animated.View>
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

  statsWrapper: { marginBottom: 20 },

  // Active status
  activeCard: { marginBottom: 16 },
  activeBadge: { borderRadius: 12, padding: 14, alignItems: 'center' },
  activeText: { color: '#fff', fontSize: 14, fontWeight: '700' },

  sectionTitle: { fontSize: 22, fontWeight: '800', marginBottom: 14 },

  // Empty state
  emptyCard: { alignItems: 'center', gap: 12 },
  emptyEmoji: { fontSize: 48 },
  emptyText: { fontSize: 15, textAlign: 'center' },
  shopButton: { paddingHorizontal: 24, paddingVertical: 12, borderRadius: 12, marginTop: 4 },
  shopButtonText: { color: '#fff', fontSize: 16, fontWeight: '700' },

  // Power-up grid
  powerUpGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  puCard: { width: '47%' },
  puCardInner: { padding: 0 },
  puCardContent: { padding: 16, alignItems: 'center', gap: 8 },
  puHeader: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  puIcon: { fontSize: 36 },
  puQtyBadge: { backgroundColor: 'rgba(255,255,255,0.2)', paddingHorizontal: 8, paddingVertical: 2, borderRadius: 8 },
  puQtyText: { fontSize: 14, fontWeight: '800', color: '#fff' },
  puName: { fontSize: 14, fontWeight: '700', textAlign: 'center' },
  puCatBadge: { paddingHorizontal: 10, paddingVertical: 3, borderRadius: 8 },
  puCatText: { fontSize: 10, fontWeight: '700', color: '#fff', textTransform: 'uppercase' },
  puActivateWrapper: { width: '100%', borderRadius: 10, overflow: 'hidden', marginTop: 4 },
  puActivateButton: { paddingVertical: 10, alignItems: 'center', borderRadius: 10 },
  puActivateText: { color: '#fff', fontSize: 14, fontWeight: '700' },

  // Mystery boxes
  boxGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  boxCard: { width: '47%' },
  boxCardInner: { padding: 0 },
  boxCardContent: { padding: 16, alignItems: 'center', gap: 8 },
  boxEmoji: { fontSize: 48 },
  boxRarityBadge: { paddingHorizontal: 12, paddingVertical: 4, borderRadius: 8 },
  boxRarityText: { fontSize: 11, fontWeight: '700', color: '#fff', textTransform: 'uppercase' },
  boxReason: { fontSize: 12, textAlign: 'center' },
});
