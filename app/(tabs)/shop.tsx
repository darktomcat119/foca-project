/**
 * Power-Ups Shop Screen - Modern Glass Design
 * Where users can purchase power-ups with coins
 */

import firestore from '@react-native-firebase/firestore';
import { BlurView } from 'expo-blur';
import { LinearGradient } from 'expo-linear-gradient';
import { useFocusEffect, useRouter } from 'expo-router';
import React, { useCallback, useState } from 'react';
import {
  Alert,
  FlatList,
  Platform,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { CoinIcon, CheckIcon } from '../components/icons/CategoryIcons';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ThemeToggleIcon } from '../components/ui/ThemeToggle';
import StatsHeader from '../components/StatsHeader';
import { auth } from '../firebaseConfig';
import { useTheme } from '../hooks/useTheme';
import { purchasePowerUp } from '../services/gamificationService';
import { activateDoubleXP, activateMotivationBoost, canRepairStreak, repairStreak } from '../services/powerUpService';
import { PowerUpDefinition, POWER_UPS, UserPowerUp } from '../types/gamification';
import gamificationHaptics from '../utils/hapticFeedback';
import { gamificationSounds } from '../services/soundService';
import logger from '../utils/logger';
import { safeGoBack } from '../utils/navigation';

export default function ShopScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { colors, gradients, isDark } = useTheme();

  const [userXP, setUserXP] = useState(0);
  const [userCoins, setUserCoins] = useState(0);
  const [currentStreak, setCurrentStreak] = useState(0);
  const [ownedPowerUps, setOwnedPowerUps] = useState<UserPowerUp[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [purchasing, setPurchasing] = useState<string | null>(null);

  useFocusEffect(
    useCallback(() => {
      loadUserData();
    }, [])
  );

  const loadUserData = async () => {
    try {
      setIsLoading(true);
      const user = auth().currentUser;
      if (!user) {
        router.replace('/login');
        return;
      }

      const userDoc = await firestore()
        .collection('users')
        .doc(user.uid)
        .get();

      const data = userDoc.data();
      setUserXP(data?.points || 0);
      setUserCoins(data?.coins || 0);
      setCurrentStreak(data?.currentStreak || 0);
      setOwnedPowerUps(data?.powerUps || []);
    } catch (error) {
      logger.error('Error loading shop data:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const handlePurchase = async (powerUpId: string, powerUp: PowerUpDefinition) => {
    const user = auth().currentUser;
    if (!user) return;

    Alert.alert(
      `Comprar ${powerUp.name}?`,
      `Custo: ${powerUp.cost} moedas\n\n${powerUp.description}`,
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Comprar',
          onPress: async () => {
            setPurchasing(powerUpId);
            const result = await purchasePowerUp(user.uid, powerUpId);
            setPurchasing(null);

            if (result.success) {
              gamificationHaptics.powerUpPurchased();
              gamificationSounds.powerUpPurchased();
              Alert.alert('Sucesso!', result.message);
              loadUserData();
            } else {
              gamificationHaptics.error();
              gamificationSounds.error();
              Alert.alert('Nao foi possivel comprar', result.message);
            }
          },
        },
      ]
    );
  };

  const getOwnedQuantity = (powerUpId: string): number => {
    const owned = ownedPowerUps.find(p => p.powerUpId === powerUpId);
    return owned?.quantity || 0;
  };

  const handleActivate = async (powerUpId: string, powerUp: PowerUpDefinition) => {
    const user = auth().currentUser;
    if (!user) return;

    const ownedQty = getOwnedQuantity(powerUpId);
    if (ownedQty <= 0) {
      Alert.alert('Sem estoque', 'Você não tem este power-up.');
      return;
    }

    // Handle each power-up type differently
    if (powerUp.id === 'double-xp' || powerUpId === 'doubleXP') {
      Alert.alert(
        'Ativar XP Dobrado?',
        'Seu próximo check-in dará 2x XP!',
        [
          { text: 'Cancelar', style: 'cancel' },
          {
            text: 'Ativar',
            onPress: async () => {
              const result = await activateDoubleXP(user.uid);
              if (result.success) {
                gamificationHaptics.powerUpPurchased();
                gamificationSounds.powerUpActivated();
                Alert.alert('Ativado! ⚡', result.message);
                loadUserData();
              } else {
                Alert.alert('Erro', result.message);
              }
            },
          },
        ]
      );
    } else if (powerUp.id === 'streak-repair' || powerUpId === 'streakRepair') {
      const check = await canRepairStreak(user.uid);
      if (!check.canRepair) {
        Alert.alert('Indisponível', 'Reparar Sequência só funciona quando sua sequência foi quebrada nas últimas 24h.');
        return;
      }
      Alert.alert(
        'Reparar Sequência?',
        `Restaurar sua sequência de ${check.previousStreak} dias?\n(${check.hoursLeft}h restantes)`,
        [
          { text: 'Cancelar', style: 'cancel' },
          {
            text: 'Reparar',
            onPress: async () => {
              const result = await repairStreak(user.uid);
              if (result.success) {
                gamificationHaptics.streakMilestone();
                gamificationSounds.streakMilestone();
                Alert.alert('Reparado! 🔧', result.message);
                loadUserData();
              } else {
                Alert.alert('Erro', result.message);
              }
            },
          },
        ]
      );
    } else if (powerUp.id === 'motivation-boost' || powerUpId === 'motivationBoost') {
      const result = await activateMotivationBoost(user.uid);
      if (result.success && result.boostMessage) {
        gamificationHaptics.levelUp();
        gamificationSounds.powerUpActivated();
        Alert.alert('Boost de Motivação! 💪', result.boostMessage);
        loadUserData();
      } else {
        Alert.alert('Erro', result.message);
      }
    } else if (powerUp.id === 'streak-freeze' || powerUpId === 'streakFreeze') {
      Alert.alert('Info', 'Congelar Sequência se ativa automaticamente quando você perder um dia de check-in!');
    } else if (powerUp.id === 'time-travel' || powerUpId === 'timeTravel') {
      Alert.alert('Info', 'Viagem no Tempo será ativada automaticamente quando houver um check-in perdido de ontem.');
    } else if (powerUp.id === 'task-swap' || powerUpId === 'taskSwap') {
      Alert.alert('Info', 'Trocar Tarefa pode ser usado na tela de Gerenciar Tarefas.');
    }
  };

  const getCategoryGradient = (category: string): [string, string] => {
    switch (category) {
      case 'streak':
        return gradients.streak.colors as [string, string];
      case 'xp':
        return gradients.xp.colors as [string, string];
      case 'utility':
        return gradients.info.colors as [string, string];
      default:
        return gradients.primary.colors as [string, string];
    }
  };

  const renderPowerUpCard = ({ item }: { item: [string, PowerUpDefinition] }) => {
    const [id, powerUp] = item;
    return (
      <PowerUpCard
        id={id}
        powerUp={powerUp}
        ownedQty={getOwnedQuantity(id)}
        userCoins={userCoins}
        isPurchasing={purchasing === id}
        onPurchase={handlePurchase}
        onActivate={handleActivate}
        getCategoryGradient={getCategoryGradient}
        colors={colors}
        gradients={gradients}
        isDark={isDark}
      />
    );
  };

  const powerUpsList = Object.entries(POWER_UPS);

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
          { backgroundColor: colors.coins + '20' },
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

        <Text style={[styles.title, { color: colors.text }]}>
          Loja de Power-Ups
        </Text>
        <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
          Turbine seu progresso!
        </Text>
      </View>

      {/* Stats */}
      <View style={styles.statsWrapper}>
        <StatsHeader xp={userXP} coins={userCoins} streak={currentStreak} compact />
      </View>

      {/* Power-Ups List */}
      <FlatList
        data={powerUpsList}
        renderItem={renderPowerUpCard}
        keyExtractor={([id]) => id}
        contentContainerStyle={[
          styles.listContent,
          { paddingBottom: insets.bottom + 20 },
        ]}
        showsVerticalScrollIndicator={false}
      />
    </View>
  );
}

const PowerUpCard = React.memo(function PowerUpCard({
  id,
  powerUp,
  ownedQty,
  userCoins,
  isPurchasing,
  onPurchase,
  onActivate,
  getCategoryGradient,
  colors,
  gradients,
  isDark,
}: {
  id: string;
  powerUp: PowerUpDefinition;
  ownedQty: number;
  userCoins: number;
  isPurchasing: boolean;
  onPurchase: (id: string, powerUp: PowerUpDefinition) => void;
  onActivate: (id: string, powerUp: PowerUpDefinition) => void;
  getCategoryGradient: (category: string) => [string, string];
  colors: any;
  gradients: any;
  isDark: boolean;
}) {
  const canBuy = userCoins >= powerUp.cost && ownedQty < powerUp.maxQuantity;
  const scale = useSharedValue(1);
  const buyScale = useSharedValue(1);
  const useScale = useSharedValue(1);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  const buyAnimatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: buyScale.value }],
  }));

  const useAnimatedStyleVal = useAnimatedStyle(() => ({
    transform: [{ scale: useScale.value }],
  }));

  const handlePressIn = () => {
    if (canBuy) {
      scale.value = withSpring(0.98, { damping: 15 });
    }
  };

  const handlePressOut = () => {
    scale.value = withSpring(1, { damping: 15 });
  };

  const categoryGradient = getCategoryGradient(powerUp.category);

  return (
    <Animated.View style={animatedStyle}>
      <View style={styles.cardContainer}>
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
              backgroundColor: colors.glass.backgroundStrong,
              borderColor: colors.glass.border,
            },
          ]}
        />

        <View style={styles.cardContent}>
          <View style={styles.cardHeader}>
            <LinearGradient
              colors={[categoryGradient[0] + '30', categoryGradient[1] + '15']}
              style={[styles.iconContainer, { borderColor: categoryGradient[0] + '40' }]}
            >
              <Text style={styles.cardIcon}>{powerUp.icon}</Text>
            </LinearGradient>
            <View style={styles.cardTitleContainer}>
              <Text style={[styles.cardTitle, { color: colors.text }]}>
                {powerUp.name}
              </Text>
              <LinearGradient
                colors={getCategoryGradient(powerUp.category)}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 0 }}
                style={styles.categoryBadge}
              >
                <Text style={styles.categoryText}>{powerUp.category}</Text>
              </LinearGradient>
            </View>
          </View>

          <Text style={[styles.cardDescription, { color: colors.textSecondary }]}>
            {powerUp.description}
          </Text>

          <View style={styles.cardFooter}>
            <LinearGradient
              colors={gradients.coins.colors as [string, string]}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
              style={styles.priceContainer}
            >
              <Text style={styles.priceIcon}>🪙</Text>
              <Text style={styles.priceText}>{powerUp.cost}</Text>
            </LinearGradient>

            <View
              style={[
                styles.quantityContainer,
                { backgroundColor: colors.glass.background },
              ]}
            >
              <Text style={[styles.quantityText, { color: colors.textSecondary }]}>
                {ownedQty} / {powerUp.maxQuantity}
              </Text>
            </View>
          </View>

          <View style={styles.buttonRow}>
            <Animated.View style={[buyAnimatedStyle, ownedQty > 0 ? { flex: 1 } : { flex: 1 }]}>
              <TouchableOpacity
                onPress={() => onPurchase(id, powerUp)}
                onPressIn={() => {
                  if (canBuy) buyScale.value = withSpring(0.94, { damping: 15 });
                }}
                onPressOut={() => {
                  buyScale.value = withSpring(1, { damping: 15 });
                }}
                disabled={!canBuy || isPurchasing}
                activeOpacity={0.9}
              >
                {canBuy ? (
                  <LinearGradient
                    colors={gradients.success.colors as [string, string]}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 1 }}
                    style={[
                      styles.buyButton,
                      {
                        shadowColor: (gradients.success.colors as string[])[0],
                        shadowOffset: { width: 0, height: 4 },
                        shadowOpacity: 0.4,
                        shadowRadius: 12,
                        elevation: 8,
                        borderWidth: 1.5,
                        borderColor: 'rgba(255,255,255,0.25)',
                      },
                    ]}
                  >
                    <View style={styles.buyButtonContent}>
                      <CoinIcon size={18} />
                      <Text style={styles.buyButtonText}>
                        {isPurchasing ? 'Comprando...' : 'Comprar'}
                      </Text>
                    </View>
                  </LinearGradient>
                ) : (
                  <View
                    style={[
                      styles.buyButton,
                      styles.buyButtonDisabled,
                      {
                        backgroundColor: colors.glass.background,
                        borderWidth: 1,
                        borderColor: colors.glass.border,
                      },
                    ]}
                  >
                    <Text style={[styles.buyButtonText, { color: colors.textMuted }]}>
                      {ownedQty >= powerUp.maxQuantity
                        ? 'Maximo Atingido'
                        : 'Moedas Insuficientes'}
                    </Text>
                  </View>
                )}
              </TouchableOpacity>
            </Animated.View>

            {ownedQty > 0 && (
              <Animated.View style={[useAnimatedStyleVal, { flex: 1 }]}>
                <TouchableOpacity
                  onPress={() => onActivate(id, powerUp)}
                  onPressIn={() => {
                    useScale.value = withSpring(0.94, { damping: 15 });
                  }}
                  onPressOut={() => {
                    useScale.value = withSpring(1, { damping: 15 });
                  }}
                  activeOpacity={0.9}
                >
                  <LinearGradient
                    colors={gradients.primary.colors as [string, string]}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 1 }}
                    style={[
                      styles.buyButton,
                      {
                        shadowColor: (gradients.primary.colors as string[])[0],
                        shadowOffset: { width: 0, height: 4 },
                        shadowOpacity: 0.4,
                        shadowRadius: 12,
                        elevation: 8,
                        borderWidth: 1.5,
                        borderColor: 'rgba(255,255,255,0.25)',
                      },
                    ]}
                  >
                    <View style={styles.buyButtonContent}>
                      <CheckIcon size={18} color="#FFFFFF" />
                      <Text style={styles.buyButtonText}>Usar ({ownedQty})</Text>
                    </View>
                  </LinearGradient>
                </TouchableOpacity>
              </Animated.View>
            )}
          </View>
        </View>
      </View>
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
    width: 250,
    height: 250,
    top: -80,
    right: -80,
  },
  decorativeCircle2: {
    width: 180,
    height: 180,
    bottom: 150,
    left: -60,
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
  },

  // Stats
  statsWrapper: {
    paddingHorizontal: 20,
    marginBottom: 16,
  },

  // List
  listContent: {
    padding: 20,
    paddingTop: 8,
  },

  // Card
  cardContainer: {
    borderRadius: 22,
    overflow: 'hidden',
    marginBottom: 18,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.15,
    shadowRadius: 28,
    elevation: 10,
  },
  cardGlassOverlay: {
    borderWidth: 1.5,
    borderRadius: 22,
  },
  cardContent: {
    padding: 20,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 14,
  },
  iconContainer: {
    width: 56,
    height: 56,
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 14,
    borderWidth: 1,
  },
  cardIcon: {
    fontSize: 32,
  },
  cardTitleContainer: {
    flex: 1,
  },
  cardTitle: {
    fontSize: 20,
    fontWeight: '700',
    marginBottom: 6,
  },
  categoryBadge: {
    alignSelf: 'flex-start',
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 10,
  },
  categoryText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#FFFFFF',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  cardDescription: {
    fontSize: 14,
    lineHeight: 20,
    marginBottom: 16,
  },
  cardFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  priceContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 14,
    shadowColor: '#F59E0B',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 4,
  },
  priceIcon: {
    fontSize: 18,
    marginRight: 6,
  },
  priceText: {
    fontSize: 18,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  quantityContainer: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 12,
  },
  quantityText: {
    fontSize: 13,
    fontWeight: '600',
  },
  buttonRow: {
    flexDirection: 'row',
    gap: 12,
  },
  buyButton: {
    paddingVertical: 16,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 16,
  },
  buyButtonContent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  buyButtonDisabled: {
    opacity: 0.7,
  },
  buyButtonText: {
    fontSize: 17,
    fontWeight: '800',
    color: '#FFFFFF',
    letterSpacing: 0.3,
  },
});
