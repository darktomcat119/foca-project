/**
 * Reward Summary Modal
 * Shows rewards earned after check-in completion
 */

import { LinearGradient } from 'expo-linear-gradient';
import React, { useEffect, useState } from 'react';
import {
  Dimensions,
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useTheme } from '../hooks/useTheme';
import { CoinReward } from '../types/gamification';
import CelebrationEffects from './CelebrationEffects';
import CoinFlyAnimation from './CoinFlyAnimation';
import gamificationHaptics from '../utils/hapticFeedback';
import { gamificationSounds } from '../services/soundService';
import { shareCheckInResults, shareLevelUp, shareStreak } from '../services/sharingService';
import { CelebrationIcon, StarIcon, CoinIcon, FlameIcon, TrophyIcon, PartyIcon, TargetIcon, SparkleIcon } from './icons';
import { ShareIcon } from './icons/ShareIcon';

const { width, height } = Dimensions.get('window');

interface RewardSummaryProps {
  visible: boolean;
  onClose: () => void;
  xpEarned: number;
  coinRewards: CoinReward[];
  newAchievements: string[];
  leveledUp: boolean;
  newLevel?: number;
  streakReached?: number;
  currentStreak?: number;
}

export default function RewardSummary({
  visible,
  onClose,
  xpEarned,
  coinRewards,
  newAchievements,
  leveledUp,
  newLevel,
  streakReached,
  currentStreak = 0,
}: RewardSummaryProps) {
  const { colors, gradients } = useTheme();
  const totalCoins = coinRewards.reduce((sum, reward) => sum + reward.amount, 0);
  const [showCelebration, setShowCelebration] = useState(false);
  const [showCoinFly, setShowCoinFly] = useState(false);
  const [celebrationType, setCelebrationType] = useState<'confetti' | 'coins' | 'stars' | 'fireworks'>('confetti');

  // Determine celebration type based on rewards
  useEffect(() => {
    if (visible) {
      // Prioritize celebration types and trigger haptics
      if (leveledUp) {
        setCelebrationType('fireworks');
        gamificationHaptics.levelUp();
        gamificationSounds.levelUp();
      } else if (newAchievements.length > 0) {
        setCelebrationType('stars');
        gamificationHaptics.achievementUnlocked();
        gamificationSounds.achievementUnlocked();
      } else if (totalCoins >= 10) {
        setCelebrationType('coins');
        gamificationHaptics.coinEarned();
        gamificationSounds.coinEarned();
      } else {
        setCelebrationType('confetti');
        gamificationHaptics.checkInComplete();
        gamificationSounds.celebration();
      }

      // Show celebration with a slight delay
      const timer = setTimeout(() => {
        setShowCelebration(true);
      }, 300);

      // Trigger coin fly animation if coins were earned
      if (totalCoins > 0) {
        const coinTimer = setTimeout(() => {
          setShowCoinFly(true);
        }, 600);
        return () => { clearTimeout(timer); clearTimeout(coinTimer); };
      }

      return () => clearTimeout(timer);
    } else {
      setShowCelebration(false);
      setShowCoinFly(false);
    }
  }, [visible, leveledUp, newAchievements.length, totalCoins]);

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onClose}
    >
      {/* Celebration Effects Overlay */}
      <CelebrationEffects show={showCelebration} type={celebrationType} />

      {/* Coin Fly Animation — coins arc toward top-right counter area */}
      <CoinFlyAnimation
        show={showCoinFly}
        coinCount={Math.min(totalCoins, 10)}
        sourceY={height * 0.55}
      />

      <View style={styles.modalOverlay}>
        <View style={[styles.modalContent, { backgroundColor: colors.glass.backgroundStrong }]}>
          {/* Header */}
          <View style={styles.header}>
            <View style={styles.titleContainer}>
              <CelebrationIcon size={32} color={colors.coins} />
              <Text style={[styles.title, { color: colors.text }]}>Recompensas!</Text>
            </View>
            <Text style={[styles.subtitle, { color: colors.textSecondary }]}>{getSubtitle(leveledUp, streakReached)}</Text>
          </View>

          <ScrollView style={styles.rewardsContainer} showsVerticalScrollIndicator={false}>
            {/* XP Earned */}
            {xpEarned > 0 && (
              <View style={[styles.rewardCard, { backgroundColor: colors.glass.background }]}>
                <LinearGradient
                  colors={gradients.primary.colors as [string, string]}
                  start={gradients.primary.start}
                  end={gradients.primary.end}
                  style={styles.rewardIcon}
                >
                  <StarIcon size={28} color="#fff" />
                </LinearGradient>
                <View style={styles.rewardInfo}>
                  <Text style={[styles.rewardTitle, { color: colors.text }]}>Pontos de Experiencia</Text>
                  <Text style={[styles.rewardValue, { color: colors.primary }]}>+{xpEarned} XP</Text>
                </View>
              </View>
            )}

            {/* Coins Earned */}
            {totalCoins > 0 && (
              <View style={[styles.rewardCard, { backgroundColor: colors.glass.background }]}>
                <LinearGradient
                  colors={gradients.coins.colors as [string, string]}
                  start={gradients.coins.start}
                  end={gradients.coins.end}
                  style={styles.rewardIcon}
                >
                  <CoinIcon size={28} color="#fff" />
                </LinearGradient>
                <View style={styles.rewardInfo}>
                  <Text style={[styles.rewardTitle, { color: colors.text }]}>Moedas Ganhas</Text>
                  <Text style={[styles.rewardValue, { color: colors.coins }]}>+{totalCoins} moedas</Text>
                  {coinRewards.length > 1 && (
                    <View style={styles.coinBreakdown}>
                      {coinRewards.map((reward, index) => (
                        <Text key={index} style={[styles.coinBreakdownText, { color: colors.textSecondary }]}>
                          {reward.reason}: +{reward.amount}
                        </Text>
                      ))}
                    </View>
                  )}
                </View>
              </View>
            )}

            {/* Level Up */}
            {leveledUp && newLevel && (
              <LinearGradient
                colors={['rgba(255,215,0,0.15)', 'rgba(255,180,0,0.25)']}
                style={[styles.rewardCard, styles.specialCard]}
              >
                <LinearGradient
                  colors={gradients.achievement.colors as [string, string]}
                  start={gradients.achievement.start}
                  end={gradients.achievement.end}
                  style={styles.rewardIcon}
                >
                  <CelebrationIcon size={32} color="#fff" />
                </LinearGradient>
                <View style={styles.rewardInfo}>
                  <Text style={[styles.rewardTitle, { color: colors.text }]}>Subiu de Nivel!</Text>
                  <Text style={[styles.rewardValue, { color: colors.achievement }]}>Agora e Nivel {newLevel}!</Text>
                  <View style={styles.descriptionRow}>
                    <TouchableOpacity
                      onPress={() => {
                        gamificationHaptics.buttonPress();
                        shareLevelUp(newLevel);
                      }}
                      style={styles.miniShareButton}
                    >
                      <ShareIcon size={14} color={colors.achievement} />
                      <Text style={[styles.miniShareText, { color: colors.achievement }]}>Compartilhar</Text>
                    </TouchableOpacity>
                    <StarIcon size={16} color={colors.primary} />
                  </View>
                </View>
              </LinearGradient>
            )}

            {/* Streak Milestone */}
            {streakReached && streakReached >= 3 && (
              <LinearGradient
                colors={['rgba(255,107,53,0.15)', 'rgba(255,87,34,0.25)']}
                style={[styles.rewardCard, styles.streakCard]}
              >
                <LinearGradient
                  colors={gradients.streak.colors as [string, string]}
                  start={gradients.streak.start}
                  end={gradients.streak.end}
                  style={styles.rewardIcon}
                >
                  <FlameIcon size={28} color="#fff" />
                </LinearGradient>
                <View style={styles.rewardInfo}>
                  <Text style={[styles.rewardTitle, { color: colors.text }]}>Marco de Sequencia!</Text>
                  <Text style={[styles.rewardValue, { color: colors.streak }]}>{streakReached} Dias</Text>
                  <View style={styles.descriptionRow}>
                    <TouchableOpacity
                      onPress={() => {
                        gamificationHaptics.buttonPress();
                        shareStreak(streakReached);
                      }}
                      style={[styles.miniShareButton, { backgroundColor: 'rgba(249,115,22,0.1)' }]}
                    >
                      <ShareIcon size={14} color={colors.streak} />
                      <Text style={[styles.miniShareText, { color: colors.streak }]}>Compartilhar</Text>
                    </TouchableOpacity>
                    <FlameIcon size={16} />
                  </View>
                </View>
              </LinearGradient>
            )}

            {/* New Achievements */}
            {newAchievements.length > 0 && (
              <LinearGradient
                colors={[colors.achievement + '25', colors.achievement + '40']}
                style={[styles.rewardCard, styles.achievementCard]}
              >
                <LinearGradient
                  colors={gradients.achievement.colors as [string, string]}
                  style={styles.rewardIcon}
                >
                  <TrophyIcon size={28} color="#fff" />
                </LinearGradient>
                <View style={styles.rewardInfo}>
                  <Text style={[styles.rewardTitle, { color: colors.text }]}>
                    {newAchievements.length === 1
                      ? 'Conquista Desbloqueada!'
                      : `${newAchievements.length} Conquistas Desbloqueadas!`}
                  </Text>
                  <View style={styles.achievementsList}>
                    {newAchievements.slice(0, 3).map((achievement, index) => (
                      <Text key={index} style={[styles.achievementText, { color: colors.achievement }]}>
                        {achievement.replace(/-/g, ' ').replace(/\b\w/g, l => l.toUpperCase())}
                      </Text>
                    ))}
                    {newAchievements.length > 3 && (
                      <Text style={[styles.achievementText, { color: colors.achievement }]}>
                        E mais {newAchievements.length - 3}!
                      </Text>
                    )}
                  </View>
                </View>
              </LinearGradient>
            )}

            {/* Motivational Message */}
            <View style={[styles.motivationCard, { backgroundColor: colors.primary + '15' }]}>
              <Text style={[styles.motivationText, { color: colors.primary }]}>
                {getMotivationalMessage(xpEarned, totalCoins, newAchievements.length)}
              </Text>
            </View>

            {/* Tomorrow Preview - Dopamine Moment #12 */}
            <View style={[styles.tomorrowCard, { backgroundColor: colors.glass.background, borderColor: colors.glass.border }]}>
              <View style={styles.tomorrowHeader}>
                <SparkleIcon size={18} color={colors.coins} />
                <Text style={[styles.tomorrowTitle, { color: colors.text }]}>Amanha te espera...</Text>
              </View>
              <View style={styles.tomorrowItems}>
                {currentStreak > 0 && (
                  <Text style={[styles.tomorrowItem, { color: colors.textSecondary }]}>
                    Sequencia de {currentStreak + 1} dias
                  </Text>
                )}
                {currentStreak > 0 && [3, 7, 14, 30, 50, 100, 200, 365].some(m => m === currentStreak + 1) && (
                  <Text style={[styles.tomorrowItem, { color: colors.coins }]}>
                    Marco especial amanha!
                  </Text>
                )}
                <Text style={[styles.tomorrowItem, { color: colors.textSecondary }]}>
                  +{Math.floor(xpEarned * 0.9)} XP ou mais
                </Text>
                <Text style={[styles.tomorrowItem, { color: colors.textSecondary }]}>
                  Missoes diarias novas
                </Text>
              </View>
            </View>
          </ScrollView>

          {/* Action Buttons */}
          <View style={styles.actionRow}>
            {/* Share Button */}
            <TouchableOpacity
              onPress={() => {
                gamificationHaptics.buttonPress();
                shareCheckInResults({
                  xpEarned,
                  coinsEarned: totalCoins,
                  streak: currentStreak,
                  achievementNames: newAchievements.map(a =>
                    a.replace(/-/g, ' ').replace(/\b\w/g, l => l.toUpperCase())
                  ),
                  level: newLevel,
                });
              }}
              style={[styles.shareButton, { borderColor: colors.primary + '40' }]}
            >
              <ShareIcon size={20} color={colors.primary} />
              <Text style={[styles.shareButtonText, { color: colors.primary }]}>Compartilhar</Text>
            </TouchableOpacity>

            {/* Close Button */}
            <TouchableOpacity
              onPress={() => {
                gamificationHaptics.buttonPress();
                onClose();
              }}
              style={styles.closeButtonWrapper}
            >
              <LinearGradient
                colors={gradients.primary.colors as [string, string]}
                start={gradients.primary.start}
                end={gradients.primary.end}
                style={styles.closeButton}
              >
                <View style={styles.closeButtonContent}>
                  <Text style={styles.closeButtonText}>Incrivel!</Text>
                  <PartyIcon size={20} color="#FFFFFF" />
                </View>
              </LinearGradient>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
}

function getSubtitle(leveledUp: boolean, streakReached?: number): string {
  if (leveledUp) {
    const msgs = ['Subiu de nivel! Que dia!', 'Level up! Voce e demais!', 'Novo nivel desbloqueado!'];
    return msgs[Math.floor(Math.random() * msgs.length)];
  }
  if (streakReached && streakReached >= 7) {
    const msgs = ['Sequencia on fire!', 'Imbativel!', 'Streak de respeito!'];
    return msgs[Math.floor(Math.random() * msgs.length)];
  }
  const msgs = [
    'Parabens pelo seu check-in!',
    'Mais um dia produtivo!',
    'Missao cumprida!',
    'Check-in completo!',
    'Dia registrado com sucesso!',
  ];
  return msgs[Math.floor(Math.random() * msgs.length)];
}

function getMotivationalMessage(xp: number, coins: number, achievements: number): string {
  const hour = new Date().getHours();

  // Achievement-specific
  if (achievements > 0) {
    const msgs = [
      "Novas conquistas desbloqueadas! Voce e imparavel!",
      "Conquistas no bolso! Sua colecao esta crescendo!",
      "Desbloqueou conquistas! O proximo marco ja esta perto!",
    ];
    return msgs[Math.floor(Math.random() * msgs.length)];
  }

  // Coin-rich check-in
  if (coins >= 10) {
    const msgs = [
      "Otimas recompensas hoje! Guarde para os power-ups!",
      "Choveu moedas! Sua carteira agradece!",
      "Rico em moedas hoje! Ja pensou em visitar a loja?",
    ];
    return msgs[Math.floor(Math.random() * msgs.length)];
  }

  // High XP
  if (xp >= 50) {
    const msgs = [
      "Ganhao de XP! Voce esta subindo de nivel rapido!",
      "XP nas alturas! O proximo nivel ta chegando!",
      "Maquina de XP! Continue nesse ritmo!",
    ];
    return msgs[Math.floor(Math.random() * msgs.length)];
  }

  // Time-of-day messages
  if (hour < 10) {
    const msgs = [
      "Check-in matinal feito! O dia ja comecou bem!",
      "Quem checa cedo, colhe dobrado!",
      "Bom dia produtivo! O resto do dia e bonus!",
    ];
    return msgs[Math.floor(Math.random() * msgs.length)];
  }
  if (hour >= 22) {
    const msgs = [
      "Check-in noturno! Fechou o dia com chave de ouro!",
      "Ultimo ato do dia: produtividade! Boa noite, campeao(a)!",
      "Dia encerrado com sucesso! Descanse bem!",
    ];
    return msgs[Math.floor(Math.random() * msgs.length)];
  }

  // Generic pool
  const messages = [
    "Voce esta construindo habitos incriveis!",
    "Cada check-in te aproxima dos seus objetivos!",
    "Consistencia e seu superpoder!",
    "Voce esta mandando muito bem! Continue assim!",
    "Pequenos passos levam a grandes mudancas!",
    "Voce esta arrasando hoje!",
    "Seu eu do futuro vai te agradecer!",
    "Disciplina e liberdade. Voce esta no caminho!",
    "Mais um dia, mais uma vitoria!",
    "Habitos sao feitos de dias como hoje!",
  ];

  return messages[Math.floor(Math.random() * messages.length)];
}

const styles = StyleSheet.create({
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.6)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    paddingTop: 24,
    paddingBottom: 40,
    maxHeight: '85%',
  },
  header: {
    paddingHorizontal: 24,
    marginBottom: 20,
    alignItems: 'center',
  },
  titleContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 8,
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
  },
  subtitle: {
    fontSize: 16,
  },
  rewardsContainer: {
    paddingHorizontal: 24,
  },

  // Reward Card
  rewardCard: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 20,
    padding: 16,
    marginBottom: 12,
  },
  specialCard: {
    borderRadius: 20,
  },
  streakCard: {
    borderRadius: 20,
  },
  achievementCard: {
    borderRadius: 20,
  },
  rewardIcon: {
    width: 56,
    height: 56,
    borderRadius: 28,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 14,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.15,
    shadowRadius: 4,
    elevation: 3,
  },
  rewardInfo: {
    flex: 1,
  },
  rewardTitle: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 4,
  },
  rewardValue: {
    fontSize: 22,
    fontWeight: 'bold',
  },
  rewardDescription: {
    fontSize: 14,
    marginTop: 4,
  },
  descriptionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 4,
  },
  miniShareButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingVertical: 2,
    paddingHorizontal: 8,
    borderRadius: 10,
    backgroundColor: 'rgba(147,51,234,0.1)',
  },
  miniShareText: {
    fontSize: 12,
    fontWeight: '600',
  },

  // Coin Breakdown
  coinBreakdown: {
    marginTop: 8,
  },
  coinBreakdownText: {
    fontSize: 12,
    lineHeight: 18,
  },

  // Achievements List
  achievementsList: {
    marginTop: 8,
  },
  achievementText: {
    fontSize: 14,
    fontWeight: '600',
    lineHeight: 22,
  },

  // Motivation
  motivationCard: {
    borderRadius: 16,
    padding: 16,
    marginTop: 8,
    marginBottom: 16,
  },
  motivationText: {
    fontSize: 16,
    fontWeight: '600',
    textAlign: 'center',
    lineHeight: 24,
  },

  // Tomorrow Preview
  tomorrowCard: {
    borderRadius: 16,
    padding: 16,
    marginBottom: 16,
    borderWidth: 1,
  },
  tomorrowHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 10,
  },
  tomorrowTitle: {
    fontSize: 15,
    fontWeight: '700',
  },
  tomorrowItems: {
    gap: 4,
  },
  tomorrowItem: {
    fontSize: 13,
    fontWeight: '500',
    lineHeight: 20,
    paddingLeft: 26,
  },

  // Action Buttons
  actionRow: {
    flexDirection: 'row',
    paddingHorizontal: 24,
    gap: 12,
    marginTop: 16,
  },
  shareButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 16,
    paddingHorizontal: 16,
    borderRadius: 16,
    borderWidth: 1.5,
  },
  shareButtonText: {
    fontSize: 14,
    fontWeight: '700',
  },
  closeButtonWrapper: {
    flex: 1,
  },
  closeButton: {
    paddingVertical: 16,
    borderRadius: 16,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 4,
  },
  closeButtonContent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  closeButtonText: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#FFFFFF',
  },
});
