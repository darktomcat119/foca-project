/**
 * Push Notification Service
 * Handles daily reminders, streak warnings, and re-engagement notifications
 * Features: smart timing, learned check-in patterns, quiet hours
 * Uses expo-notifications
 */

import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';
import firestore from '@react-native-firebase/firestore';
import logger from '../utils/logger';

// ============================================================================
// CONFIGURATION
// ============================================================================

// Configure notification handler
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: true,
    shouldShowBanner: true,
    shouldShowList: true,
  }),
});

// Notification channel IDs for Android
const CHANNELS = {
  DAILY_REMINDER: 'daily-reminder',
  STREAK_WARNING: 'streak-warning',
  RE_ENGAGEMENT: 're-engagement',
  ACHIEVEMENTS: 'achievements',
} as const;

// Default quiet hours (11 PM - 7 AM)
const DEFAULT_QUIET_START = 23;
const DEFAULT_QUIET_END = 7;

// ============================================================================
// PERMISSIONS
// ============================================================================

/**
 * Request notification permissions.
 * Returns true if granted.
 */
export async function requestNotificationPermissions(): Promise<boolean> {
  try {
    const { status: existingStatus } = await Notifications.getPermissionsAsync();
    let finalStatus = existingStatus;

    if (existingStatus !== 'granted') {
      const { status } = await Notifications.requestPermissionsAsync();
      finalStatus = status;
    }

    if (finalStatus !== 'granted') {
      logger.log('⚠️ Notification permissions not granted');
      return false;
    }

    // Set up Android notification channels
    if (Platform.OS === 'android') {
      await setupAndroidChannels();
    }

    logger.log('🔔 Notification permissions granted');
    return true;
  } catch (error) {
    logger.error('Error requesting notification permissions:', error);
    return false;
  }
}

/**
 * Set up Android notification channels.
 */
async function setupAndroidChannels(): Promise<void> {
  await Notifications.setNotificationChannelAsync(CHANNELS.DAILY_REMINDER, {
    name: 'Lembrete Diário',
    description: 'Lembrete para fazer seu check-in diário',
    importance: Notifications.AndroidImportance.HIGH,
    sound: 'default',
    vibrationPattern: [0, 250, 250, 250],
  });

  await Notifications.setNotificationChannelAsync(CHANNELS.STREAK_WARNING, {
    name: 'Alerta de Sequência',
    description: 'Aviso quando sua sequência está em risco',
    importance: Notifications.AndroidImportance.MAX,
    sound: 'default',
    vibrationPattern: [0, 500, 250, 500],
  });

  await Notifications.setNotificationChannelAsync(CHANNELS.RE_ENGAGEMENT, {
    name: 'Sentimos sua Falta',
    description: 'Lembrete gentil para voltar ao app',
    importance: Notifications.AndroidImportance.DEFAULT,
    sound: 'default',
  });

  await Notifications.setNotificationChannelAsync(CHANNELS.ACHIEVEMENTS, {
    name: 'Conquistas',
    description: 'Notificações sobre conquistas e marcos',
    importance: Notifications.AndroidImportance.HIGH,
    sound: 'default',
  });
}

// ============================================================================
// DAILY REMINDER
// ============================================================================

const DAILY_REMINDER_MESSAGES = [
  { title: 'Hora do Check-in! 🦭', body: 'Sua foca está esperando por você. Vamos manter o ritmo?' },
  { title: 'Bom dia! ☀️', body: 'Suas tarefas de hoje estão prontas. Que tal um check-in rápido?' },
  { title: 'Você lembrou? 📋', body: 'Seu check-in diário está esperando. Só leva 3 minutos!' },
  { title: 'Foca te chama! 🦭', body: 'Não esqueça de registrar seu dia. Cada dia conta!' },
  { title: 'Vamos lá! 💪', body: 'Um check-in rápido para manter seu progresso. Você consegue!' },
];

/**
 * Schedule the daily check-in reminder.
 * @param hour Hour (0-23)
 * @param minute Minute (0-59)
 * @param userId Optional userId for quiet hours check
 */
export async function scheduleDailyReminder(
  hour: number = 20,
  minute: number = 0,
  userId?: string
): Promise<string | null> {
  try {
    // Cancel existing daily reminders first
    await cancelDailyReminder();

    const randomMsg = DAILY_REMINDER_MESSAGES[Math.floor(Math.random() * DAILY_REMINDER_MESSAGES.length)];

    const id = await Notifications.scheduleNotificationAsync({
      content: {
        title: randomMsg.title,
        body: randomMsg.body,
        data: { type: 'daily_reminder' },
        ...(Platform.OS === 'android' && { channelId: CHANNELS.DAILY_REMINDER }),
      },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.DAILY,
        hour,
        minute,
      },
    });

    logger.log(`🔔 Daily reminder scheduled at ${hour}:${String(minute).padStart(2, '0')}`);
    return id;
  } catch (error) {
    logger.error('Error scheduling daily reminder:', error);
    return null;
  }
}

/**
 * Cancel all daily reminders.
 */
export async function cancelDailyReminder(): Promise<void> {
  try {
    const scheduled = await Notifications.getAllScheduledNotificationsAsync();
    for (const notif of scheduled) {
      if (notif.content.data?.type === 'daily_reminder') {
        await Notifications.cancelScheduledNotificationAsync(notif.identifier);
      }
    }
  } catch (error) {
    logger.error('Error canceling daily reminder:', error);
  }
}

// ============================================================================
// SMART TIMING — Learn user's check-in patterns
// ============================================================================

/**
 * Record when the user does a check-in to learn their pattern.
 * Stores the hour in a rolling array of last 14 check-in times.
 */
export async function learnCheckInPattern(userId: string): Promise<void> {
  try {
    const now = new Date();
    const hour = now.getHours();
    const minute = now.getMinutes();

    const userRef = firestore().collection('users').doc(userId);
    const doc = await userRef.get();
    const data = doc.data();

    const checkInTimes: number[] = data?.checkInTimesHistory ?? [];
    // Store as decimal hour (e.g. 14.5 = 2:30 PM)
    checkInTimes.push(hour + minute / 60);

    // Keep only last 14 entries
    const trimmed = checkInTimes.slice(-14);

    await userRef.update({
      checkInTimesHistory: trimmed,
      lastCheckInHour: hour,
      lastCheckInMinute: minute,
    });
  } catch (error) {
    logger.error('Error learning check-in pattern:', error);
  }
}

/**
 * Get the user's typical check-in time based on their history.
 * Returns { hour, minute } or null if not enough data.
 */
export async function getOptimalReminderTime(
  userId: string
): Promise<{ hour: number; minute: number } | null> {
  try {
    const doc = await firestore().collection('users').doc(userId).get();
    const data = doc.data();
    const times: number[] = data?.checkInTimesHistory ?? [];

    if (times.length < 3) return null; // Need at least 3 data points

    // Calculate average check-in time
    const avg = times.reduce((sum, t) => sum + t, 0) / times.length;

    // Send reminder 30 minutes before their usual time
    let reminderDecimal = avg - 0.5;
    if (reminderDecimal < 0) reminderDecimal += 24;

    const hour = Math.floor(reminderDecimal);
    const minute = Math.round((reminderDecimal - hour) * 60);

    return { hour, minute: Math.min(minute, 59) };
  } catch (error) {
    logger.error('Error getting optimal reminder time:', error);
    return null;
  }
}

/**
 * Calculate smart streak warning time: 2 hours after user's typical check-in.
 * If user usually checks in at 10 AM, streak warning at 12 PM (midday nudge).
 * Falls back to 9 PM if no data.
 */
async function getSmartStreakWarningTime(
  userId: string
): Promise<{ hour: number; minute: number }> {
  try {
    const doc = await firestore().collection('users').doc(userId).get();
    const data = doc.data();
    const times: number[] = data?.checkInTimesHistory ?? [];

    if (times.length < 3) return { hour: 21, minute: 0 }; // Default 9 PM

    const avg = times.reduce((sum, t) => sum + t, 0) / times.length;

    // Streak warning = 2 hours after their usual check-in time
    let warningDecimal = avg + 2;
    if (warningDecimal >= 24) warningDecimal -= 24;

    // Clamp: don't send warnings after 10 PM or before 8 AM
    if (warningDecimal >= 22 || warningDecimal < 8) {
      warningDecimal = 21; // Fall back to 9 PM
    }

    const hour = Math.floor(warningDecimal);
    const minute = Math.round((warningDecimal - hour) * 60);

    return { hour, minute: Math.min(minute, 59) };
  } catch (error) {
    return { hour: 21, minute: 0 };
  }
}

// ============================================================================
// QUIET HOURS
// ============================================================================

export interface QuietHoursConfig {
  enabled: boolean;
  startHour: number; // 0-23
  endHour: number;   // 0-23
}

/**
 * Save user's quiet hours preference.
 */
export async function saveQuietHours(
  userId: string,
  config: QuietHoursConfig
): Promise<void> {
  try {
    await firestore().collection('users').doc(userId).update({
      quietHours: config,
    });
    logger.log(`🔕 Quiet hours saved: ${config.startHour}:00 - ${config.endHour}:00 (${config.enabled ? 'on' : 'off'})`);
  } catch (error) {
    logger.error('Error saving quiet hours:', error);
  }
}

/**
 * Get user's quiet hours config.
 */
export async function getQuietHours(userId: string): Promise<QuietHoursConfig> {
  try {
    const doc = await firestore().collection('users').doc(userId).get();
    const data = doc.data();
    return data?.quietHours ?? { enabled: true, startHour: DEFAULT_QUIET_START, endHour: DEFAULT_QUIET_END };
  } catch {
    return { enabled: true, startHour: DEFAULT_QUIET_START, endHour: DEFAULT_QUIET_END };
  }
}

/**
 * Check if a given hour falls within quiet hours.
 */
function isInQuietHours(hour: number, config: QuietHoursConfig): boolean {
  if (!config.enabled) return false;

  if (config.startHour > config.endHour) {
    // Wraps midnight: e.g. 23:00 → 07:00
    return hour >= config.startHour || hour < config.endHour;
  }
  return hour >= config.startHour && hour < config.endHour;
}

/**
 * Adjust a notification hour to respect quiet hours.
 * If the hour falls in quiet hours, shifts to the end of quiet hours.
 */
function adjustForQuietHours(
  hour: number,
  minute: number,
  config: QuietHoursConfig
): { hour: number; minute: number } {
  if (!isInQuietHours(hour, config)) return { hour, minute };

  // Shift to the end of quiet hours
  return { hour: config.endHour, minute: 0 };
}

// ============================================================================
// STREAK WARNING
// ============================================================================

const STREAK_WARNING_MESSAGES = [
  { title: 'Sua sequência está em risco! 🔥', body: 'Faltam poucas horas para manter sua sequência. Faça seu check-in agora!' },
  { title: 'Não perca sua sequência! ⚠️', body: 'Você trabalhou duro para chegar até aqui. Um check-in rápido salva tudo!' },
  { title: 'Alerta de sequência! 🚨', body: 'Sua sequência vai acabar em breve. Clique aqui para fazer seu check-in!' },
];

/**
 * Schedule streak warning notification.
 * Uses smart timing: 2 hours after user's typical check-in time.
 * Falls back to 9 PM if no pattern data available.
 * @param userId Optional userId to enable smart timing
 */
export async function scheduleStreakWarning(userId?: string): Promise<string | null> {
  try {
    // Cancel existing streak warnings
    await cancelStreakWarning();

    const randomMsg = STREAK_WARNING_MESSAGES[Math.floor(Math.random() * STREAK_WARNING_MESSAGES.length)];

    // Get smart timing based on user's pattern
    let warningTime = { hour: 21, minute: 0 };
    if (userId) {
      warningTime = await getSmartStreakWarningTime(userId);

      // Respect quiet hours
      const quietConfig = await getQuietHours(userId);
      warningTime = adjustForQuietHours(warningTime.hour, warningTime.minute, quietConfig);
    }

    const id = await Notifications.scheduleNotificationAsync({
      content: {
        title: randomMsg.title,
        body: randomMsg.body,
        data: { type: 'streak_warning' },
        ...(Platform.OS === 'android' && { channelId: CHANNELS.STREAK_WARNING }),
      },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.DAILY,
        hour: warningTime.hour,
        minute: warningTime.minute,
      },
    });

    logger.log(`🔔 Streak warning scheduled at ${warningTime.hour}:${String(warningTime.minute).padStart(2, '0')}`);
    return id;
  } catch (error) {
    logger.error('Error scheduling streak warning:', error);
    return null;
  }
}

/**
 * Cancel streak warning notifications.
 */
export async function cancelStreakWarning(): Promise<void> {
  try {
    const scheduled = await Notifications.getAllScheduledNotificationsAsync();
    for (const notif of scheduled) {
      if (notif.content.data?.type === 'streak_warning') {
        await Notifications.cancelScheduledNotificationAsync(notif.identifier);
      }
    }
  } catch (error) {
    logger.error('Error canceling streak warning:', error);
  }
}

// ============================================================================
// RE-ENGAGEMENT ("Sentimos sua Falta")
// ============================================================================

const RE_ENGAGEMENT_MESSAGES = [
  { days: 2, title: 'Sentimos sua falta! 🦭', body: 'Você não fez check-in ontem. Volte hoje e recomece!' },
  { days: 3, title: 'Sua foca está triste 😢', body: 'Já fazem 3 dias... Que tal voltar com tudo hoje?' },
  { days: 7, title: 'Uma semana já? 🤔', body: 'Não é tarde para recomeçar! Seu progresso ainda está aqui.' },
  { days: 14, title: 'Estamos esperando você! 💙', body: 'Duas semanas? Sem problemas. Volte quando puder, estamos aqui!' },
  { days: 30, title: 'Volta pra gente! 🌟', body: 'Faz um mês! Sua jornada não acabou. Um novo começo te espera.' },
];

/**
 * Schedule re-engagement notifications for when user goes inactive.
 * Should be called after each successful check-in.
 */
export async function scheduleReEngagement(): Promise<void> {
  try {
    // Cancel existing re-engagement notifications
    await cancelReEngagement();

    for (const msg of RE_ENGAGEMENT_MESSAGES) {
      await Notifications.scheduleNotificationAsync({
        content: {
          title: msg.title,
          body: msg.body,
          data: { type: 're_engagement', daysInactive: msg.days },
          ...(Platform.OS === 'android' && { channelId: CHANNELS.RE_ENGAGEMENT }),
        },
        trigger: {
          type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL,
          seconds: msg.days * 24 * 60 * 60,
          repeats: false,
        },
      });
    }

    logger.log('🔔 Re-engagement notifications scheduled');
  } catch (error) {
    logger.error('Error scheduling re-engagement:', error);
  }
}

/**
 * Cancel all re-engagement notifications.
 * Called when user does a check-in (then reschedule).
 */
export async function cancelReEngagement(): Promise<void> {
  try {
    const scheduled = await Notifications.getAllScheduledNotificationsAsync();
    for (const notif of scheduled) {
      if (notif.content.data?.type === 're_engagement') {
        await Notifications.cancelScheduledNotificationAsync(notif.identifier);
      }
    }
  } catch (error) {
    logger.error('Error canceling re-engagement:', error);
  }
}

// ============================================================================
// ACHIEVEMENT NOTIFICATION
// ============================================================================

/**
 * Send an immediate notification for a newly unlocked achievement.
 */
export async function notifyAchievement(
  achievementName: string,
  achievementIcon: string
): Promise<void> {
  try {
    await Notifications.scheduleNotificationAsync({
      content: {
        title: `Conquista Desbloqueada! ${achievementIcon}`,
        body: `Você ganhou: ${achievementName}`,
        data: { type: 'achievement' },
        ...(Platform.OS === 'android' && { channelId: CHANNELS.ACHIEVEMENTS }),
      },
      trigger: null, // Immediate
    });
  } catch (error) {
    logger.error('Error sending achievement notification:', error);
  }
}

// ============================================================================
// SETUP — Call once after user grants permissions
// ============================================================================

/**
 * Set up all notification schedules for the user.
 * If userId is provided, uses smart timing from learned patterns.
 * @param reminderHour Hour for daily reminder (default 20 = 8 PM)
 * @param reminderMinute Minute for daily reminder (default 0)
 * @param userId Optional userId for smart timing and quiet hours
 */
export async function setupAllNotifications(
  reminderHour: number = 20,
  reminderMinute: number = 0,
  userId?: string
): Promise<void> {
  const hasPermission = await requestNotificationPermissions();
  if (!hasPermission) return;

  // If user has enough history, use learned optimal time
  if (userId) {
    const optimalTime = await getOptimalReminderTime(userId);
    if (optimalTime) {
      const quietConfig = await getQuietHours(userId);
      const adjusted = adjustForQuietHours(optimalTime.hour, optimalTime.minute, quietConfig);
      reminderHour = adjusted.hour;
      reminderMinute = adjusted.minute;
      logger.log(`🧠 Using learned optimal reminder time: ${adjusted.hour}:${String(adjusted.minute).padStart(2, '0')}`);
    }
  }

  await scheduleDailyReminder(reminderHour, reminderMinute);
  await scheduleStreakWarning(userId);
  await scheduleReEngagement();

  logger.log('🔔 All notifications set up');
}

/**
 * Refresh notifications after a successful check-in.
 * Resets re-engagement timers and learns the check-in time.
 * @param userId Optional userId for pattern learning and smart timing
 */
export async function onCheckInComplete(userId?: string): Promise<void> {
  // Learn the check-in time to improve future notifications
  if (userId) {
    await learnCheckInPattern(userId);
  }

  // Cancel today's streak warning (user already checked in)
  await cancelStreakWarning();

  // Reschedule re-engagement (reset the inactivity timers)
  await scheduleReEngagement();

  // Reschedule streak warning for tomorrow with smart timing
  await scheduleStreakWarning(userId);
}

// ============================================================================
// SAVE USER PREFERENCE
// ============================================================================

/**
 * Save user's preferred reminder time to Firestore.
 */
export async function saveReminderPreference(
  userId: string,
  hour: number,
  minute: number
): Promise<void> {
  try {
    await firestore().collection('users').doc(userId).update({
      reminderHour: hour,
      reminderMinute: minute,
    });

    // Reschedule with new time
    await scheduleDailyReminder(hour, minute);

    logger.log(`🔔 Reminder preference saved: ${hour}:${String(minute).padStart(2, '0')}`);
  } catch (error) {
    logger.error('Error saving reminder preference:', error);
  }
}
