/**
 * Mystery Box Service
 * Loot box mechanic with rarity-based drop rates
 * Earned through milestones, achievements, and special events
 */

import firestore from '@react-native-firebase/firestore';
import { BoxReward, MYSTERY_BOX_DROP_RATES, MysteryBox } from '../types/gamification';
import { awardCoins, awardXP } from './gamificationService';
import logger from '../utils/logger';

// ============================================================================
// BOX CONTENTS BY RARITY
// ============================================================================

const BOX_CONTENTS: Record<string, BoxReward[][]> = {
  common: [
    [{ type: 'coins', quantity: 5 }],
    [{ type: 'coins', quantity: 8 }],
    [{ type: 'coins', quantity: 3 }, { type: 'xp', quantity: 10 }],
    [{ type: 'xp', quantity: 20 }],
    [{ type: 'xp', quantity: 15 }],
  ],
  rare: [
    [{ type: 'coins', quantity: 15 }],
    [{ type: 'coins', quantity: 10 }, { type: 'xp', quantity: 30 }],
    [{ type: 'xp', quantity: 50 }],
    [{ type: 'coins', quantity: 20 }],
    [{ type: 'powerup', quantity: 1, itemId: 'motivation-boost' }],
  ],
  epic: [
    [{ type: 'coins', quantity: 50 }],
    [{ type: 'coins', quantity: 30 }, { type: 'xp', quantity: 100 }],
    [{ type: 'powerup', quantity: 1, itemId: 'double-xp' }],
    [{ type: 'powerup', quantity: 1, itemId: 'streak-freeze' }],
    [{ type: 'xp', quantity: 150 }],
  ],
  legendary: [
    [{ type: 'coins', quantity: 100 }, { type: 'xp', quantity: 200 }],
    [{ type: 'powerup', quantity: 1, itemId: 'streak-freeze' }, { type: 'coins', quantity: 50 }],
    [{ type: 'powerup', quantity: 1, itemId: 'time-travel' }, { type: 'xp', quantity: 100 }],
    [{ type: 'coins', quantity: 150 }],
    [{ type: 'xp', quantity: 300 }, { type: 'coins', quantity: 75 }],
  ],
};

// ============================================================================
// BOX GENERATION
// ============================================================================

/**
 * Determine rarity based on weighted random roll.
 */
function rollRarity(): MysteryBox['rarity'] {
  const roll = Math.random();
  let cumulative = 0;

  const entries = Object.entries(MYSTERY_BOX_DROP_RATES) as [MysteryBox['rarity'], number][];
  for (const [rarity, rate] of entries) {
    cumulative += rate;
    if (roll <= cumulative) return rarity;
  }

  return 'common'; // Fallback
}

/**
 * Generate a mystery box with random contents based on rarity.
 */
export function generateMysteryBox(): MysteryBox {
  const rarity = rollRarity();
  const possibleContents = BOX_CONTENTS[rarity];
  const contents = possibleContents[Math.floor(Math.random() * possibleContents.length)];

  return {
    id: `box_${Date.now()}_${Math.random().toString(36).substr(2, 6)}`,
    rarity,
    contents,
  };
}

// ============================================================================
// BOX OPENING
// ============================================================================

/**
 * Open a mystery box and award its contents to the user.
 */
export async function openMysteryBox(
  userId: string,
  box: MysteryBox
): Promise<{
  success: boolean;
  rewards: { type: string; amount: number; label: string }[];
}> {
  try {
    const rewards: { type: string; amount: number; label: string }[] = [];

    for (const reward of box.contents) {
      switch (reward.type) {
        case 'coins':
          await awardCoins(userId, reward.quantity, 'mystery_box', `Caixa Misteriosa (${box.rarity})`);
          rewards.push({ type: 'coins', amount: reward.quantity, label: `${reward.quantity} Moedas` });
          break;

        case 'xp':
          await awardXP(userId, reward.quantity, `Mystery Box (${box.rarity})`);
          rewards.push({ type: 'xp', amount: reward.quantity, label: `${reward.quantity} XP` });
          break;

        case 'powerup':
          if (reward.itemId) {
            const userRef = firestore().collection('users').doc(userId);
            const userDoc = await userRef.get();
            const powerUps = userDoc.data()?.powerUps || [];
            const existing = powerUps.find((p: any) => p.powerUpId === reward.itemId);

            if (existing) {
              existing.quantity += reward.quantity;
            } else {
              powerUps.push({ powerUpId: reward.itemId, quantity: reward.quantity });
            }

            await userRef.update({ powerUps });
            rewards.push({
              type: 'powerup',
              amount: reward.quantity,
              label: `${reward.quantity}x Power-Up`,
            });
          }
          break;
      }
    }

    // Log the box opening
    await firestore().collection('mysteryBoxLogs').add({
      userId,
      boxId: box.id,
      rarity: box.rarity,
      contents: box.contents,
      openedAt: new Date(),
    });

    logger.log(`📦 Mystery box opened (${box.rarity}):`, rewards);

    return { success: true, rewards };
  } catch (error) {
    logger.error('Error opening mystery box:', error);
    return { success: false, rewards: [] };
  }
}

// ============================================================================
// BOX INVENTORY
// ============================================================================

/**
 * Award a mystery box to the user (add to inventory).
 */
export async function awardMysteryBox(
  userId: string,
  reason: string
): Promise<MysteryBox> {
  const box = generateMysteryBox();

  try {
    const userRef = firestore().collection('users').doc(userId);
    await userRef.update({
      mysteryBoxes: firestore.FieldValue.arrayUnion({
        ...box,
        awardedAt: new Date().toISOString(),
        reason,
        opened: false,
      }),
    });

    logger.log(`📦 Mystery box awarded to ${userId}: ${box.rarity} (${reason})`);
  } catch (error) {
    logger.error('Error awarding mystery box:', error);
  }

  return box;
}

/**
 * Get user's unopened mystery boxes.
 */
export async function getUnopenedBoxes(userId: string): Promise<any[]> {
  try {
    const userDoc = await firestore().collection('users').doc(userId).get();
    const boxes = userDoc.data()?.mysteryBoxes || [];
    return boxes.filter((b: any) => !b.opened);
  } catch (error) {
    logger.error('Error getting mystery boxes:', error);
    return [];
  }
}

/**
 * Mark a mystery box as opened in inventory.
 */
export async function markBoxOpened(userId: string, boxId: string): Promise<void> {
  try {
    const userRef = firestore().collection('users').doc(userId);
    const userDoc = await userRef.get();
    const boxes = userDoc.data()?.mysteryBoxes || [];

    const updatedBoxes = boxes.map((b: any) =>
      b.id === boxId ? { ...b, opened: true, openedAt: new Date().toISOString() } : b
    );

    await userRef.update({ mysteryBoxes: updatedBoxes });
  } catch (error) {
    logger.error('Error marking box opened:', error);
  }
}

// ============================================================================
// MILESTONE TRIGGERS — When to award mystery boxes
// ============================================================================

/**
 * Check if user earned a mystery box from milestones.
 * Called after check-in completion.
 */
export async function checkMysteryBoxMilestones(
  userId: string,
  totalCheckIns: number,
  currentStreak: number,
  perfectDays: number
): Promise<MysteryBox | null> {
  // Award mystery boxes at specific milestones
  const milestones = [
    { type: 'checkins', values: [10, 25, 50, 100, 200, 365], current: totalCheckIns },
    { type: 'streak', values: [7, 14, 30, 60, 100], current: currentStreak },
    { type: 'perfect', values: [5, 15, 30, 50, 100], current: perfectDays },
  ];

  for (const milestone of milestones) {
    if (milestone.values.includes(milestone.current)) {
      const reason = `${milestone.type === 'checkins' ? 'Check-in' : milestone.type === 'streak' ? 'Sequência' : 'Dia perfeito'} #${milestone.current}`;
      const box = await awardMysteryBox(userId, reason);
      return box;
    }
  }

  return null;
}
