/**
 * Challenges Service
 * 1v1 friend challenges and community-wide challenges
 */

import firestore from '@react-native-firebase/firestore';
import { awardCoins, awardXP } from './gamificationService';
import logger from '../utils/logger';

// ============================================================================
// TYPES
// ============================================================================

export interface Challenge {
  id: string;
  type: 'direct' | 'community';
  title: string;
  description: string;
  emoji: string;
  requirement: number;
  requirementType: 'check_ins' | 'streak' | 'xp_earned' | 'perfect_days';
  durationDays: number;
  startDate: Date;
  endDate: Date;
  reward: { coins: number; xp: number };
  status: 'active' | 'completed' | 'expired';

  // Direct challenge fields
  challengerId?: string;
  challengerName?: string;
  opponentId?: string;
  opponentName?: string;
  challengerProgress?: number;
  opponentProgress?: number;

  // Community challenge fields
  totalParticipants?: number;
  communityProgress?: number;
  communityGoal?: number;
}

export interface ChallengeParticipant {
  userId: string;
  displayName: string;
  progress: number;
  completed: boolean;
  joinedAt: Date;
}

// ============================================================================
// CHALLENGE TEMPLATES
// ============================================================================

const WEEKLY_CHALLENGES = [
  {
    title: 'Maratona de Check-ins',
    description: 'Faca 5 check-ins esta semana',
    emoji: '🏃',
    requirement: 5,
    requirementType: 'check_ins' as const,
    reward: { coins: 20, xp: 40 },
  },
  {
    title: 'Semana Perfeita',
    description: 'Tenha 3 dias perfeitos esta semana',
    emoji: '💯',
    requirement: 3,
    requirementType: 'perfect_days' as const,
    reward: { coins: 30, xp: 60 },
  },
  {
    title: 'Caçador de XP',
    description: 'Acumule 100 XP esta semana',
    emoji: '⭐',
    requirement: 100,
    requirementType: 'xp_earned' as const,
    reward: { coins: 25, xp: 50 },
  },
  {
    title: 'Fogo na Sequencia',
    description: 'Mantenha um streak de 5 dias',
    emoji: '🔥',
    requirement: 5,
    requirementType: 'streak' as const,
    reward: { coins: 25, xp: 45 },
  },
];

// ============================================================================
// DIRECT CHALLENGES (1v1)
// ============================================================================

/**
 * Send a 1v1 challenge to a friend.
 */
export async function sendChallenge(
  challengerId: string,
  opponentId: string,
  templateIndex: number = 0
): Promise<{ success: boolean; challengeId?: string; message: string }> {
  try {
    const template = WEEKLY_CHALLENGES[templateIndex % WEEKLY_CHALLENGES.length];

    const challengerDoc = await firestore().collection('users').doc(challengerId).get();
    const opponentDoc = await firestore().collection('users').doc(opponentId).get();

    const challengerName = challengerDoc.data()?.name || challengerDoc.data()?.displayName || 'Jogador';
    const opponentName = opponentDoc.data()?.name || opponentDoc.data()?.displayName || 'Jogador';

    const now = new Date();
    const endDate = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000); // 7 days

    const challengeData = {
      type: 'direct',
      title: template.title,
      description: template.description,
      emoji: template.emoji,
      requirement: template.requirement,
      requirementType: template.requirementType,
      durationDays: 7,
      startDate: now,
      endDate,
      reward: template.reward,
      status: 'active',
      challengerId,
      challengerName,
      opponentId,
      opponentName,
      challengerProgress: 0,
      opponentProgress: 0,
      createdAt: now,
    };

    const docRef = await firestore().collection('challenges').add(challengeData);
    logger.log(`⚔️ Challenge sent: ${challengerName} vs ${opponentName}`);

    return { success: true, challengeId: docRef.id, message: 'Desafio enviado!' };
  } catch (error) {
    logger.error('Error sending challenge:', error);
    return { success: false, message: 'Erro ao enviar desafio.' };
  }
}

/**
 * Get active challenges for a user.
 */
export async function getActiveChallenges(userId: string): Promise<Challenge[]> {
  try {
    const now = new Date();

    // Challenges where user is challenger (single where to avoid composite index)
    const asChallenger = await firestore()
      .collection('challenges')
      .where('challengerId', '==', userId)
      .get();

    // Challenges where user is opponent (single where to avoid composite index)
    const asOpponent = await firestore()
      .collection('challenges')
      .where('opponentId', '==', userId)
      .get();

    // Community challenges (single where to avoid composite index)
    const communitySnap = await firestore()
      .collection('challenges')
      .where('type', '==', 'community')
      .get();

    const challenges: Challenge[] = [];

    for (const doc of [...asChallenger.docs, ...asOpponent.docs, ...communitySnap.docs]) {
      const data = doc.data();
      // Filter in-memory: status must be active and not expired
      if (data.status !== 'active') continue;
      if (data.endDate?.toDate() < now) continue;

      challenges.push({
        id: doc.id,
        ...data,
        startDate: data.startDate?.toDate() || now,
        endDate: data.endDate?.toDate() || now,
      } as Challenge);
    }

    // Deduplicate by id
    const seen = new Set<string>();
    return challenges.filter(c => {
      if (seen.has(c.id)) return false;
      seen.add(c.id);
      return true;
    });
  } catch (error) {
    logger.error('Error getting active challenges:', error);
    return [];
  }
}

/**
 * Update challenge progress after a relevant action.
 */
export async function updateChallengeProgress(
  userId: string,
  action: 'check_ins' | 'streak' | 'xp_earned' | 'perfect_days',
  value: number
): Promise<{ completedChallenges: Challenge[] }> {
  const completedChallenges: Challenge[] = [];

  try {
    const challenges = await getActiveChallenges(userId);

    for (const challenge of challenges) {
      if (challenge.requirementType !== action) continue;

      let progressField: string;
      let currentProgress: number;

      if (challenge.type === 'direct') {
        const isChallenger = challenge.challengerId === userId;
        progressField = isChallenger ? 'challengerProgress' : 'opponentProgress';
        currentProgress = isChallenger
          ? (challenge.challengerProgress || 0)
          : (challenge.opponentProgress || 0);
      } else {
        // Community - update participant's progress
        progressField = 'communityProgress';
        currentProgress = challenge.communityProgress || 0;
      }

      const newProgress = action === 'streak'
        ? value // Streak is absolute, not incremented
        : currentProgress + value;

      await firestore().collection('challenges').doc(challenge.id).update({
        [progressField]: newProgress,
      });

      // Check completion for direct challenges
      if (challenge.type === 'direct' && newProgress >= challenge.requirement) {
        completedChallenges.push(challenge);

        // Award rewards
        await awardXP(userId, challenge.reward.xp, `Desafio: ${challenge.title}`);
        await awardCoins(userId, challenge.reward.coins, 'challenge', `Desafio: ${challenge.title}`);

        // Check if both players completed (or mark winner)
        logger.log(`⚔️ Challenge completed by ${userId}: ${challenge.title}`);
      }

      // Community challenge
      if (challenge.type === 'community') {
        // Update participant record
        const participantRef = firestore()
          .collection('challenges')
          .doc(challenge.id)
          .collection('participants')
          .doc(userId);

        const pDoc = await participantRef.get();
        if (pDoc.exists()) {
          const pProgress = (pDoc.data()?.progress || 0) + (action === 'streak' ? 0 : value);
          await participantRef.update({
            progress: action === 'streak' ? value : pProgress,
            completed: (action === 'streak' ? value : pProgress) >= challenge.requirement,
          });
        } else {
          await participantRef.set({
            userId,
            progress: value,
            completed: value >= challenge.requirement,
            joinedAt: new Date(),
          });
        }
      }
    }

    return { completedChallenges };
  } catch (error) {
    logger.error('Error updating challenge progress:', error);
    return { completedChallenges: [] };
  }
}

/**
 * Create a weekly community challenge.
 */
export async function createCommunityChallenge(): Promise<string | null> {
  try {
    const template = WEEKLY_CHALLENGES[Math.floor(Math.random() * WEEKLY_CHALLENGES.length)];
    const now = new Date();
    const endDate = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);

    const docRef = await firestore().collection('challenges').add({
      type: 'community',
      title: `${template.title} (Comunidade)`,
      description: template.description,
      emoji: template.emoji,
      requirement: template.requirement,
      requirementType: template.requirementType,
      durationDays: 7,
      startDate: now,
      endDate,
      reward: { coins: template.reward.coins * 2, xp: template.reward.xp * 2 },
      status: 'active',
      totalParticipants: 0,
      communityProgress: 0,
      communityGoal: template.requirement * 50,
      createdAt: now,
    });

    logger.log(`🌍 Community challenge created: ${template.title}`);
    return docRef.id;
  } catch (error) {
    logger.error('Error creating community challenge:', error);
    return null;
  }
}

/**
 * Get available challenge templates for sending to friends.
 */
export function getChallengeTemplates() {
  return WEEKLY_CHALLENGES.map((t, i) => ({
    index: i,
    ...t,
  }));
}
