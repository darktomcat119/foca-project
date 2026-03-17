/**
 * Adaptive Difficulty Service
 * Detects struggling users and suggests easier modes
 * Core ADHD-friendly design principle: forgiving, flexible, encouraging
 */

import firestore from '@react-native-firebase/firestore';
import logger from '../utils/logger';

// ============================================================================
// TYPES
// ============================================================================

export interface DifficultyAssessment {
  isStruggling: boolean;
  recentCompletionRate: number;  // 0-100 avg over last 5 check-ins
  consecutiveLowDays: number;    // Days with < 50% completion
  suggestion: DifficultySuggestion | null;
}

export type DifficultySuggestion =
  | 'reduce_tasks'       // Suggest removing 1-2 tasks
  | 'easy_mode'          // Offer a 3-task-only mode for a few days
  | 'celebrate_partial'  // Remind that partial check-ins are OK
  | 'take_break';        // Suggest a day off (streak freeze)

interface SuggestionConfig {
  type: DifficultySuggestion;
  title: string;
  message: string;
  emoji: string;
  actionLabel: string;
}

// ============================================================================
// SUGGESTION TEMPLATES
// ============================================================================

const SUGGESTIONS: Record<DifficultySuggestion, SuggestionConfig> = {
  celebrate_partial: {
    type: 'celebrate_partial',
    title: 'Tudo bem!',
    message: 'Fazer qualquer tarefa ja e uma vitoria. Nao precisa ser perfeito!',
    emoji: '💪',
    actionLabel: 'Entendi!',
  },
  reduce_tasks: {
    type: 'reduce_tasks',
    title: 'Muitas tarefas?',
    message: 'Que tal focar em menos tarefas por agora? Voce pode remover algumas temporariamente.',
    emoji: '✨',
    actionLabel: 'Gerenciar Tarefas',
  },
  easy_mode: {
    type: 'easy_mode',
    title: 'Modo Leve',
    message: 'Quer ativar o modo leve? Vamos focar nas 3 tarefas mais importantes por alguns dias.',
    emoji: '🌿',
    actionLabel: 'Ativar Modo Leve',
  },
  take_break: {
    type: 'take_break',
    title: 'Precisa de um descanso?',
    message: 'Esta tudo bem tirar um dia. Voce tem um Congelar Sequencia que pode proteger sua streak.',
    emoji: '❄️',
    actionLabel: 'Ver Power-ups',
  },
};

// ============================================================================
// CORE FUNCTIONS
// ============================================================================

/**
 * Assess user's recent performance and determine if they need help
 */
export async function assessDifficulty(userId: string): Promise<DifficultyAssessment> {
  try {
    const today = new Date();
    const fiveDaysAgo = new Date(today);
    fiveDaysAgo.setDate(fiveDaysAgo.getDate() - 5);
    const fiveDaysAgoStr = fiveDaysAgo.toISOString().split('T')[0];

    const snapshot = await firestore()
      .collection('users')
      .doc(userId)
      .collection('checkIns')
      .where('date', '>=', fiveDaysAgoStr)
      .orderBy('date', 'desc')
      .limit(5)
      .get();

    if (snapshot.empty || snapshot.docs.length < 3) {
      // Not enough data to assess
      return {
        isStruggling: false,
        recentCompletionRate: 100,
        consecutiveLowDays: 0,
        suggestion: null,
      };
    }

    // Calculate recent completion rate
    let totalRate = 0;
    let consecutiveLow = 0;
    let maxConsecutiveLow = 0;

    const checkIns = snapshot.docs.map(doc => {
      const data = doc.data();
      const total = data.totalTasks || 1;
      const completed = data.completedTasks || 0;
      return {
        date: data.date,
        rate: Math.round((completed / total) * 100),
        isPartial: data.isPartial || false,
      };
    });

    // Calculate averages and streaks
    for (const checkIn of checkIns) {
      if (checkIn.isPartial) continue; // Skip partial check-ins
      totalRate += checkIn.rate;

      if (checkIn.rate < 50) {
        consecutiveLow++;
        maxConsecutiveLow = Math.max(maxConsecutiveLow, consecutiveLow);
      } else {
        consecutiveLow = 0;
      }
    }

    const completedCheckIns = checkIns.filter(c => !c.isPartial);
    const avgRate = completedCheckIns.length > 0
      ? Math.round(totalRate / completedCheckIns.length)
      : 100;

    // Determine if struggling
    const isStruggling = avgRate < 50 || maxConsecutiveLow >= 2;

    // Pick appropriate suggestion
    let suggestion: DifficultySuggestion | null = null;
    if (isStruggling) {
      if (maxConsecutiveLow >= 4) {
        suggestion = 'take_break';
      } else if (maxConsecutiveLow >= 3) {
        suggestion = 'easy_mode';
      } else if (avgRate < 30) {
        suggestion = 'reduce_tasks';
      } else {
        suggestion = 'celebrate_partial';
      }
    }

    return {
      isStruggling,
      recentCompletionRate: avgRate,
      consecutiveLowDays: maxConsecutiveLow,
      suggestion,
    };
  } catch (error) {
    // Non-critical: silently return safe defaults (common on first launch before rules deploy)
    logger.log('assessDifficulty skipped:', error);
    return {
      isStruggling: false,
      recentCompletionRate: 100,
      consecutiveLowDays: 0,
      suggestion: null,
    };
  }
}

/**
 * Get the suggestion config for display
 */
export function getSuggestionConfig(type: DifficultySuggestion): SuggestionConfig {
  return SUGGESTIONS[type];
}

/**
 * Check if we should show difficulty prompt today
 * (Don't annoy users - max once every 3 days)
 */
export async function shouldShowDifficultyPrompt(userId: string): Promise<boolean> {
  try {
    const userDoc = await firestore().collection('users').doc(userId).get();
    const lastPrompt = userDoc.data()?.lastDifficultyPrompt;

    if (!lastPrompt) return true;

    const lastDate = typeof lastPrompt === 'string' ? new Date(lastPrompt) : lastPrompt.toDate();
    const daysSince = Math.floor((Date.now() - lastDate.getTime()) / (1000 * 60 * 60 * 24));
    return daysSince >= 3;
  } catch {
    return true;
  }
}

/**
 * Mark that we showed a difficulty prompt today
 */
export async function markDifficultyPromptShown(userId: string): Promise<void> {
  try {
    await firestore().collection('users').doc(userId).update({
      lastDifficultyPrompt: new Date(),
    });
  } catch (error) {
    logger.error('Error marking difficulty prompt:', error);
  }
}

/**
 * Enable easy mode - stores user preference for reduced tasks
 */
export async function enableEasyMode(userId: string, days: number = 3): Promise<void> {
  try {
    const endDate = new Date();
    endDate.setDate(endDate.getDate() + days);

    await firestore().collection('users').doc(userId).update({
      easyModeEnabled: true,
      easyModeEndDate: endDate,
      easyModeMaxTasks: 3,
    });

    logger.log(`🌿 Easy mode enabled for ${userId} (${days} days)`);
  } catch (error) {
    logger.error('Error enabling easy mode:', error);
  }
}

/**
 * Check if easy mode is active
 */
export async function isEasyModeActive(userId: string): Promise<{ active: boolean; maxTasks: number }> {
  try {
    const userDoc = await firestore().collection('users').doc(userId).get();
    const data = userDoc.data();

    if (!data?.easyModeEnabled) return { active: false, maxTasks: 0 };

    const endDate = data.easyModeEndDate?.toDate?.() || new Date(data.easyModeEndDate);
    if (new Date() > endDate) {
      // Easy mode expired - disable it
      await firestore().collection('users').doc(userId).update({
        easyModeEnabled: false,
      });
      return { active: false, maxTasks: 0 };
    }

    return { active: true, maxTasks: data.easyModeMaxTasks || 3 };
  } catch {
    return { active: false, maxTasks: 0 };
  }
}
