/**
 * Coach Skin Gallery Screen
 * Browse, preview, purchase, and equip coach skins
 */

import firestore from '@react-native-firebase/firestore';
import { LinearGradient } from 'expo-linear-gradient';
import { Image as ExpoImage } from 'expo-image';
import { useFocusEffect, useRouter } from 'expo-router';
import React, { useCallback, useState } from 'react';
import {
  Alert,
  FlatList,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { GlassCard } from '../components/ui/GlassCard';
import StatsHeader from '../components/StatsHeader';
import { auth } from '../firebaseConfig';
import { useCoachSkins, CoachSkin } from '../hooks/useCoachSkins';
import { useTheme } from '../hooks/useTheme';
import { SparkleIcon, LockedIcon } from '../components/icons';
import gamificationHaptics from '../utils/hapticFeedback';
import { gamificationSounds } from '../services/soundService';
import logger from '../utils/logger';
import { safeGoBack } from '../utils/navigation';
import { RARITY_COLORS, RARITY_LABELS } from '../theme/rarity';

const CATEGORY_LABELS: Record<string, string> = {
  base: 'Base',
  mood: 'Humor',
  achievement: 'Conquista',
  seasonal: 'Sazonal',
  special: 'Especial',
};

export default function SkinsScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { colors, gradients, isDark } = useTheme();
  const { currentSkin, availableSkins, changeSkin, unlockSkin, reloadSkins } = useCoachSkins();

  const [userXP, setUserXP] = useState(0);
  const [userCoins, setUserCoins] = useState(0);
  const [currentStreak, setCurrentStreak] = useState(0);
  const [previewSkin, setPreviewSkin] = useState<CoachSkin | null>(null);

  useFocusEffect(
    useCallback(() => {
      loadData();
      reloadSkins();
    }, [])
  );

  const loadData = async () => {
    const user = auth().currentUser;
    if (!user) return;

    try {
      const userDoc = await firestore().collection('users').doc(user.uid).get();
      const data = userDoc.data();
      if (data) {
        setUserXP(data.points || 0);
        setUserCoins(data.coins || 0);
        setCurrentStreak(data.currentStreak || 0);
      }
    } catch (error) {
      logger.error('Error loading data:', error);
    }
  };

  const handleSelectSkin = async (skin: CoachSkin) => {
    if (skin.unlocked) {
      if (skin.id === currentSkin.id) return; // Already equipped
      await changeSkin(skin.id);
      gamificationHaptics.success();
      gamificationSounds.celebration();
      Alert.alert('Skin equipada!', `Agora voce esta usando: ${skin.name}`);
    } else if (skin.price) {
      // Purchase with coins
      if (userCoins < skin.price) {
        Alert.alert('Moedas insuficientes', `Voce precisa de ${skin.price} moedas para comprar esta skin.`);
        return;
      }

      Alert.alert(
        'Comprar Skin',
        `Deseja comprar "${skin.name}" por ${skin.price} moedas?`,
        [
          { text: 'Cancelar', style: 'cancel' },
          {
            text: 'Comprar',
            onPress: async () => {
              const user = auth().currentUser;
              if (!user) return;

              // Deduct coins
              await firestore().collection('users').doc(user.uid).update({
                coins: firestore.FieldValue.increment(-skin.price!),
              });

              // Unlock skin
              await unlockSkin(skin.id);
              gamificationHaptics.powerUpPurchased();
              gamificationSounds.powerUpPurchased();
              setUserCoins(prev => prev - skin.price!);
              Alert.alert('Skin desbloqueada! 🎉', `"${skin.name}" agora e sua!`);
            },
          },
        ]
      );
    } else {
      // Locked by achievement/level
      Alert.alert('Skin bloqueada', skin.description);
    }
  };

  const displaySkin = previewSkin || currentSkin;

  const renderSkin = ({ item, index }: { item: CoachSkin; index: number }) => {
    const isEquipped = item.id === currentSkin.id;
    const rarityColors = RARITY_COLORS[item.rarity] || RARITY_COLORS.common;

    return (
      <Animated.View entering={FadeInDown.delay(index * 60).springify()} style={{ flex: 1 }}>
      <TouchableOpacity
        style={[
          styles.skinCard,
          {
            backgroundColor: isDark ? 'rgba(255,255,255,0.04)' : 'rgba(0,0,0,0.02)',
            borderColor: isEquipped ? colors.primary : 'transparent',
            borderWidth: isEquipped ? 2 : 0,
          },
        ]}
        onPress={() => handleSelectSkin(item)}
        onPressIn={() => setPreviewSkin(item)}
        onPressOut={() => setPreviewSkin(null)}
        activeOpacity={0.8}
      >
        {/* Skin Image */}
        <View style={[styles.skinImageContainer, { opacity: item.unlocked ? 1 : 0.4 }]}>
          <ExpoImage
            source={item.source}
            style={styles.skinImage}
            contentFit="contain"
          />
          {!item.unlocked && (
            <View style={styles.lockOverlay}>
              <LockedIcon size={24} color="#fff" />
            </View>
          )}
        </View>

        {/* Rarity badge */}
        <LinearGradient colors={rarityColors} style={styles.rarityBadge}>
          <Text style={styles.rarityText}>{RARITY_LABELS[item.rarity]}</Text>
        </LinearGradient>

        {/* Name */}
        <Text style={[styles.skinName, { color: colors.text }]} numberOfLines={1}>
          {item.name}
        </Text>

        {/* Status */}
        {isEquipped ? (
          <Text style={[styles.skinStatus, { color: colors.primary }]}>Equipada</Text>
        ) : item.unlocked ? (
          <Text style={[styles.skinStatus, { color: colors.success }]}>Disponivel</Text>
        ) : item.price ? (
          <Text style={[styles.skinStatus, { color: colors.coins }]}>{item.price} 🪙</Text>
        ) : (
          <Text style={[styles.skinStatus, { color: colors.textSecondary }]}>
            {item.requiredLevel ? `Nv. ${item.requiredLevel}` : 'Bloqueada'}
          </Text>
        )}
      </TouchableOpacity>
      </Animated.View>
    );
  };

  // Group skins by category
  const categories = ['base', 'mood', 'achievement', 'special'];

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      <LinearGradient
        colors={[colors.backgroundGradientStart, colors.backgroundGradientEnd]}
        style={StyleSheet.absoluteFill}
      />

      <View style={[styles.decoCircle, { backgroundColor: colors.primary + '12' }]} />

      <StatsHeader xp={userXP} coins={userCoins} streak={currentStreak} />

      <FlatList
        data={availableSkins}
        keyExtractor={item => item.id}
        renderItem={renderSkin}
        numColumns={2}
        columnWrapperStyle={styles.row}
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
        ListHeaderComponent={
          <View>
            {/* Preview Card */}
            <GlassCard intensity="medium" style={styles.previewCard}>
              <ExpoImage
                source={displaySkin.source}
                style={styles.previewImage}
                contentFit="contain"
              />
              <Text style={[styles.previewName, { color: colors.text }]}>{displaySkin.name}</Text>
              <Text style={[styles.previewDesc, { color: colors.textSecondary }]}>{displaySkin.description}</Text>
              <LinearGradient
                colors={RARITY_COLORS[displaySkin.rarity]}
                style={styles.previewRarity}
              >
                <Text style={styles.previewRarityText}>
                  {RARITY_LABELS[displaySkin.rarity]} - {CATEGORY_LABELS[displaySkin.category]}
                </Text>
              </LinearGradient>
            </GlassCard>

            <Text style={[styles.sectionTitle, { color: colors.text }]}>
              Todas as Skins ({availableSkins.filter(s => s.unlocked).length}/{availableSkins.length})
            </Text>
          </View>
        }
        ListFooterComponent={
          <TouchableOpacity onPress={() => safeGoBack(router)} style={styles.backButton}>
            <Text style={[styles.backButtonText, { color: colors.primary }]}>Voltar</Text>
          </TouchableOpacity>
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  listContent: {
    paddingHorizontal: 16,
    paddingBottom: 32,
  },
  decoCircle: {
    position: 'absolute',
    width: 200,
    height: 200,
    borderRadius: 100,
    top: -60,
    right: -60,
  },

  // Preview
  previewCard: {
    alignItems: 'center',
    paddingVertical: 24,
    marginBottom: 20,
  },
  previewImage: {
    width: 120,
    height: 120,
    marginBottom: 12,
  },
  previewName: {
    fontSize: 22,
    fontWeight: '800',
    marginBottom: 4,
  },
  previewDesc: {
    fontSize: 14,
    fontWeight: '500',
    textAlign: 'center',
    marginBottom: 12,
    paddingHorizontal: 16,
  },
  previewRarity: {
    paddingHorizontal: 16,
    paddingVertical: 6,
    borderRadius: 12,
  },
  previewRarityText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 1,
  },

  // Section
  sectionTitle: {
    fontSize: 18,
    fontWeight: '800',
    marginBottom: 12,
  },

  // Grid
  row: {
    gap: 12,
    marginBottom: 12,
  },
  skinCard: {
    flex: 1,
    borderRadius: 16,
    padding: 12,
    alignItems: 'center',
    gap: 6,
  },
  skinImageContainer: {
    width: 80,
    height: 80,
    alignItems: 'center',
    justifyContent: 'center',
  },
  skinImage: {
    width: 72,
    height: 72,
  },
  lockOverlay: {
    position: 'absolute',
    width: '100%',
    height: '100%',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(0,0,0,0.4)',
    borderRadius: 12,
  },
  rarityBadge: {
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: 8,
  },
  rarityText: {
    color: '#fff',
    fontSize: 10,
    fontWeight: '700',
    textTransform: 'uppercase',
  },
  skinName: {
    fontSize: 13,
    fontWeight: '700',
    textAlign: 'center',
  },
  skinStatus: {
    fontSize: 12,
    fontWeight: '600',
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
