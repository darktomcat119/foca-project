/**
 * Special Events Service
 * Time-limited events with multipliers, challenges, and themed rewards
 */

import firestore from '@react-native-firebase/firestore';
import { GameEvent } from '../types/gamification';
import logger from '../utils/logger';

// ============================================================================
// EVENT TEMPLATES
// ============================================================================

export interface EventTemplate {
  id: string;
  name: string;
  description: string;
  emoji: string;
  type: GameEvent['type'];
  multiplier: number;
  durationHours: number;
  colors: [string, string];
}

export const EVENT_TEMPLATES: EventTemplate[] = [
  {
    id: 'double-xp-weekend',
    name: 'Fim de Semana XP Duplo',
    description: 'Ganhe o dobro de XP em todos os check-ins!',
    emoji: '⚡',
    type: 'xp_boost',
    multiplier: 2,
    durationHours: 48,
    colors: ['#7C4DFF', '#B388FF'],
  },
  {
    id: 'triple-coins',
    name: 'Chuva de Moedas',
    description: 'Moedas triplicadas durante o evento!',
    emoji: '🪙',
    type: 'coin_boost',
    multiplier: 3,
    durationHours: 24,
    colors: ['#FFB300', '#FFD54F'],
  },
  {
    id: 'streak-recovery',
    name: 'Semana de Recuperacao',
    description: 'Reparo de sequencia com desconto! Apenas 5 moedas.',
    emoji: '🔧',
    type: 'special',
    multiplier: 1,
    durationHours: 168, // 7 days
    colors: ['#FF7043', '#FFAB91'],
  },
  {
    id: 'community-challenge',
    name: 'Desafio da Comunidade',
    description: 'Todos juntos! Acumule XP coletivo para recompensas.',
    emoji: '🌍',
    type: 'challenge',
    multiplier: 1.5,
    durationHours: 72,
    colors: ['#26A69A', '#80CBC4'],
  },
  {
    id: 'perfect-week',
    name: 'Semana Perfeita',
    description: 'Complete todos os check-ins esta semana e ganhe bonus!',
    emoji: '💎',
    type: 'special',
    multiplier: 1,
    durationHours: 168,
    colors: ['#AB47BC', '#CE93D8'],
  },
];

// ============================================================================
// EVENT MANAGEMENT
// ============================================================================

/**
 * Get all currently active events.
 */
export async function getActiveEvents(): Promise<(GameEvent & { emoji: string; colors: [string, string] })[]> {
  try {
    const now = new Date();
    // Single where to avoid composite index; filter endDate in-memory
    const snapshot = await firestore()
      .collection('events')
      .where('active', '==', true)
      .get();

    return snapshot.docs
      .map(doc => {
        const data = doc.data();
        const template = EVENT_TEMPLATES.find(t => t.id === data.templateId);
        return {
          id: doc.id,
          name: data.name,
          description: data.description,
          type: data.type,
          multiplier: data.multiplier || 1,
          startDate: data.startDate?.toDate() || now,
          endDate: data.endDate?.toDate() || now,
          active: true,
          emoji: template?.emoji || '🎉',
          colors: template?.colors || ['#7C4DFF', '#B388FF'],
        };
      })
      .filter(e => e.endDate > now && e.startDate <= now); // Filter not-expired + started events
  } catch {
    // Events collection may not exist yet or rules deny access — normal for new users
    return [];
  }
}

/**
 * Get the current XP multiplier from active events.
 */
export async function getEventXPMultiplier(): Promise<number> {
  try {
    const events = await getActiveEvents();
    const xpEvents = events.filter(e => e.type === 'xp_boost');
    if (xpEvents.length === 0) return 1;
    return Math.max(...xpEvents.map(e => e.multiplier || 1));
  } catch {
    return 1;
  }
}

/**
 * Get the current coin multiplier from active events.
 */
export async function getEventCoinMultiplier(): Promise<number> {
  try {
    const events = await getActiveEvents();
    const coinEvents = events.filter(e => e.type === 'coin_boost');
    if (coinEvents.length === 0) return 1;
    return Math.max(...coinEvents.map(e => e.multiplier || 1));
  } catch {
    return 1;
  }
}

/**
 * Check if streak recovery event is active (discounted repair).
 */
export async function isStreakRecoveryActive(): Promise<boolean> {
  try {
    const events = await getActiveEvents();
    return events.some(e => e.type === 'special' && e.name.includes('Recuperacao'));
  } catch {
    return false;
  }
}

/**
 * Create a new event (admin function, can be called from Firestore console too).
 */
export async function createEvent(templateId: string): Promise<string | null> {
  try {
    const template = EVENT_TEMPLATES.find(t => t.id === templateId);
    if (!template) return null;

    const now = new Date();
    const endDate = new Date(now.getTime() + template.durationHours * 60 * 60 * 1000);

    const docRef = await firestore().collection('events').add({
      templateId: template.id,
      name: template.name,
      description: template.description,
      type: template.type,
      multiplier: template.multiplier,
      startDate: now,
      endDate,
      active: true,
      createdAt: now,
    });

    logger.log(`🎉 Event created: ${template.name} (ends ${endDate.toISOString()})`);
    return docRef.id;
  } catch (error) {
    logger.error('Error creating event:', error);
    return null;
  }
}

/**
 * Get time remaining for an event as a formatted string.
 */
export function getEventTimeRemaining(endDate: Date): string {
  const now = new Date();
  const diff = endDate.getTime() - now.getTime();
  if (diff <= 0) return 'Encerrado';

  const hours = Math.floor(diff / (1000 * 60 * 60));
  const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));

  if (hours >= 24) {
    const days = Math.floor(hours / 24);
    return `${days}d ${hours % 24}h restantes`;
  }
  return `${hours}h ${minutes}min restantes`;
}

/**
 * Track user participation in an event.
 */
export async function trackEventParticipation(
  userId: string,
  eventId: string,
  xpEarned: number
): Promise<void> {
  try {
    const participantRef = firestore()
      .collection('events')
      .doc(eventId)
      .collection('participants')
      .doc(userId);

    const doc = await participantRef.get();

    if (doc.exists()) {
      await participantRef.update({
        totalXP: firestore.FieldValue.increment(xpEarned),
        checkIns: firestore.FieldValue.increment(1),
        lastActivity: new Date(),
      });
    } else {
      await participantRef.set({
        userId,
        totalXP: xpEarned,
        checkIns: 1,
        joinedAt: new Date(),
        lastActivity: new Date(),
      });
    }
  } catch (error) {
    logger.error('Error tracking event participation:', error);
  }
}
