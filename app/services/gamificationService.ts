/**
 * Gamification Service
 * Central hub for all gamification mechanics
 * Handles coins, XP, achievements, power-ups, and rewards
 */

import firestore from '@react-native-firebase/firestore';
import { auth } from '../firebaseConfig';
import { cachedFirestoreRead, invalidateFirestoreCache } from '../dataManager';
import logger from '../utils/logger';
import {
  Achievement,
  AchievementCategory,
  CoinReward,
  CoinTransaction,
  CoinTransactionType,
  DAILY_LOGIN_REWARDS,
  LEVEL_THRESHOLDS,
  POWER_UPS,
  PowerUpDefinition,
  RewardBundle,
  UserGamificationProfile,
  UserPowerUp,
} from '../types/gamification';

// ============================================================================
// COINS SYSTEM
// ============================================================================

/**
 * Award coins to user and log transaction
 */
export async function awardCoins(
  userId: string,
  amount: number,
  type: CoinTransactionType,
  reason: string,
  metadata?: Record<string, any>
): Promise<void> {
  try {
    const userRef = firestore().collection('users').doc(userId);

    // Update user's coin balance
    await userRef.update({
      coins: firestore.FieldValue.increment(amount),
      coinsLifetime: firestore.FieldValue.increment(amount),
    });

    // Log transaction (only include metadata if it's defined and not empty)
    const transaction: Omit<CoinTransaction, 'id'> = {
      userId,
      amount,
      type,
      reason,
      timestamp: new Date(),
    };

    // Only add metadata if it's defined and has values
    if (metadata && Object.keys(metadata).length > 0) {
      transaction.metadata = metadata;
    }

    await firestore()
      .collection('coinTransactions')
      .add(transaction);

    invalidateFirestoreCache(`coinBalance:${userId}`);
    logger.log(`💰 Awarded ${amount} coins to ${userId}: ${reason}`);
  } catch (error) {
    logger.error('Error awarding coins:', error);
    throw error;
  }
}

/**
 * Spend coins (returns false if insufficient balance)
 */
export async function spendCoins(
  userId: string,
  amount: number,
  type: CoinTransactionType,
  reason: string
): Promise<boolean> {
  try {
    const userRef = firestore().collection('users').doc(userId);
    const userDoc = await userRef.get();
    const currentCoins = userDoc.data()?.coins || 0;

    if (currentCoins < amount) {
      logger.log(`❌ Insufficient coins: has ${currentCoins}, needs ${amount}`);
      return false;
    }

    // Deduct coins
    await userRef.update({
      coins: firestore.FieldValue.increment(-amount),
      coinsSpent: firestore.FieldValue.increment(amount),
    });

    // Log transaction
    const transaction: Omit<CoinTransaction, 'id'> = {
      userId,
      amount: -amount,
      type,
      reason,
      timestamp: new Date(),
    };

    await firestore()
      .collection('coinTransactions')
      .add(transaction);

    invalidateFirestoreCache(`coinBalance:${userId}`);
    logger.log(`💸 Spent ${amount} coins for ${userId}: ${reason}`);
    return true;
  } catch (error) {
    logger.error('Error spending coins:', error);
    throw error;
  }
}

/**
 * Get user's current coin balance
 */
export function getCoinBalance(userId: string): Promise<number> {
  return cachedFirestoreRead(`coinBalance:${userId}`, async () => {
    try {
      const userDoc = await firestore()
        .collection('users')
        .doc(userId)
        .get();

      return userDoc.data()?.coins || 0;
    } catch (error) {
      logger.error('Error getting coin balance:', error);
      return 0;
    }
  }, 15_000);
}

/**
 * Calculate coin rewards for check-in
 */
export function calculateCheckInCoins(
  completedTasks: number,
  totalTasks: number,
  currentStreak: number
): CoinReward[] {
  const rewards: CoinReward[] = [];
  const percentage = totalTasks > 0 ? (completedTasks / totalTasks) * 100 : 0;

  // Bônus de check-in perfeito
  if (percentage === 100) {
    rewards.push({
      amount: 5,
      reason: 'Check-in perfeito! 🎯',
      type: 'check_in_perfect',
    });
  } else if (completedTasks > 0) {
    // Check-in parcial (1-2 moedas baseado na porcentagem)
    const partialCoins = Math.ceil(percentage / 50);
    rewards.push({
      amount: partialCoins,
      reason: `Check-in completado (${Math.round(percentage)}%)`,
      type: 'check_in_partial',
    });
  }

  // Bônus de marco de sequência
  if (currentStreak === 3) {
    rewards.push({
      amount: 10,
      reason: 'Sequência de 3 dias! 🔥',
      type: 'streak_milestone',
    });
  } else if (currentStreak === 7) {
    rewards.push({
      amount: 25,
      reason: 'Sequência de 7 dias! 🔥🔥',
      type: 'streak_milestone',
    });
  } else if (currentStreak === 30) {
    rewards.push({
      amount: 100,
      reason: 'Sequência de 30 dias! 💎🔥',
      type: 'streak_milestone',
    });
  } else if (currentStreak === 100) {
    rewards.push({
      amount: 250,
      reason: 'Sequência de 100 dias! ⚡🔥',
      type: 'streak_milestone',
    });
  } else if (currentStreak === 365) {
    rewards.push({
      amount: 500,
      reason: 'SEQUÊNCIA DE 1 ANO! 👑🔥',
      type: 'streak_milestone',
    });
  }

  return rewards;
}

/**
 * Calculate bonus XP for streak milestones (per plan spec)
 */
export function calculateStreakBonusXP(currentStreak: number): number {
  if (currentStreak === 3) return 30;
  if (currentStreak === 7) return 100;
  if (currentStreak === 30) return 500;
  if (currentStreak === 100) return 1000;
  if (currentStreak === 365) return 2000;
  return 0;
}

// ============================================================================
// XP & LEVELS
// ============================================================================

/**
 * Calculate user's level from XP
 */
export function calculateLevel(xp: number): { level: number; xpToNext: number; progress: number } {
  let level = 1;
  let xpToNext = 100;
  let progress = 0;

  for (let i = LEVEL_THRESHOLDS.length - 1; i >= 0; i--) {
    const threshold = LEVEL_THRESHOLDS[i];
    if (xp >= threshold.xpRequired) {
      level = threshold.level;
      const nextThreshold = LEVEL_THRESHOLDS[i + 1];

      if (nextThreshold) {
        xpToNext = nextThreshold.xpRequired - xp;
        const levelXPRange = nextThreshold.xpRequired - threshold.xpRequired;
        const currentLevelXP = xp - threshold.xpRequired;
        progress = (currentLevelXP / levelXPRange) * 100;
      } else {
        // Max level
        xpToNext = 0;
        progress = 100;
      }
      break;
    }
  }

  return { level, xpToNext, progress };
}

/**
 * Award XP and check for level up
 */
export async function awardXP(
  userId: string,
  amount: number,
  reason: string
): Promise<{ leveledUp: boolean; newLevel: number; reward?: any }> {
  try {
    const userRef = firestore().collection('users').doc(userId);
    const userDoc = await userRef.get();
    const currentXP = userDoc.data()?.points || 0;
    const oldLevel = calculateLevel(currentXP).level;

    // Add XP
    const newXP = currentXP + amount;
    const { level: newLevel, xpToNext } = calculateLevel(newXP);

    await userRef.update({
      points: newXP,
    });

    logger.log(`⭐ Awarded ${amount} XP to ${userId}: ${reason}`);

    // Check for level up
    if (newLevel > oldLevel) {
      logger.log(`🎉 LEVEL UP! ${oldLevel} → ${newLevel}`);

      // Get level reward
      const levelDef = LEVEL_THRESHOLDS.find(l => l.level === newLevel);
      const reward = levelDef?.reward;

      // Award level-up rewards
      if (reward) {
        if (reward.coins) {
          await awardCoins(userId, reward.coins, 'admin_grant', `Level ${newLevel} bonus`);
        }
        if (reward.skinUnlock) {
          await unlockSkin(userId, reward.skinUnlock);
        }
      }

      return {
        leveledUp: true,
        newLevel,
        reward,
      };
    }

    return {
      leveledUp: false,
      newLevel: oldLevel,
    };
  } catch (error) {
    logger.error('Error awarding XP:', error);
    throw error;
  }
}

// ============================================================================
// POWER-UPS
// ============================================================================

/**
 * Purchase a power-up
 */
export async function purchasePowerUp(
  userId: string,
  powerUpId: string
): Promise<{ success: boolean; message: string }> {
  try {
    const powerUp = POWER_UPS[powerUpId];
    if (!powerUp) {
      return { success: false, message: 'Power-up não encontrado' };
    }

    const userRef = firestore().collection('users').doc(userId);
    const userDoc = await userRef.get();
    const userData = userDoc.data();

    // Verificar quantidade atual
    const powerUps: UserPowerUp[] = userData?.powerUps || [];
    const existing = powerUps.find(p => p.powerUpId === powerUpId);
    const currentQuantity = existing?.quantity || 0;

    if (currentQuantity >= powerUp.maxQuantity) {
      return {
        success: false,
        message: `Você já tem o máximo (${powerUp.maxQuantity}) deste power-up`,
      };
    }

    // Verificar moedas
    const currentCoins = userData?.coins || 0;
    if (currentCoins < powerUp.cost) {
      return {
        success: false,
        message: `Moedas insuficientes. Você tem ${currentCoins}, precisa de ${powerUp.cost}`,
      };
    }

    // Gastar moedas
    const spent = await spendCoins(userId, powerUp.cost, 'power_up_purchase', `Comprou ${powerUp.name}`);
    if (!spent) {
      return { success: false, message: 'Falha na compra' };
    }

    // Adicionar power-up
    if (existing) {
      existing.quantity += 1;
    } else {
      powerUps.push({
        powerUpId,
        quantity: 1,
      });
    }

    await userRef.update({ powerUps });

    logger.log(`✅ Comprou ${powerUp.name} para ${userId}`);
    return {
      success: true,
      message: `${powerUp.name} comprado com sucesso!`,
    };
  } catch (error) {
    logger.error('Erro ao comprar power-up:', error);
    return { success: false, message: 'Ocorreu um erro' };
  }
}

/**
 * Use a power-up
 */
export async function usePowerUp(
  userId: string,
  powerUpId: string
): Promise<{ success: boolean; message: string }> {
  try {
    const userRef = firestore().collection('users').doc(userId);
    const userDoc = await userRef.get();
    const powerUps: UserPowerUp[] = userDoc.data()?.powerUps || [];

    const powerUp = powerUps.find(p => p.powerUpId === powerUpId);
    if (!powerUp || powerUp.quantity <= 0) {
      return { success: false, message: 'Você não tem este power-up' };
    }

    // Decrementar quantidade
    powerUp.quantity -= 1;
    powerUp.lastUsed = new Date();

    // Remover se quantidade é 0
    const updatedPowerUps = powerUps.filter(p => p.quantity > 0);

    await userRef.update({ powerUps: updatedPowerUps });

    logger.log(`⚡ Usou power-up ${powerUpId} para ${userId}`);
    return { success: true, message: 'Power-up ativado!' };
  } catch (error) {
    logger.error('Erro ao usar power-up:', error);
    return { success: false, message: 'Falha ao usar power-up' };
  }
}

// ============================================================================
// COACH SKINS
// ============================================================================

/**
 * Unlock a coach skin
 */
export async function unlockSkin(userId: string, skinId: string): Promise<void> {
  try {
    const userRef = firestore().collection('users').doc(userId);
    const userDoc = await userRef.get();
    const unlockedSkins: string[] = userDoc.data()?.unlockedSkins || [];

    if (!unlockedSkins.includes(skinId)) {
      unlockedSkins.push(skinId);
      await userRef.update({ unlockedSkins });
      logger.log(`🎨 Unlocked skin ${skinId} for ${userId}`);
    }
  } catch (error) {
    logger.error('Error unlocking skin:', error);
  }
}

// ============================================================================
// DAILY LOGIN REWARDS
// ============================================================================

/**
 * Enhanced daily login reward result with calendar data
 */
export interface DailyLoginResult {
  reward: CoinReward;
  dayInCycle: number;      // 1-7
  loginStreak: number;     // Total consecutive days
  comboMultiplier: number; // 1x, 2x, etc. for completed cycles
}

/**
 * Check and award daily login reward with combo system
 * Every completed 7-day cycle gives a bonus multiplier
 */
export async function checkDailyLoginReward(userId: string): Promise<DailyLoginResult | null> {
  try {
    const userRef = firestore().collection('users').doc(userId);
    const userDoc = await userRef.get();
    const userData = userDoc.data();

    const today = new Date().toISOString().split('T')[0];
    const lastLogin = userData?.lastLoginDate;
    const loginStreak = userData?.loginStreak || 0;

    // Already logged in today
    if (lastLogin === today) {
      return null;
    }

    // Calculate new login streak
    const yesterday = new Date();
    yesterday.setDate(yesterday.getDate() - 1);
    const yesterdayStr = yesterday.toISOString().split('T')[0];

    let newStreak = 1;
    if (lastLogin === yesterdayStr) {
      // Continuing streak
      newStreak = loginStreak + 1;
    }

    // Get reward for current day in cycle (1-7)
    const dayInCycle = ((newStreak - 1) % 7) + 1;
    const reward = DAILY_LOGIN_REWARDS[dayInCycle - 1];

    // Safety check: ensure reward exists and has valid coins value
    if (!reward || typeof reward.coins !== 'number') {
      logger.log('⚠️ Recompensa de login não encontrada para dia:', dayInCycle);
      await userRef.update({
        lastLoginDate: today,
        loginStreak: newStreak,
      });
      return null;
    }

    // Combo system: completed cycles give bonus coins
    const completedCycles = Math.floor((newStreak - 1) / 7);
    const comboMultiplier = 1 + completedCycles * 0.5; // 1x, 1.5x, 2x, 2.5x...
    const baseCoins = reward.coins || 0;
    const coinsToAward = Math.round(baseCoins * comboMultiplier);

    // Award coins (only if > 0)
    if (coinsToAward > 0) {
      const comboLabel = comboMultiplier > 1 ? ` (combo x${comboMultiplier})` : '';
      await awardCoins(userId, coinsToAward, 'daily_login', `Dia ${dayInCycle} login${comboLabel}`);
    }

    // Cycle completion bonus: extra 5 coins when completing day 7
    if (dayInCycle === 7) {
      const cycleBonus = 5 * (completedCycles + 1);
      await awardCoins(userId, cycleBonus, 'daily_login', `Bonus ciclo completo #${completedCycles + 1}!`);
      logger.log(`🎊 Cycle ${completedCycles + 1} complete! Bonus: +${cycleBonus} coins`);
    }

    // Update login data
    await userRef.update({
      lastLoginDate: today,
      loginStreak: newStreak,
    });

    logger.log(`🎁 Login diario (Dia ${dayInCycle}, streak ${newStreak}): ${coinsToAward} moedas`);

    return {
      reward: {
        amount: coinsToAward,
        reason: reward.bonus || `Bonus de login - Dia ${dayInCycle}`,
        type: 'daily_login',
      },
      dayInCycle,
      loginStreak: newStreak,
      comboMultiplier,
    };
  } catch (error) {
    logger.error('Erro ao verificar recompensa de login diário:', error);
    return null;
  }
}

// ============================================================================
// ACHIEVEMENTS (Basic - Phase 1.3 will expand)
// ============================================================================

/**
 * Check and unlock achievements based on user stats
 * Full implementation with 30+ achievements
 */
export async function checkAchievements(userId: string): Promise<string[]> {
  try {
    const { ACHIEVEMENTS } = await import('../data/achievements');

    const userRef = firestore().collection('users').doc(userId);
    const userDoc = await userRef.get();
    const userData = userDoc.data();

    const unlockedAchievements: string[] = userData?.unlockedAchievements || [];
    const newUnlocks: string[] = [];

    // User stats
    const streak = userData?.currentStreak || 0;
    const totalCheckIns = userData?.totalCheckIns || 0;
    const perfectDays = userData?.perfectDays || 0;
    const currentLevel = calculateLevel(userData?.points || 0).level;
    const coinsLifetime = userData?.coinsLifetime || 0;
    const taskStreaks: Record<string, number> = userData?.taskStreaks || {};
    const friendsCount = userData?.friendsCount || 0;
    const sharesCount = userData?.sharesCount || 0;
    const leagueTier = userData?.leagueTier || 0;
    const leagueSeasonsPlayed = userData?.leagueSeasonsPlayed || 0;
    const bestLeaguePosition = userData?.bestLeaguePosition || 999;
    const purchaseCount = userData?.purchaseCount || 0;

    // Task ID mapping for task-specific achievements
    const taskIdMap: Record<string, string[]> = {
      'gym-rat': ['gym', 'exercise'],
      'bookworm': ['reading'],
      'zen-master': ['meditation'],
      'hydration-hero': ['drink_water'],
      'chef-mode': ['cook'],
      'study-beast': ['study'],
    };

    // Check each achievement
    for (const [id, achievement] of Object.entries(ACHIEVEMENTS)) {
      // Skip if already unlocked
      if (unlockedAchievements.includes(id)) {
        continue;
      }

      let shouldUnlock = false;

      switch (achievement.requirementType) {
        case 'streak_days':
          shouldUnlock = streak >= achievement.requirement;
          break;

        case 'total_checkins':
          shouldUnlock = totalCheckIns >= achievement.requirement;
          break;

        case 'perfect_checkins':
          shouldUnlock = perfectDays >= achievement.requirement;
          break;

        case 'task_specific_streak': {
          const taskIds = taskIdMap[id] || [];
          const maxStreak = taskIds.reduce(
            (max, tid) => Math.max(max, taskStreaks[tid] || 0),
            0
          );
          shouldUnlock = maxStreak >= achievement.requirement;
          break;
        }

        case 'special_condition':
          // Level-based
          if (id === 'xp-master') {
            shouldUnlock = currentLevel >= 25;
          } else if (id === 'legendary-status') {
            shouldUnlock = currentLevel >= 50;
          }
          // Coins
          else if (id === 'coin-collector') {
            shouldUnlock = coinsLifetime >= 1000;
          }
          // Purchases
          else if (id === 'power-shopper') {
            shouldUnlock = purchaseCount >= 5;
          }
          // Social
          else if (id === 'team-player' || id === 'social-butterfly') {
            shouldUnlock = friendsCount >= achievement.requirement;
          } else if (id === 'cheerleader') {
            shouldUnlock = sharesCount >= 10;
          }
          // League
          else if (id === 'league-champion') {
            shouldUnlock = leagueTier >= 4; // Diamond
          } else if (id === 'league-player') {
            shouldUnlock = leagueSeasonsPlayed >= 4;
          } else if (id === 'podium-finish') {
            shouldUnlock = bestLeaguePosition <= 3;
          }
          break;
      }

      if (shouldUnlock) {
        newUnlocks.push(id);
      }
    }

    // Save new achievements and award rewards
    if (newUnlocks.length > 0) {
      await userRef.update({
        unlockedAchievements: firestore.FieldValue.arrayUnion(...newUnlocks),
      });

      // Award XP and coins for each achievement
      for (const achievementId of newUnlocks) {
        const achievement = ACHIEVEMENTS[achievementId];
        if (achievement) {
          if (achievement.reward.coins > 0) {
            await awardCoins(
              userId,
              achievement.reward.coins,
              'achievement',
              `${achievement.name} unlocked!`
            );
          }
          if (achievement.reward.xp > 0) {
            await awardXP(userId, achievement.reward.xp, `${achievement.name} unlocked!`);
          }
          logger.log(`🏆 Unlocked: ${achievement.name} (${achievement.rarity})`);
        }
      }

      logger.log(`🏆 Total new achievements: ${newUnlocks.length}`);
    }

    return newUnlocks;
  } catch (error) {
    logger.error('Error checking achievements:', error);
    return [];
  }
}

// ============================================================================
// INITIALIZATION
// ============================================================================

/**
 * Initialize gamification profile for new user
 */
export async function initializeGamificationProfile(userId: string): Promise<void> {
  try {
    const userRef = firestore().collection('users').doc(userId);

    await userRef.set({
      // Coins (NEW)
      coins: 0,
      coinsLifetime: 0,
      coinsSpent: 0,

      // XP & Level
      points: 0,
      level: 1,

      // Streaks
      currentStreak: 0,
      longestStreak: 0,
      taskStreaks: {},

      // Stats
      totalCheckIns: 0,
      perfectDays: 0,

      // Power-ups
      powerUps: [],

      // Achievements
      unlockedAchievements: [],

      // Skins
      unlockedSkins: ['default'],
      currentSkin: 'default',

      // Login
      lastLoginDate: new Date().toISOString().split('T')[0],
      loginStreak: 1,
    }, { merge: true });

    // Award welcome bonus
    await awardCoins(userId, 10, 'admin_grant', 'Welcome bonus! 🎉');

    logger.log(`✅ Initialized gamification profile for ${userId}`);
  } catch (error) {
    logger.error('Error initializing gamification profile:', error);
  }
}
