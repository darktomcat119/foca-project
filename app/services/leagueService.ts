/**
 * League System Service
 * Weekly competitive leagues with 5 tiers and promotion/demotion
 */

import firestore from '@react-native-firebase/firestore';
import { League, LeagueParticipant, LeagueType } from '../types/gamification';
import { awardCoins } from './gamificationService';
import { cachedFirestoreRead, invalidateFirestoreCache } from '../dataManager';
import logger from '../utils/logger';

// ============================================================================
// CONSTANTS
// ============================================================================

const MAX_PARTICIPANTS = 30;
const PROMOTE_COUNT = 15; // Top 15 get promoted
const DEMOTE_COUNT = 5;   // Bottom 5 get demoted

export const LEAGUE_CONFIG: Record<LeagueType, {
  label: string;
  emoji: string;
  colors: [string, string];
  minTier: number; // 0=bronze, 4=diamond
}> = {
  bronze:   { label: 'Bronze',   emoji: '🥉', colors: ['#CD7F32', '#E8A85C'], minTier: 0 },
  silver:   { label: 'Prata',    emoji: '🥈', colors: ['#8E9AAF', '#B0BEC5'], minTier: 1 },
  gold:     { label: 'Ouro',     emoji: '🥇', colors: ['#FFB300', '#FFD54F'], minTier: 2 },
  platinum: { label: 'Platina',  emoji: '⭐', colors: ['#5C6BC0', '#9FA8DA'], minTier: 3 },
  diamond:  { label: 'Diamante', emoji: '💎', colors: ['#00BCD4', '#80DEEA'], minTier: 4 },
};

const TIER_ORDER: LeagueType[] = ['bronze', 'silver', 'gold', 'platinum', 'diamond'];

const POSITION_REWARDS: Record<number, number> = {
  1: 100, 2: 75, 3: 50, 4: 40, 5: 35,
  6: 30, 7: 28, 8: 26, 9: 24, 10: 22,
};

// ============================================================================
// WEEK UTILITIES
// ============================================================================

/** Get the current week identifier (YYYY-WNN). */
export function getCurrentWeekId(): string {
  const now = new Date();
  const start = new Date(now.getFullYear(), 0, 1);
  const weekNum = Math.ceil(
    ((now.getTime() - start.getTime()) / (1000 * 60 * 60 * 24) + start.getDay() + 1) / 7
  );
  return `${now.getFullYear()}-W${String(weekNum).padStart(2, '0')}`;
}

/** Get the start (Monday) and end (Sunday) of the current week. */
function getCurrentWeekBounds(): { start: Date; end: Date } {
  const now = new Date();
  const day = now.getDay();
  const mondayOffset = day === 0 ? -6 : 1 - day;
  const monday = new Date(now);
  monday.setDate(now.getDate() + mondayOffset);
  monday.setHours(0, 0, 0, 0);

  const sunday = new Date(monday);
  sunday.setDate(monday.getDate() + 6);
  sunday.setHours(23, 59, 59, 999);

  return { start: monday, end: sunday };
}

/** Get days remaining in the current week. */
export function getDaysRemainingInWeek(): number {
  const now = new Date();
  const day = now.getDay();
  // Sunday = 0, Monday = 1, ... Saturday = 6
  return day === 0 ? 0 : 7 - day;
}

// ============================================================================
// LEAGUE MANAGEMENT
// ============================================================================

/**
 * Join or get user's current league for this week.
 * If user has no league, assigns them to a Bronze league.
 */
export async function getOrJoinLeague(userId: string): Promise<{
  league: League | null;
  userRank: number;
  isOptedOut: boolean;
}> {
  try {
    const weekId = getCurrentWeekId();
    const userRef = firestore().collection('users').doc(userId);
    const userDoc = await userRef.get();
    const userData = userDoc.data();

    // Check if user opted out
    if (userData?.leagueOptedOut) {
      return { league: null, userRank: 0, isOptedOut: true };
    }

    // Check if user has a temporary pause active
    if (userData?.leaguePausedUntil) {
      const pausedUntil = userData.leaguePausedUntil.toDate ? userData.leaguePausedUntil.toDate() : new Date(userData.leaguePausedUntil);
      if (new Date() < pausedUntil) {
        return { league: null, userRank: 0, isOptedOut: true };
      }
      // Pause expired, clear it
      await userRef.update({ leaguePausedUntil: null });
    }

    const currentLeagueId = userData?.leagueId;
    const currentSeason = userData?.leagueSeason;

    // If user already has a league for this week, return it
    if (currentLeagueId && currentSeason === weekId) {
      const leagueDoc = await firestore().collection('leagues').doc(currentLeagueId).get();
      if (leagueDoc.exists()) {
        const league = { id: leagueDoc.id, ...leagueDoc.data() } as League;
        const sorted = [...league.participants].sort((a, b) => b.weeklyXP - a.weeklyXP);
        const userRank = sorted.findIndex(p => p.userId === userId) + 1;
        return { league: { ...league, participants: sorted }, userRank, isOptedOut: false };
      }
    }

    // Need to assign user to a league for this week
    const userTier: LeagueType = userData?.leagueType || 'bronze';
    const displayName = userData?.name || userData?.displayName || 'Jogador';
    const avatar = userData?.avatar || '';

    const league = await assignToLeague(userId, userTier, displayName, avatar, weekId);
    return { league, userRank: league ? league.participants.length : 0, isOptedOut: false };
  } catch (error) {
    logger.error('Error getting/joining league:', error);
    return { league: null, userRank: 0, isOptedOut: false };
  }
}

/**
 * Assign user to an existing league with space, or create a new one.
 */
async function assignToLeague(
  userId: string,
  tier: LeagueType,
  displayName: string,
  avatar: string,
  weekId: string,
): Promise<League | null> {
  try {
    const { start, end } = getCurrentWeekBounds();

    // Find a league with space for this tier and week (single where to avoid composite index)
    const leaguesSnapshot = await firestore()
      .collection('leagues')
      .where('season', '==', weekId)
      .get();

    // Filter in-memory for type and available space
    const matchingLeagues = leaguesSnapshot.docs.filter(doc => {
      const d = doc.data();
      return d.type === tier && (d.participantCount || 0) < MAX_PARTICIPANTS;
    });

    const participant: LeagueParticipant = {
      userId,
      displayName,
      avatar,
      weeklyXP: 0,
      rank: 0,
    };

    let leagueId: string;
    let league: League;

    if (matchingLeagues.length > 0) {
      // Join existing league
      const leagueDoc = matchingLeagues[0];
      leagueId = leagueDoc.id;

      await firestore().collection('leagues').doc(leagueId).update({
        participants: firestore.FieldValue.arrayUnion(participant),
        participantCount: firestore.FieldValue.increment(1),
      });

      const updated = await firestore().collection('leagues').doc(leagueId).get();
      league = { id: leagueId, ...updated.data() } as League;
    } else {
      // Create new league
      const newLeague = {
        type: tier,
        season: weekId,
        startDate: start,
        endDate: end,
        participants: [participant],
        participantCount: 1,
        maxParticipants: MAX_PARTICIPANTS,
        createdAt: new Date(),
      };

      const docRef = await firestore().collection('leagues').add(newLeague);
      leagueId = docRef.id;
      league = { id: leagueId, ...newLeague } as League;
    }

    // Update user's league reference
    await firestore().collection('users').doc(userId).update({
      leagueId,
      leagueSeason: weekId,
      leagueType: tier,
      weeklyXP: 0,
    });

    logger.log(`🏆 User ${userId} assigned to ${tier} league: ${leagueId}`);
    return league;
  } catch (error) {
    logger.error('Error assigning to league:', error);
    return null;
  }
}

// ============================================================================
// XP TRACKING
// ============================================================================

/**
 * Add weekly XP to user's league standing.
 * Called whenever user earns XP (check-in, missions, etc.).
 */
export async function addWeeklyXP(userId: string, xpAmount: number): Promise<void> {
  try {
    const weekId = getCurrentWeekId();
    const userRef = firestore().collection('users').doc(userId);
    const userDoc = await userRef.get();
    const userData = userDoc.data();

    if (userData?.leagueOptedOut) return;

    const leagueId = userData?.leagueId;
    const leagueSeason = userData?.leagueSeason;

    if (!leagueId || leagueSeason !== weekId) return;

    // Update user's weekly XP
    const newWeeklyXP = (userData?.weeklyXP || 0) + xpAmount;
    await userRef.update({ weeklyXP: newWeeklyXP });

    // Update participant XP in the league document
    const leagueRef = firestore().collection('leagues').doc(leagueId);
    const leagueDoc = await leagueRef.get();

    if (leagueDoc.exists()) {
      const participants: LeagueParticipant[] = leagueDoc.data()?.participants || [];
      const idx = participants.findIndex(p => p.userId === userId);

      if (idx >= 0) {
        participants[idx].weeklyXP = newWeeklyXP;

        // Re-rank all participants
        participants.sort((a, b) => b.weeklyXP - a.weeklyXP);
        participants.forEach((p, i) => { p.rank = i + 1; });

        await leagueRef.update({ participants });
      }
    }
  } catch (error) {
    logger.error('Error adding weekly XP:', error);
  }
}

// ============================================================================
// LEAGUE LEADERBOARD
// ============================================================================

/**
 * Get the current leaderboard for the user's league.
 */
export function getLeaderboard(userId: string): Promise<{
  participants: LeagueParticipant[];
  userRank: number;
  leagueType: LeagueType;
  weekId: string;
  daysLeft: number;
}> {
  return cachedFirestoreRead(`leaderboard:${userId}`, async () => {
    try {
      const result = await getOrJoinLeague(userId);

      if (!result.league) {
        return {
          participants: [],
          userRank: 0,
          leagueType: 'bronze' as LeagueType,
          weekId: getCurrentWeekId(),
          daysLeft: getDaysRemainingInWeek(),
        };
      }

      return {
        participants: result.league.participants,
        userRank: result.userRank,
        leagueType: result.league.type,
        weekId: result.league.season,
        daysLeft: getDaysRemainingInWeek(),
      };
    } catch (error) {
      logger.error('Error getting leaderboard:', error);
      return {
        participants: [],
        userRank: 0,
        leagueType: 'bronze' as LeagueType,
        weekId: getCurrentWeekId(),
        daysLeft: getDaysRemainingInWeek(),
      };
    }
  }, 30_000);
}

// ============================================================================
// END-OF-WEEK SETTLEMENT
// ============================================================================

/**
 * Process end-of-week results for a league.
 * Promotes top players, demotes bottom players, awards coins.
 * Should be called by a Cloud Function or scheduled task.
 */
export async function settleLeague(leagueId: string): Promise<void> {
  try {
    const leagueDoc = await firestore().collection('leagues').doc(leagueId).get();
    if (!leagueDoc.exists()) return;

    const league = leagueDoc.data() as League;
    const participants = [...league.participants].sort((a, b) => b.weeklyXP - a.weeklyXP);
    const tierIndex = TIER_ORDER.indexOf(league.type);

    for (let i = 0; i < participants.length; i++) {
      const p = participants[i];
      const rank = i + 1;
      let newTier = league.type;

      // Promotion: top PROMOTE_COUNT go up (if not already diamond)
      if (rank <= PROMOTE_COUNT && tierIndex < TIER_ORDER.length - 1) {
        newTier = TIER_ORDER[tierIndex + 1];
        p.promoted = true;
      }

      // Demotion: bottom DEMOTE_COUNT go down
      // ADHD-friendly: no demotion from bronze
      if (rank > participants.length - DEMOTE_COUNT && tierIndex > 0) {
        newTier = TIER_ORDER[tierIndex - 1];
        p.demoted = true;
      }

      // Award position coins
      const coinReward = POSITION_REWARDS[rank] || (rank <= 15 ? 20 : 10);
      await awardCoins(p.userId, coinReward, 'league', `Liga ${LEAGUE_CONFIG[league.type].label} - ${rank}o lugar`);

      // Promotion bonus
      if (p.promoted) {
        await awardCoins(p.userId, 50, 'league', `Promoção para ${LEAGUE_CONFIG[newTier].label}!`);
      }

      // Update user's tier for next week
      await firestore().collection('users').doc(p.userId).update({
        leagueType: newTier,
        lastLeagueRank: rank,
        lastLeaguePromoted: p.promoted || false,
        lastLeagueDemoted: p.demoted || false,
      });
    }

    // Mark league as settled
    await firestore().collection('leagues').doc(leagueId).update({
      settled: true,
      participants,
    });

    logger.log(`🏆 League ${leagueId} settled: ${participants.length} participants processed`);
  } catch (error) {
    logger.error('Error settling league:', error);
  }
}

// ============================================================================
// OPT IN/OUT
// ============================================================================

/**
 * Toggle league participation (permanent opt-out).
 */
export async function toggleLeagueOptOut(userId: string, optOut: boolean): Promise<void> {
  try {
    await firestore().collection('users').doc(userId).update({
      leagueOptedOut: optOut,
      leaguePausedUntil: null, // Clear any temporary pause
    });
    logger.log(`🏆 User ${userId} league opt-out: ${optOut}`);
  } catch (error) {
    logger.error('Error toggling league opt-out:', error);
  }
}

/**
 * Pause league for a specified number of weeks (ADHD-friendly).
 * Unlike opt-out, this automatically resumes after the pause period.
 */
export async function pauseLeague(userId: string, weeks: number = 1): Promise<Date> {
  try {
    const pauseUntil = new Date();
    pauseUntil.setDate(pauseUntil.getDate() + weeks * 7);
    pauseUntil.setHours(23, 59, 59, 999);

    await firestore().collection('users').doc(userId).update({
      leaguePausedUntil: pauseUntil,
      leagueOptedOut: false, // Not a permanent opt-out
    });
    logger.log(`🏆 User ${userId} paused league until ${pauseUntil.toISOString()}`);
    return pauseUntil;
  } catch (error) {
    logger.error('Error pausing league:', error);
    throw error;
  }
}

/**
 * Resume league early (cancel pause).
 */
export async function resumeLeague(userId: string): Promise<void> {
  try {
    await firestore().collection('users').doc(userId).update({
      leaguePausedUntil: null,
      leagueOptedOut: false,
    });
    logger.log(`🏆 User ${userId} resumed league early`);
  } catch (error) {
    logger.error('Error resuming league:', error);
  }
}

/**
 * Check if user's league pause has expired and auto-resume if so.
 * Returns the pause-until date if still paused, null if not paused.
 */
export async function checkLeaguePauseStatus(userId: string): Promise<Date | null> {
  try {
    const userDoc = await firestore().collection('users').doc(userId).get();
    const data = userDoc.data();

    if (!data?.leaguePausedUntil) return null;

    const pausedUntil = data.leaguePausedUntil.toDate ? data.leaguePausedUntil.toDate() : new Date(data.leaguePausedUntil);
    const now = new Date();

    if (now >= pausedUntil) {
      // Pause expired, auto-resume
      await firestore().collection('users').doc(userId).update({
        leaguePausedUntil: null,
      });
      logger.log(`🏆 User ${userId} league pause expired, auto-resumed`);
      return null;
    }

    return pausedUntil;
  } catch (error) {
    logger.error('Error checking league pause status:', error);
    return null;
  }
}

/**
 * Get the user's last week league results (for showing promotion/demotion screen).
 */
export function getLastWeekResults(userId: string): Promise<{
  rank: number;
  promoted: boolean;
  demoted: boolean;
  leagueType: LeagueType;
  coinsEarned: number;
} | null> {
  return cachedFirestoreRead(`lastWeekResults:${userId}`, async () => {
    try {
      const userDoc = await firestore().collection('users').doc(userId).get();
      const data = userDoc.data();

      if (!data?.lastLeagueRank) return null;

      const rank = data.lastLeagueRank;
      const coinReward = POSITION_REWARDS[rank] || (rank <= 15 ? 20 : 10);
      const promotionBonus = data.lastLeaguePromoted ? 50 : 0;

      return {
        rank,
        promoted: data.lastLeaguePromoted || false,
        demoted: data.lastLeagueDemoted || false,
        leagueType: data.leagueType || 'bronze',
        coinsEarned: coinReward + promotionBonus,
      };
    } catch (error) {
      logger.error('Error getting last week results:', error);
      return null;
    }
  }, 60_000);
}
