/**
 * Social Sharing Service
 * Generates shareable text for achievements, milestones, and stats
 * Uses React Native's built-in Share API
 */

import { Share } from 'react-native';

const APP_NAME = 'Focae';
const APP_TAG = '#Focae #Produtividade #TDAH';

// ============================================================================
// SHARE CONTENT GENERATORS
// ============================================================================

/**
 * Generate share text for a check-in reward summary.
 */
function buildCheckInShareText(params: {
  xpEarned: number;
  coinsEarned: number;
  streak: number;
  achievementNames: string[];
  level?: number;
}): string {
  const lines: string[] = [];

  lines.push(`Acabei de completar meu check-in no ${APP_NAME}!`);
  lines.push('');

  if (params.xpEarned > 0) {
    lines.push(`⭐ +${params.xpEarned} XP ganhos`);
  }
  if (params.coinsEarned > 0) {
    lines.push(`🪙 +${params.coinsEarned} moedas ganhas`);
  }
  if (params.streak > 1) {
    lines.push(`🔥 ${params.streak} dias de sequencia!`);
  }
  if (params.level) {
    lines.push(`📈 Nivel ${params.level}`);
  }

  if (params.achievementNames.length > 0) {
    lines.push('');
    lines.push('🏆 Conquistas desbloqueadas:');
    for (const name of params.achievementNames.slice(0, 3)) {
      lines.push(`  • ${name}`);
    }
    if (params.achievementNames.length > 3) {
      lines.push(`  E mais ${params.achievementNames.length - 3}!`);
    }
  }

  lines.push('');
  lines.push(APP_TAG);

  return lines.join('\n');
}

/**
 * Generate share text for a single achievement.
 */
function buildAchievementShareText(params: {
  name: string;
  description: string;
  rarity: string;
  icon: string;
}): string {
  const rarityLabel = {
    common: 'Comum',
    rare: 'Rara',
    epic: 'Epica',
    legendary: 'Lendaria',
  }[params.rarity] ?? params.rarity;

  return [
    `${params.icon} Desbloqueei uma conquista ${rarityLabel.toLowerCase()} no ${APP_NAME}!`,
    '',
    `🏆 ${params.name}`,
    `📝 ${params.description}`,
    '',
    APP_TAG,
  ].join('\n');
}

/**
 * Generate share text for a streak milestone.
 */
function buildStreakShareText(streakDays: number): string {
  let emoji = '🔥';
  if (streakDays >= 30) emoji = '🌟';
  else if (streakDays >= 14) emoji = '💪';
  else if (streakDays >= 7) emoji = '🎯';

  return [
    `${emoji} ${streakDays} dias de sequencia no ${APP_NAME}!`,
    '',
    'Manter habitos nunca foi tao divertido! Cada dia conta.',
    '',
    APP_TAG,
  ].join('\n');
}

/**
 * Generate share text for a level up.
 */
function buildLevelUpShareText(level: number): string {
  return [
    `🎉 Subi para o Nivel ${level} no ${APP_NAME}!`,
    '',
    'Subindo de nivel um check-in de cada vez!',
    '',
    APP_TAG,
  ].join('\n');
}

/**
 * Generate share text for stats overview.
 */
function buildStatsShareText(params: {
  totalCheckIns: number;
  streak: number;
  level: number;
  achievementsUnlocked: number;
  totalAchievements: number;
}): string {
  return [
    `📊 Meu progresso no ${APP_NAME}:`,
    '',
    `📋 ${params.totalCheckIns} check-ins realizados`,
    `🔥 ${params.streak} dias de sequencia`,
    `📈 Nivel ${params.level}`,
    `🏆 ${params.achievementsUnlocked}/${params.totalAchievements} conquistas`,
    '',
    APP_TAG,
  ].join('\n');
}

// ============================================================================
// SHARE ACTIONS
// ============================================================================

/**
 * Share check-in results via the system share sheet.
 */
export async function shareCheckInResults(params: {
  xpEarned: number;
  coinsEarned: number;
  streak: number;
  achievementNames: string[];
  level?: number;
}): Promise<boolean> {
  try {
    const message = buildCheckInShareText(params);
    const result = await Share.share({ message });
    return result.action === Share.sharedAction;
  } catch {
    return false;
  }
}

/**
 * Share a specific achievement.
 */
export async function shareAchievement(params: {
  name: string;
  description: string;
  rarity: string;
  icon: string;
}): Promise<boolean> {
  try {
    const message = buildAchievementShareText(params);
    const result = await Share.share({ message });
    return result.action === Share.sharedAction;
  } catch {
    return false;
  }
}

/**
 * Share a streak milestone.
 */
export async function shareStreak(streakDays: number): Promise<boolean> {
  try {
    const message = buildStreakShareText(streakDays);
    const result = await Share.share({ message });
    return result.action === Share.sharedAction;
  } catch {
    return false;
  }
}

/**
 * Share a level up.
 */
export async function shareLevelUp(level: number): Promise<boolean> {
  try {
    const message = buildLevelUpShareText(level);
    const result = await Share.share({ message });
    return result.action === Share.sharedAction;
  } catch {
    return false;
  }
}

/**
 * Share stats overview.
 */
export async function shareStats(params: {
  totalCheckIns: number;
  streak: number;
  level: number;
  achievementsUnlocked: number;
  totalAchievements: number;
}): Promise<boolean> {
  try {
    const message = buildStatsShareText(params);
    const result = await Share.share({ message });
    return result.action === Share.sharedAction;
  } catch {
    return false;
  }
}
