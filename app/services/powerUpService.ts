/**
 * Power-Up Activation Service
 * Handles activation logic for all 6 power-ups
 */

import firestore from '@react-native-firebase/firestore';
import { auth } from '../firebaseConfig';
import { POWER_UPS, UserPowerUp } from '../types/gamification';
import { usePowerUp } from './gamificationService';
import logger from '../utils/logger';

// ============================================================================
// STREAK FREEZE — Auto-protects streak when user misses a day
// ============================================================================

/**
 * Check if user has a streak freeze and auto-apply it if they missed yesterday.
 * Called on app launch / daily login check.
 * Returns true if a freeze was consumed.
 */
export async function checkAndApplyStreakFreeze(userId: string): Promise<{
  applied: boolean;
  message?: string;
}> {
  try {
    const userRef = firestore().collection('users').doc(userId);
    const userDoc = await userRef.get();
    const data = userDoc.data();
    if (!data) return { applied: false };

    const today = new Date();
    const todayStr = today.toISOString().split('T')[0];
    const yesterday = new Date(today);
    yesterday.setDate(yesterday.getDate() - 1);
    const yesterdayStr = yesterday.toISOString().split('T')[0];

    // Check if user already checked in today or yesterday
    const lastCheckIn = data.lastCheckIn
      ? new Date(data.lastCheckIn).toISOString().split('T')[0]
      : null;

    if (lastCheckIn === todayStr || lastCheckIn === yesterdayStr) {
      return { applied: false }; // No freeze needed
    }

    // User missed yesterday — check if they have a streak freeze
    const powerUps: UserPowerUp[] = data.powerUps || [];
    const freezePowerUp = powerUps.find(p => p.powerUpId === 'streakFreeze' || p.powerUpId === 'streak-freeze');

    if (!freezePowerUp || freezePowerUp.quantity <= 0) {
      return { applied: false }; // No freeze available
    }

    if (data.currentStreak <= 0) {
      return { applied: false }; // No streak to protect
    }

    // Consume the freeze
    const result = await usePowerUp(userId, freezePowerUp.powerUpId);
    if (!result.success) return { applied: false };

    // Record that a freeze was used today
    await userRef.update({
      lastStreakFreezeUsed: todayStr,
    });

    logger.log(`❄️ Streak Freeze applied for ${userId}! Streak preserved at ${data.currentStreak}`);

    return {
      applied: true,
      message: `Congelar Sequência ativado automaticamente! Sua sequência de ${data.currentStreak} dias foi protegida.`,
    };
  } catch (error) {
    logger.error('Error applying streak freeze:', error);
    return { applied: false };
  }
}

// ============================================================================
// STREAK REPAIR — Recover a broken streak within 24h
// ============================================================================

/**
 * Check if user can repair their streak (broken within last 24h).
 */
export async function canRepairStreak(userId: string): Promise<{
  canRepair: boolean;
  previousStreak: number;
  hoursLeft: number;
}> {
  try {
    const userRef = firestore().collection('users').doc(userId);
    const userDoc = await userRef.get();
    const data = userDoc.data();
    if (!data) return { canRepair: false, previousStreak: 0, hoursLeft: 0 };

    const lastCheckIn = data.lastCheckIn ? new Date(data.lastCheckIn) : null;
    if (!lastCheckIn) return { canRepair: false, previousStreak: 0, hoursLeft: 0 };

    const now = new Date();
    const hoursSinceLastCheckIn = (now.getTime() - lastCheckIn.getTime()) / (1000 * 60 * 60);

    // Can only repair within 48h (missed 1 day = 24-48h gap)
    if (hoursSinceLastCheckIn < 24 || hoursSinceLastCheckIn > 48) {
      return { canRepair: false, previousStreak: 0, hoursLeft: 0 };
    }

    // Check cooldown (once per week)
    const lastRepair = data.lastStreakRepairUsed;
    if (lastRepair) {
      const daysSinceRepair = (now.getTime() - new Date(lastRepair).getTime()) / (1000 * 60 * 60 * 24);
      if (daysSinceRepair < 7) {
        return { canRepair: false, previousStreak: 0, hoursLeft: 0 };
      }
    }

    // Check if user has the power-up
    const powerUps: UserPowerUp[] = data.powerUps || [];
    const repairPowerUp = powerUps.find(p => p.powerUpId === 'streakRepair' || p.powerUpId === 'streak-repair');

    if (!repairPowerUp || repairPowerUp.quantity <= 0) {
      return { canRepair: false, previousStreak: 0, hoursLeft: 0 };
    }

    const hoursLeft = Math.max(0, 48 - hoursSinceLastCheckIn);
    return {
      canRepair: true,
      previousStreak: data.longestStreak || data.currentStreak || 0,
      hoursLeft: Math.ceil(hoursLeft),
    };
  } catch (error) {
    logger.error('Error checking streak repair:', error);
    return { canRepair: false, previousStreak: 0, hoursLeft: 0 };
  }
}

/**
 * Execute streak repair — restore the broken streak.
 */
export async function repairStreak(userId: string): Promise<{
  success: boolean;
  message: string;
  restoredStreak?: number;
}> {
  try {
    const { canRepair, previousStreak } = await canRepairStreak(userId);
    if (!canRepair) {
      return { success: false, message: 'Não é possível reparar a sequência agora.' };
    }

    // Consume the power-up
    const powerUpResult = await usePowerUp(userId, 'streak-repair');
    if (!powerUpResult.success) {
      // Try alternate key
      const altResult = await usePowerUp(userId, 'streakRepair');
      if (!altResult.success) {
        return { success: false, message: 'Falha ao usar power-up.' };
      }
    }

    // Restore the streak
    const userRef = firestore().collection('users').doc(userId);
    await userRef.update({
      currentStreak: previousStreak,
      lastStreakRepairUsed: new Date().toISOString(),
    });

    logger.log(`🔧 Streak repaired for ${userId}: restored to ${previousStreak} days`);

    return {
      success: true,
      message: `Sequência reparada! Sua sequência de ${previousStreak} dias foi restaurada.`,
      restoredStreak: previousStreak,
    };
  } catch (error) {
    logger.error('Error repairing streak:', error);
    return { success: false, message: 'Erro ao reparar sequência.' };
  }
}

// ============================================================================
// DOUBLE XP — 2x XP on next check-in
// ============================================================================

/**
 * Activate Double XP for the next check-in.
 */
export async function activateDoubleXP(userId: string): Promise<{
  success: boolean;
  message: string;
}> {
  try {
    const result = await usePowerUp(userId, 'double-xp');
    if (!result.success) {
      const altResult = await usePowerUp(userId, 'doubleXP');
      if (!altResult.success) return { success: false, message: 'Você não tem XP Dobrado.' };
    }

    const userRef = firestore().collection('users').doc(userId);
    await userRef.update({
      doubleXPActive: true,
    });

    logger.log(`⚡ Double XP activated for ${userId}`);
    return { success: true, message: 'XP Dobrado ativado! Seu próximo check-in dará 2x XP.' };
  } catch (error) {
    logger.error('Error activating double XP:', error);
    return { success: false, message: 'Erro ao ativar XP Dobrado.' };
  }
}

/**
 * Check if Double XP is active and consume it (called during check-in).
 * Returns the multiplier (1 = normal, 2 = double).
 */
export async function consumeDoubleXP(userId: string): Promise<number> {
  try {
    const userRef = firestore().collection('users').doc(userId);
    const userDoc = await userRef.get();
    const isActive = userDoc.data()?.doubleXPActive === true;

    if (isActive) {
      await userRef.update({ doubleXPActive: false });
      logger.log(`⚡ Double XP consumed for ${userId}`);
      return 2;
    }

    return 1;
  } catch (error) {
    logger.error('Error consuming double XP:', error);
    return 1;
  }
}

// ============================================================================
// TIME TRAVEL — Complete yesterday's check-in
// ============================================================================

/**
 * Check if Time Travel is available (missed yesterday, within 24h).
 */
export async function canTimeTravel(userId: string): Promise<{
  canTravel: boolean;
  yesterdayDate: string;
}> {
  try {
    const yesterday = new Date();
    yesterday.setDate(yesterday.getDate() - 1);
    const yesterdayStr = yesterday.toISOString().split('T')[0];

    // Check if yesterday's check-in exists
    const checkInDoc = await firestore()
      .collection('users')
      .doc(userId)
      .collection('checkIns')
      .doc(yesterdayStr)
      .get();

    if (checkInDoc.exists() && !checkInDoc.data()?.isPartial) {
      return { canTravel: false, yesterdayDate: yesterdayStr }; // Already completed
    }

    // Check if user has the power-up
    const userDoc = await firestore().collection('users').doc(userId).get();
    const powerUps: UserPowerUp[] = userDoc.data()?.powerUps || [];
    const timeTravelPU = powerUps.find(p => p.powerUpId === 'time-travel' || p.powerUpId === 'timeTravel');

    if (!timeTravelPU || timeTravelPU.quantity <= 0) {
      return { canTravel: false, yesterdayDate: yesterdayStr };
    }

    return { canTravel: true, yesterdayDate: yesterdayStr };
  } catch (error) {
    logger.error('Error checking time travel:', error);
    return { canTravel: false, yesterdayDate: '' };
  }
}

/**
 * Execute Time Travel — create a perfect check-in for yesterday.
 */
export async function executeTimeTravel(
  userId: string,
  tasks: { id: string; completed: boolean }[]
): Promise<{ success: boolean; message: string }> {
  try {
    const { canTravel, yesterdayDate } = await canTimeTravel(userId);
    if (!canTravel) {
      return { success: false, message: 'Viagem no Tempo não disponível.' };
    }

    // Consume the power-up
    let consumed = await usePowerUp(userId, 'time-travel');
    if (!consumed.success) {
      consumed = await usePowerUp(userId, 'timeTravel');
      if (!consumed.success) return { success: false, message: 'Falha ao usar power-up.' };
    }

    // Create yesterday's check-in
    const tasksRecord = tasks.reduce((acc, t) => {
      acc[t.id] = t.completed;
      return acc;
    }, {} as Record<string, boolean>);

    const completedCount = tasks.filter(t => t.completed).length;

    await firestore()
      .collection('users')
      .doc(userId)
      .collection('checkIns')
      .doc(yesterdayDate)
      .set({
        date: yesterdayDate,
        tasks: tasksRecord,
        totalTasks: tasks.length,
        completedTasks: completedCount,
        xpEarned: completedCount * 10,
        isPartial: false,
        isTimeTravel: true,
        timestamp: new Date(),
      });

    // Award XP for the time-traveled check-in
    const xpEarned = completedCount * 10;
    await firestore().collection('users').doc(userId).update({
      points: firestore.FieldValue.increment(xpEarned),
      totalCheckIns: firestore.FieldValue.increment(1),
    });

    logger.log(`⏰ Time Travel executed for ${userId}: ${yesterdayDate}`);

    return {
      success: true,
      message: `Viagem no Tempo completa! Check-in de ontem registrado com ${completedCount} tarefas.`,
    };
  } catch (error) {
    logger.error('Error executing time travel:', error);
    return { success: false, message: 'Erro na Viagem no Tempo.' };
  }
}

// ============================================================================
// MOTIVATION BOOST — Encouraging coach message with animation
// ============================================================================

const MOTIVATION_MESSAGES = [
  'Você é incrível! Cada pequeno passo conta. Continue assim! 💪',
  'Lembre-se: progresso, não perfeição. Você está no caminho certo! 🌟',
  'Seu eu do futuro vai agradecer por cada esforço de hoje! 🚀',
  'Cada dia que você aparece é uma vitória. Estou orgulhoso de você! 🏆',
  'Você já enfrentou dias difíceis antes e venceu. Hoje não é diferente! 💎',
  'Pequenos hábitos, grandes mudanças. Você está construindo algo incrível! 🔥',
  'Não se compare com os outros. Compare com quem você era ontem! ⭐',
  'Seu cérebro é único e poderoso. Use isso a seu favor! 🧠',
  'Respirar fundo, dar um passo de cada vez. Você consegue! 🌊',
  'A consistência supera a intensidade. E você está sendo consistente! 🎯',
  'Hoje é um bom dia para ser gentil consigo mesmo! 🌸',
  'Cada tarefa completada é uma prova do seu compromisso! 🏅',
];

/**
 * Activate Motivation Boost — returns a random motivational message.
 */
export async function activateMotivationBoost(userId: string): Promise<{
  success: boolean;
  message: string;
  boostMessage?: string;
}> {
  try {
    let consumed = await usePowerUp(userId, 'motivation-boost');
    if (!consumed.success) {
      consumed = await usePowerUp(userId, 'motivationBoost');
      if (!consumed.success) return { success: false, message: 'Você não tem Boost de Motivação.' };
    }

    const randomMessage = MOTIVATION_MESSAGES[Math.floor(Math.random() * MOTIVATION_MESSAGES.length)];

    logger.log(`💪 Motivation Boost activated for ${userId}`);
    return {
      success: true,
      message: 'Boost de Motivação ativado!',
      boostMessage: randomMessage,
    };
  } catch (error) {
    logger.error('Error activating motivation boost:', error);
    return { success: false, message: 'Erro ao ativar Boost de Motivação.' };
  }
}

// ============================================================================
// TASK SWAP — Replace a task for today
// ============================================================================

/**
 * Swap one task for another in today's task list.
 */
export async function swapTask(
  userId: string,
  oldTaskId: string,
  newTaskId: string
): Promise<{ success: boolean; message: string }> {
  try {
    let consumed = await usePowerUp(userId, 'task-swap');
    if (!consumed.success) {
      consumed = await usePowerUp(userId, 'taskSwap');
      if (!consumed.success) return { success: false, message: 'Você não tem Trocar Tarefa.' };
    }

    // Update user's selected tasks
    const userRef = firestore().collection('users').doc(userId);
    const userDoc = await userRef.get();
    const selectedTasks: string[] = userDoc.data()?.selectedTasks || [];

    const taskIndex = selectedTasks.indexOf(oldTaskId);
    if (taskIndex === -1) {
      return { success: false, message: 'Tarefa não encontrada.' };
    }

    selectedTasks[taskIndex] = newTaskId;
    await userRef.update({ selectedTasks });

    // Also update today's check-in if it exists (remove old task, don't mark new one)
    const today = new Date().toISOString().split('T')[0];
    const checkInRef = userRef.collection('checkIns').doc(today);
    const checkInDoc = await checkInRef.get();

    if (checkInDoc.exists()) {
      const tasks = checkInDoc.data()?.tasks || {};
      delete tasks[oldTaskId];
      await checkInRef.update({ tasks });
    }

    logger.log(`🔄 Task swapped for ${userId}: ${oldTaskId} → ${newTaskId}`);

    return {
      success: true,
      message: 'Tarefa trocada com sucesso!',
    };
  } catch (error) {
    logger.error('Error swapping task:', error);
    return { success: false, message: 'Erro ao trocar tarefa.' };
  }
}

// ============================================================================
// UTILITY — Get user's active power-ups overview
// ============================================================================

export interface PowerUpStatus {
  id: string;
  name: string;
  icon: string;
  quantity: number;
  canActivate: boolean;
  description: string;
  category: string;
}

/**
 * Get all owned power-ups with their activation status.
 */
export async function getOwnedPowerUps(userId: string): Promise<PowerUpStatus[]> {
  try {
    const userDoc = await firestore().collection('users').doc(userId).get();
    const data = userDoc.data();
    if (!data) return [];

    const powerUps: UserPowerUp[] = data.powerUps || [];
    const result: PowerUpStatus[] = [];

    for (const owned of powerUps) {
      if (owned.quantity <= 0) continue;

      const definition = Object.values(POWER_UPS).find(
        p => p.id === owned.powerUpId
      ) || POWER_UPS[owned.powerUpId];

      if (!definition) continue;

      result.push({
        id: definition.id,
        name: definition.name,
        icon: definition.icon,
        quantity: owned.quantity,
        canActivate: true,
        description: definition.description,
        category: definition.category,
      });
    }

    return result;
  } catch (error) {
    logger.error('Error getting owned power-ups:', error);
    return [];
  }
}
