/**
 * Daily & Weekly Missions Service
 * Extra goals beyond the basic check-in to boost engagement
 */

import firestore from '@react-native-firebase/firestore';
import { awardCoins, awardXP } from './gamificationService';
import logger from '../utils/logger';

// ============================================================================
// TYPES
// ============================================================================

export interface Mission {
  id: string;
  title: string;
  description: string;
  icon: string;
  type: 'daily' | 'weekly';
  requirement: number;
  requirementType: MissionRequirementType;
  reward: { xp: number; coins: number };
  progress?: number;
  completed?: boolean;
}

export type MissionRequirementType =
  | 'complete_checkin'          // Complete N check-ins
  | 'perfect_checkin'           // Get 100% on check-in
  | 'use_pomodoro'              // Use pomodoro timer
  | 'complete_all_tasks'        // Complete all tasks in a day
  | 'login_streak'              // Maintain login streak
  | 'earn_coins'                // Earn N coins
  | 'earn_xp'                   // Earn N XP
  | 'complete_specific_category'; // Complete tasks from specific category

// ============================================================================
// MISSION POOLS
// ============================================================================

const DAILY_MISSION_POOL: Omit<Mission, 'progress' | 'completed'>[] = [
  {
    id: 'daily-perfect',
    title: 'Check-in Perfeito',
    description: 'Complete todas as tarefas de hoje',
    icon: '💯',
    type: 'daily',
    requirement: 1,
    requirementType: 'perfect_checkin',
    reward: { xp: 15, coins: 3 },
  },
  {
    id: 'daily-checkin',
    title: 'Presente!',
    description: 'Faça seu check-in diário',
    icon: '📋',
    type: 'daily',
    requirement: 1,
    requirementType: 'complete_checkin',
    reward: { xp: 10, coins: 2 },
  },
  {
    id: 'daily-pomodoro',
    title: 'Foco Total',
    description: 'Complete uma sessão Pomodoro',
    icon: '🍅',
    type: 'daily',
    requirement: 1,
    requirementType: 'use_pomodoro',
    reward: { xp: 20, coins: 3 },
  },
  {
    id: 'daily-all-tasks',
    title: 'Missão Completa',
    description: 'Complete todas as suas tarefas',
    icon: '✅',
    type: 'daily',
    requirement: 1,
    requirementType: 'complete_all_tasks',
    reward: { xp: 25, coins: 5 },
  },
];

const WEEKLY_MISSION_POOL: Omit<Mission, 'progress' | 'completed'>[] = [
  {
    id: 'weekly-streak-5',
    title: 'Semana Forte',
    description: 'Mantenha uma sequência de 5 dias esta semana',
    icon: '🔥',
    type: 'weekly',
    requirement: 5,
    requirementType: 'login_streak',
    reward: { xp: 50, coins: 10 },
  },
  {
    id: 'weekly-perfect-3',
    title: 'Trio Perfeito',
    description: '3 check-ins perfeitos esta semana',
    icon: '⭐',
    type: 'weekly',
    requirement: 3,
    requirementType: 'perfect_checkin',
    reward: { xp: 75, coins: 15 },
  },
  {
    id: 'weekly-checkins-5',
    title: 'Presença Garantida',
    description: 'Faça check-in em 5 dias da semana',
    icon: '📅',
    type: 'weekly',
    requirement: 5,
    requirementType: 'complete_checkin',
    reward: { xp: 60, coins: 12 },
  },
  {
    id: 'weekly-checkins-7',
    title: 'Semana Completa',
    description: 'Faça check-in todos os 7 dias da semana',
    icon: '👑',
    type: 'weekly',
    requirement: 7,
    requirementType: 'complete_checkin',
    reward: { xp: 100, coins: 25 },
  },
  {
    id: 'weekly-coins-20',
    title: 'Poupador',
    description: 'Ganhe 20 moedas esta semana',
    icon: '🪙',
    type: 'weekly',
    requirement: 20,
    requirementType: 'earn_coins',
    reward: { xp: 40, coins: 8 },
  },
];

// ============================================================================
// MISSION GENERATION
// ============================================================================

/**
 * Get the current week identifier (YYYY-WNN).
 */
function getWeekId(): string {
  const now = new Date();
  const start = new Date(now.getFullYear(), 0, 1);
  const weekNum = Math.ceil(
    ((now.getTime() - start.getTime()) / (1000 * 60 * 60 * 24) + start.getDay() + 1) / 7
  );
  return `${now.getFullYear()}-W${String(weekNum).padStart(2, '0')}`;
}

/**
 * Select random missions from pool (non-repeating).
 */
function selectRandom<T>(pool: T[], count: number): T[] {
  const shuffled = [...pool].sort(() => Math.random() - 0.5);
  return shuffled.slice(0, count);
}

/**
 * Get or generate today's daily missions for a user.
 * Generates 2 daily missions per day.
 */
export async function getDailyMissions(userId: string): Promise<Mission[]> {
  try {
    const today = new Date().toISOString().split('T')[0];
    const missionRef = firestore()
      .collection('users')
      .doc(userId)
      .collection('missions')
      .doc(`daily_${today}`);

    const doc = await missionRef.get();

    if (doc.exists()) {
      return doc.data()?.missions || [];
    }

    // Generate new daily missions
    const selected = selectRandom(DAILY_MISSION_POOL, 2);
    const missions: Mission[] = selected.map(m => ({
      ...m,
      progress: 0,
      completed: false,
    }));

    await missionRef.set({
      date: today,
      type: 'daily',
      missions,
      createdAt: new Date(),
    });

    logger.log(`📋 Generated ${missions.length} daily missions for ${userId}`);
    return missions;
  } catch (error) {
    logger.error('Error getting daily missions:', error);
    return [];
  }
}

/**
 * Get or generate this week's weekly missions for a user.
 * Generates 2 weekly missions per week.
 */
export async function getWeeklyMissions(userId: string): Promise<Mission[]> {
  try {
    const weekId = getWeekId();
    const missionRef = firestore()
      .collection('users')
      .doc(userId)
      .collection('missions')
      .doc(`weekly_${weekId}`);

    const doc = await missionRef.get();

    if (doc.exists()) {
      return doc.data()?.missions || [];
    }

    // Generate new weekly missions
    const selected = selectRandom(WEEKLY_MISSION_POOL, 2);
    const missions: Mission[] = selected.map(m => ({
      ...m,
      progress: 0,
      completed: false,
    }));

    await missionRef.set({
      weekId,
      type: 'weekly',
      missions,
      createdAt: new Date(),
    });

    logger.log(`📋 Generated ${missions.length} weekly missions for ${userId}`);
    return missions;
  } catch (error) {
    logger.error('Error getting weekly missions:', error);
    return [];
  }
}

// ============================================================================
// MISSION PROGRESS
// ============================================================================

/**
 * Update mission progress after a relevant action.
 * Called after check-in, pomodoro, etc.
 */
export async function updateMissionProgress(
  userId: string,
  action: MissionRequirementType,
  increment: number = 1
): Promise<{ completedMissions: Mission[] }> {
  const completedMissions: Mission[] = [];

  try {
    const today = new Date().toISOString().split('T')[0];
    const weekId = getWeekId();

    // Update daily missions
    const dailyRef = firestore()
      .collection('users')
      .doc(userId)
      .collection('missions')
      .doc(`daily_${today}`);

    const dailyDoc = await dailyRef.get();
    if (dailyDoc.exists()) {
      const dailyMissions: Mission[] = dailyDoc.data()?.missions || [];
      let updated = false;

      for (const mission of dailyMissions) {
        if (mission.requirementType === action && !mission.completed) {
          mission.progress = (mission.progress || 0) + increment;

          if (mission.progress >= mission.requirement) {
            mission.completed = true;
            completedMissions.push(mission);

            // Award rewards
            await awardXP(userId, mission.reward.xp, `Missão: ${mission.title}`);
            await awardCoins(userId, mission.reward.coins, 'achievement', `Missão: ${mission.title}`);

            logger.log(`✅ Daily mission completed: ${mission.title}`);
          }
          updated = true;
        }
      }

      if (updated) {
        await dailyRef.update({ missions: dailyMissions });
      }
    }

    // Update weekly missions
    const weeklyRef = firestore()
      .collection('users')
      .doc(userId)
      .collection('missions')
      .doc(`weekly_${weekId}`);

    const weeklyDoc = await weeklyRef.get();
    if (weeklyDoc.exists()) {
      const weeklyMissions: Mission[] = weeklyDoc.data()?.missions || [];
      let updated = false;

      for (const mission of weeklyMissions) {
        if (mission.requirementType === action && !mission.completed) {
          mission.progress = (mission.progress || 0) + increment;

          if (mission.progress >= mission.requirement) {
            mission.completed = true;
            completedMissions.push(mission);

            await awardXP(userId, mission.reward.xp, `Missão semanal: ${mission.title}`);
            await awardCoins(userId, mission.reward.coins, 'achievement', `Missão semanal: ${mission.title}`);

            logger.log(`✅ Weekly mission completed: ${mission.title}`);
          }
          updated = true;
        }
      }

      if (updated) {
        await weeklyRef.update({ missions: weeklyMissions });
      }
    }

    return { completedMissions };
  } catch (error) {
    logger.error('Error updating mission progress:', error);
    return { completedMissions: [] };
  }
}

// ============================================================================
// ALL MISSIONS — Combined view
// ============================================================================

/**
 * Get all active missions (daily + weekly) for display.
 */
export async function getAllActiveMissions(userId: string): Promise<{
  daily: Mission[];
  weekly: Mission[];
}> {
  const [daily, weekly] = await Promise.all([
    getDailyMissions(userId),
    getWeeklyMissions(userId),
  ]);

  return { daily, weekly };
}
