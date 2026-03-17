/**
 * Haptic Feedback Utility
 * Provides tactile feedback for key user interactions
 */

import * as Haptics from 'expo-haptics';
import { Platform } from 'react-native';
import logger from './logger';

/**
 * Light haptic feedback for button presses and minor interactions
 */
export const lightHaptic = async () => {
  if (Platform.OS === 'ios' || Platform.OS === 'android') {
    try {
      await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    } catch (error) {
      // Silently fail if haptics not supported
      logger.log('Haptic feedback not available');
    }
  }
};

/**
 * Medium haptic feedback for achievements and important events
 */
export const mediumHaptic = async () => {
  if (Platform.OS === 'ios' || Platform.OS === 'android') {
    try {
      await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    } catch (error) {
      logger.log('Haptic feedback not available');
    }
  }
};

/**
 * Heavy haptic feedback for level-ups and major achievements
 */
export const heavyHaptic = async () => {
  if (Platform.OS === 'ios' || Platform.OS === 'android') {
    try {
      await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
    } catch (error) {
      logger.log('Haptic feedback not available');
    }
  }
};

/**
 * Success haptic pattern for completed check-ins
 */
export const successHaptic = async () => {
  if (Platform.OS === 'ios' || Platform.OS === 'android') {
    try {
      await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    } catch (error) {
      logger.log('Haptic feedback not available');
    }
  }
};

/**
 * Warning haptic for errors or warnings
 */
export const warningHaptic = async () => {
  if (Platform.OS === 'ios' || Platform.OS === 'android') {
    try {
      await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
    } catch (error) {
      logger.log('Haptic feedback not available');
    }
  }
};

/**
 * Error haptic for failures
 */
export const errorHaptic = async () => {
  if (Platform.OS === 'ios' || Platform.OS === 'android') {
    try {
      await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
    } catch (error) {
      logger.log('Haptic feedback not available');
    }
  }
};

/**
 * Celebration haptic pattern (multiple pulses)
 * Perfect for level-ups and major achievements
 */
export const celebrationHaptic = async () => {
  if (Platform.OS === 'ios' || Platform.OS === 'android') {
    try {
      // First strong pulse
      await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);

      // Small delay
      await new Promise(resolve => setTimeout(resolve, 100));

      // Second medium pulse
      await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);

      // Small delay
      await new Promise(resolve => setTimeout(resolve, 100));

      // Third light pulse
      await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    } catch (error) {
      logger.log('Haptic feedback not available');
    }
  }
};

/**
 * Coin collection haptic (quick double tap)
 */
export const coinHaptic = async () => {
  if (Platform.OS === 'ios' || Platform.OS === 'android') {
    try {
      await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      await new Promise(resolve => setTimeout(resolve, 50));
      await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    } catch (error) {
      logger.log('Haptic feedback not available');
    }
  }
};

/**
 * Selection haptic for choosing options (very subtle)
 */
export const selectionHaptic = async () => {
  if (Platform.OS === 'ios' || Platform.OS === 'android') {
    try {
      await Haptics.selectionAsync();
    } catch (error) {
      logger.log('Haptic feedback not available');
    }
  }
};

/**
 * Haptic feedback for gamification events
 */
export const gamificationHaptics = {
  // Rewards
  coinEarned: coinHaptic,
  xpGained: lightHaptic,

  // Milestones
  achievementUnlocked: mediumHaptic,
  levelUp: celebrationHaptic,
  streakMilestone: heavyHaptic,
  celebration: celebrationHaptic,

  // Actions
  checkInComplete: successHaptic,
  powerUpPurchased: mediumHaptic,
  buttonPress: selectionHaptic,

  // Feedback
  success: successHaptic,
  warning: warningHaptic,
  error: errorHaptic,
};

export default gamificationHaptics;
