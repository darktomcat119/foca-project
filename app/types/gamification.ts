/**
 * Gamification System Type Definitions
 * Based on: _docs/plan_docs/01_gamification_master_plan.md
 */

// ============================================================================
// USER PROFILE & CURRENCY
// ============================================================================

export interface UserGamificationProfile {
  // XP System
  points: number;                    // Current XP
  level: number;                     // Current level
  pointsToNextLevel: number;         // XP needed for next level

  // Coins System (NEW - Dual Currency)
  coins: number;                     // Current coins balance
  coinsLifetime: number;             // Total coins earned ever
  coinsSpent: number;                // Total coins spent ever

  // Streaks
  currentStreak: number;             // Current streak in days
  longestStreak: number;             // Best streak ever
  taskStreaks: Record<string, number>; // Per-task streaks

  // Stats
  totalCheckIns: number;             // Total check-ins completed
  perfectDays: number;               // Days with 100% completion

  // League (Phase 2)
  leagueId?: string;                 // Current league ID
  leagueType?: LeagueType;           // Current league tier
  weeklyXP?: number;                 // XP earned this week

  // Power-ups
  powerUps: UserPowerUp[];           // Owned power-ups

  // Achievements
  unlockedAchievements: string[];    // Achievement IDs

  // Customization
  unlockedSkins: string[];           // Coach skin IDs
  currentSkin: string;               // Active skin ID

  // Metadata
  lastLoginDate: string;             // Last login (YYYY-MM-DD)
  loginStreak: number;               // Consecutive login days
}

// ============================================================================
// COINS & ECONOMY
// ============================================================================

export interface CoinTransaction {
  id: string;
  userId: string;
  amount: number;                    // Positive = earned, negative = spent
  type: CoinTransactionType;
  reason: string;                    // Human-readable description
  timestamp: Date;
  metadata?: Record<string, any>;    // Extra data
}

export type CoinTransactionType =
  | 'check_in_perfect'                // Perfect check-in bonus
  | 'check_in_partial'                // Partial check-in
  | 'streak_milestone'                // Streak milestone (3, 7, 30 days)
  | 'daily_login'                     // Daily login bonus
  | 'achievement'                     // Achievement unlock
  | 'mystery_box'                     // Random box reward
  | 'power_up_purchase'               // Bought power-up
  | 'skin_purchase'                   // Bought skin
  | 'refund'                          // Refund
  | 'admin_grant'                     // Admin adjustment
  | 'challenge'                       // Challenge reward
  | 'comeback'                        // Comeback bonus
  | 'league';                         // League position reward

export interface CoinReward {
  amount: number;
  reason: string;
  type: CoinTransactionType;
}

// ============================================================================
// POWER-UPS
// ============================================================================

export interface PowerUpDefinition {
  id: string;
  name: string;
  description: string;
  cost: number;                      // Cost in coins
  icon: string;                      // Icon identifier
  maxQuantity: number;               // Max can own at once
  category: 'streak' | 'xp' | 'utility';
}

export interface UserPowerUp {
  powerUpId: string;
  quantity: number;                  // How many owned
  lastUsed?: Date;                   // When last used
}

// Power-ups disponíveis
export const POWER_UPS: Record<string, PowerUpDefinition> = {
  streakFreeze: {
    id: 'streak-freeze',
    name: 'Congelar Sequência',
    description: 'Proteja sua sequência por 1 dia. Usa automaticamente se você perder um dia.',
    cost: 10,
    icon: '❄️',
    maxQuantity: 2,
    category: 'streak',
  },
  streakRepair: {
    id: 'streak-repair',
    name: 'Reparar Sequência',
    description: 'Recupere uma sequência quebrada (em até 24 horas). Use uma vez por semana.',
    cost: 50,
    icon: '🔧',
    maxQuantity: 1,
    category: 'streak',
  },
  doubleXP: {
    id: 'double-xp',
    name: 'XP Dobrado',
    description: '2x XP no próximo check-in. Acumula com bônus de perfeito.',
    cost: 20,
    icon: '⚡',
    maxQuantity: 3,
    category: 'xp',
  },
  timeTravel: {
    id: 'time-travel',
    name: 'Viagem no Tempo',
    description: 'Complete o check-in de ontem (se < 24h de atraso). Salva a sequência.',
    cost: 30,
    icon: '⏰',
    maxQuantity: 2,
    category: 'utility',
  },
  motivationBoost: {
    id: 'motivation-boost',
    name: 'Boost de Motivação',
    description: 'Receba uma mensagem encorajadora do seu coach com animação exclusiva.',
    cost: 5,
    icon: '💪',
    maxQuantity: 5,
    category: 'utility',
  },
  taskSwap: {
    id: 'task-swap',
    name: 'Trocar Tarefa',
    description: 'Troque uma tarefa de hoje. Mantém a sequência quando a vida acontece.',
    cost: 15,
    icon: '🔄',
    maxQuantity: 2,
    category: 'utility',
  },
};

// ============================================================================
// ACHIEVEMENTS
// ============================================================================

export interface Achievement {
  id: string;
  name: string;
  description: string;
  icon: string;                      // Emoji or icon identifier
  category: AchievementCategory;
  requirement: number;               // Value needed to unlock
  requirementType: AchievementRequirementType;
  reward: {
    xp: number;
    coins: number;
  };
  rarity: 'common' | 'rare' | 'epic' | 'legendary';
}

export type AchievementCategory =
  | 'streak'
  | 'task'
  | 'perfect'
  | 'special'
  | 'social'
  | 'league';

export type AchievementRequirementType =
  | 'streak_days'                    // Consecutive days
  | 'total_checkins'                 // Total check-ins
  | 'perfect_checkins'               // Perfect (100%) check-ins
  | 'task_specific_streak'           // Streak for specific task
  | 'special_condition';             // Custom logic

export interface UnlockedAchievement {
  achievementId: string;
  unlockedAt: Date;
  userId: string;
}

// ============================================================================
// LEVELS & PROGRESSION
// ============================================================================

export interface LevelDefinition {
  level: number;
  xpRequired: number;                // Total XP to reach this level
  xpToNext: number;                  // XP needed from this level to next
  reward?: LevelReward;
}

export interface LevelReward {
  coins?: number;
  skinUnlock?: string;               // Skin ID
  title?: string;                    // Title/badge
  special?: string;                  // Special reward description
}

// Non-linear level progression
export const LEVEL_THRESHOLDS: LevelDefinition[] = [
  { level: 1, xpRequired: 0, xpToNext: 100 },
  { level: 2, xpRequired: 100, xpToNext: 150 },
  { level: 3, xpRequired: 250, xpToNext: 150 },
  { level: 4, xpRequired: 400, xpToNext: 150 },
  { level: 5, xpRequired: 550, xpToNext: 200, reward: { coins: 10, skinUnlock: 'confident', title: 'Beginner' } },
  { level: 10, xpRequired: 1500, xpToNext: 300, reward: { coins: 25, skinUnlock: 'running', title: 'Apprentice' } },
  { level: 15, xpRequired: 3000, xpToNext: 400, reward: { coins: 50, skinUnlock: 'reading', title: 'Skilled' } },
  { level: 25, xpRequired: 7000, xpToNext: 600, reward: { coins: 100, skinUnlock: 'diamond', title: 'Expert' } },
  { level: 50, xpRequired: 20000, xpToNext: 1000, reward: { coins: 250, skinUnlock: 'legendary', title: 'Master' } },
  { level: 100, xpRequired: 50000, xpToNext: 2000, reward: { coins: 500, special: 'Crown', title: 'Legendary' } },
];

// ============================================================================
// LEAGUES (Phase 2)
// ============================================================================

export type LeagueType = 'bronze' | 'silver' | 'gold' | 'platinum' | 'diamond';

export interface League {
  id: string;
  type: LeagueType;
  season: string;                    // "2024-W01" (year-week)
  startDate: Date;
  endDate: Date;
  participants: LeagueParticipant[];
  maxParticipants: number;           // 30
}

export interface LeagueParticipant {
  userId: string;
  displayName: string;
  avatar: string;
  weeklyXP: number;
  rank: number;
  promoted?: boolean;
  demoted?: boolean;
}

// ============================================================================
// MYSTERY BOXES (Phase 4)
// ============================================================================

export interface MysteryBox {
  id: string;
  rarity: 'common' | 'rare' | 'epic' | 'legendary';
  contents: BoxReward[];
}

export interface BoxReward {
  type: 'coins' | 'xp' | 'powerup' | 'skin';
  quantity: number;
  itemId?: string;                   // For powerup or skin
}

// Drop rates
export const MYSTERY_BOX_DROP_RATES = {
  common: 0.70,      // 70%
  rare: 0.20,        // 20%
  epic: 0.08,        // 8%
  legendary: 0.02,   // 2%
};

// ============================================================================
// REWARDS & BONUSES
// ============================================================================

export interface RewardBundle {
  xp: number;
  coins: number;
  powerUps?: UserPowerUp[];
  achievements?: string[];           // Achievement IDs
  skins?: string[];                  // Skin IDs
  mysteryBox?: MysteryBox;
}

export interface DailyLoginReward {
  day: number;                       // Day 1-7
  coins: number;
  bonus?: string;                    // Special bonus description
}

export const DAILY_LOGIN_REWARDS: DailyLoginReward[] = [
  { day: 1, coins: 2 },
  { day: 2, coins: 2 },
  { day: 3, coins: 3, bonus: 'Primeiro marco!' },
  { day: 4, coins: 2 },
  { day: 5, coins: 3 },
  { day: 6, coins: 3 },
  { day: 7, coins: 10, bonus: 'Semana completa!' },
];

// ============================================================================
// EVENTS (Phase 4)
// ============================================================================

export interface GameEvent {
  id: string;
  name: string;
  description: string;
  type: 'xp_boost' | 'coin_boost' | 'challenge' | 'special';
  multiplier?: number;               // 2x, 3x, etc.
  startDate: Date;
  endDate: Date;
  active: boolean;
  rewards?: RewardBundle;
}

// ============================================================================
// STATISTICS & ANALYTICS
// ============================================================================

export interface UserStatistics {
  totalCheckIns: number;
  perfectCheckIns: number;
  partialCheckIns: number;
  currentStreak: number;
  longestStreak: number;
  averageCompletionRate: number;     // 0-100
  totalXPEarned: number;
  totalCoinsEarned: number;
  totalCoinsSpent: number;
  achievementsUnlocked: number;
  tasksCompletedByCategory: Record<string, number>;
  checkInsByWeekday: Record<string, number>;
  bestDay: string;                   // Day of week
  averageTasksPerDay: number;
}
