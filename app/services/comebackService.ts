/**
 * Comeback / Re-engagement Service
 * Detect lapsed users and offer welcome-back bonuses
 */

import firestore from '@react-native-firebase/firestore';
import { awardCoins, awardXP } from './gamificationService';
import logger from '../utils/logger';

// ============================================================================
// TYPES
// ============================================================================

export interface ComebackBonus {
  type: 'short' | 'medium' | 'long';
  daysAway: number;
  coins: number;
  xp: number;
  title: string;
  message: string;
  emoji: string;
  offerStreakRepair: boolean;
}

// ============================================================================
// COMEBACK TIERS
// ============================================================================

const COMEBACK_TIERS: {
  minDays: number;
  maxDays: number;
  type: ComebackBonus['type'];
  coins: number;
  xp: number;
  title: string;
  message: string;
  emoji: string;
  offerStreakRepair: boolean;
}[] = [
  {
    minDays: 1,
    maxDays: 3,
    type: 'short',
    coins: 5,
    xp: 10,
    title: 'Sentimos sua falta!',
    message: 'Que bom que voce voltou! Aqui vai um presentinho.',
    emoji: '💙',
    offerStreakRepair: true,
  },
  {
    minDays: 4,
    maxDays: 7,
    type: 'medium',
    coins: 15,
    xp: 30,
    title: 'Bem-vindo de volta!',
    message: 'Uma semana sem voce nao e a mesma coisa. Presente especial!',
    emoji: '🎁',
    offerStreakRepair: true,
  },
  {
    minDays: 8,
    maxDays: 14,
    type: 'medium',
    coins: 25,
    xp: 50,
    title: 'A foca estava com saudade!',
    message: 'Ja faz um tempinho... Mas estamos felizes que voltou!',
    emoji: '🦭',
    offerStreakRepair: false,
  },
  {
    minDays: 15,
    maxDays: 30,
    type: 'long',
    coins: 50,
    xp: 100,
    title: 'Que surpresa boa!',
    message: 'Pensamos em voce todos os dias. Bonus mega especial!',
    emoji: '🌟',
    offerStreakRepair: false,
  },
  {
    minDays: 31,
    maxDays: 9999,
    type: 'long',
    coins: 75,
    xp: 150,
    title: 'Voce voltou! Incrivel!',
    message: 'Novo comeco, novas conquistas. Presente lendario de boas-vindas!',
    emoji: '👑',
    offerStreakRepair: false,
  },
];

// ============================================================================
// DETECTION & BONUS
// ============================================================================

/**
 * Check if user qualifies for a comeback bonus.
 * Should be called on app launch / login.
 */
export async function checkComebackBonus(userId: string): Promise<ComebackBonus | null> {
  try {
    const userRef = firestore().collection('users').doc(userId);
    const userDoc = await userRef.get();
    const data = userDoc.data();

    if (!data) return null;

    // Don't give comeback bonus if they already got one today
    const today = new Date().toISOString().split('T')[0];
    if (data.lastComebackDate === today) return null;

    // Calculate days since last check-in
    const lastCheckIn = data.lastCheckIn || data.lastLogin;
    if (!lastCheckIn) return null;

    const lastDate = typeof lastCheckIn === 'string'
      ? new Date(lastCheckIn)
      : lastCheckIn.toDate?.() || new Date(lastCheckIn);

    const now = new Date();
    const diffMs = now.getTime() - lastDate.getTime();
    const daysAway = Math.floor(diffMs / (1000 * 60 * 60 * 24));

    // Must be away at least 1 day to qualify
    if (daysAway < 1) return null;

    // Find matching tier
    const tier = COMEBACK_TIERS.find(t => daysAway >= t.minDays && daysAway <= t.maxDays);
    if (!tier) return null;

    return {
      type: tier.type,
      daysAway,
      coins: tier.coins,
      xp: tier.xp,
      title: tier.title,
      message: tier.message,
      emoji: tier.emoji,
      offerStreakRepair: tier.offerStreakRepair,
    };
  } catch (error) {
    logger.error('Error checking comeback bonus:', error);
    return null;
  }
}

/**
 * Claim the comeback bonus. Awards coins + XP and marks as claimed.
 */
export async function claimComebackBonus(userId: string, bonus: ComebackBonus): Promise<void> {
  try {
    const today = new Date().toISOString().split('T')[0];

    await awardXP(userId, bonus.xp, 'Bonus de volta!');
    await awardCoins(userId, bonus.coins, 'comeback', 'Bonus de retorno');

    await firestore().collection('users').doc(userId).update({
      lastComebackDate: today,
      comebackCount: firestore.FieldValue.increment(1),
    });

    logger.log(`🎁 Comeback bonus claimed: ${bonus.coins} coins, ${bonus.xp} XP (${bonus.daysAway} days away)`);
  } catch (error) {
    logger.error('Error claiming comeback bonus:', error);
  }
}

/**
 * Get comeback statistics for a user.
 */
export async function getComebackStats(userId: string): Promise<{
  comebackCount: number;
  lastComebackDate: string | null;
}> {
  try {
    const userDoc = await firestore().collection('users').doc(userId).get();
    const data = userDoc.data();
    return {
      comebackCount: data?.comebackCount || 0,
      lastComebackDate: data?.lastComebackDate || null,
    };
  } catch {
    return { comebackCount: 0, lastComebackDate: null };
  }
}
