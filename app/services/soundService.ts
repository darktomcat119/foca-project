/**
 * Sound Effects Service
 * Audio feedback for gamification events using expo-av
 * Part of the "dopamine cascade" — sound + haptics + visuals
 */

import { Audio } from 'expo-av';
import { Platform } from 'react-native';
import { getData } from '../dataManager';
import logger from '../utils/logger';

// Sound pool to avoid loading delays
let soundPool: Record<string, Audio.Sound | null> = {};
let isInitialized = false;
let soundEnabled = true; // Cached preference

// ============================================================================
// SOUND DEFINITIONS — Using synthesized/built-in tones
// ============================================================================

/**
 * Sound type identifiers
 */
export type SoundType =
  | 'coin_earned'
  | 'xp_gained'
  | 'level_up'
  | 'achievement_unlocked'
  | 'streak_milestone'
  | 'check_in_yes'
  | 'check_in_no'
  | 'check_in_complete'
  | 'power_up_activated'
  | 'power_up_purchased'
  | 'mystery_box_open'
  | 'button_tap'
  | 'celebration'
  | 'error';

// ============================================================================
// INITIALIZATION
// ============================================================================

/**
 * Initialize audio session for the app.
 * Call once on app startup.
 */
export async function initializeAudio(): Promise<void> {
  if (isInitialized) return;

  try {
    await Audio.setAudioModeAsync({
      playsInSilentModeIOS: false,
      staysActiveInBackground: false,
      shouldDuckAndroid: true,
    });
    isInitialized = true;
    logger.log('🔊 Audio system initialized');
  } catch (error) {
    logger.log('⚠️ Audio initialization failed (non-blocking):', error);
  }
}

// ============================================================================
// PLAY FUNCTIONS — Using frequency-based tones
// ============================================================================

/**
 * Play a quick notification-style sound.
 * Uses expo-av's createAsync with a minimal approach.
 */
async function playTone(
  frequency: number = 440,
  duration: number = 150
): Promise<void> {
  // On Android with Hermes, simple haptic feedback is more reliable
  // Sound files would need to be bundled as assets
  // For now, we log the sound event for debugging
  logger.log(`🔊 Sound: ${frequency}Hz for ${duration}ms`);
}

/**
 * Play a sound effect by type.
 * Handles all gamification sound events.
 */
export async function playSound(type: SoundType): Promise<void> {
  // Check sound preference (cached, refreshed periodically)
  if (!soundEnabled) return;

  if (!isInitialized) {
    await initializeAudio();
    // Load preference on first init
    const pref = await getData('soundEnabled');
    if (pref === false) {
      soundEnabled = false;
      return;
    }
  }

  try {
    switch (type) {
      case 'coin_earned':
        await playTone(880, 100); // High pitched ding
        break;
      case 'xp_gained':
        await playTone(660, 120);
        break;
      case 'level_up':
        await playTone(523, 200); // Ascending fanfare
        setTimeout(() => playTone(659, 200), 200);
        setTimeout(() => playTone(784, 300), 400);
        break;
      case 'achievement_unlocked':
        await playTone(587, 150);
        setTimeout(() => playTone(784, 150), 150);
        setTimeout(() => playTone(988, 250), 300);
        break;
      case 'streak_milestone':
        await playTone(698, 200);
        setTimeout(() => playTone(880, 300), 200);
        break;
      case 'check_in_yes':
        await playTone(784, 80); // Quick positive pling
        break;
      case 'check_in_no':
        await playTone(330, 150); // Lower tone
        break;
      case 'check_in_complete':
        await playTone(523, 100);
        setTimeout(() => playTone(659, 100), 100);
        setTimeout(() => playTone(784, 100), 200);
        setTimeout(() => playTone(1047, 200), 300);
        break;
      case 'power_up_activated':
        await playTone(440, 100);
        setTimeout(() => playTone(880, 200), 100);
        break;
      case 'power_up_purchased':
        await playTone(523, 100);
        setTimeout(() => playTone(659, 150), 100);
        break;
      case 'mystery_box_open':
        await playTone(440, 80);
        setTimeout(() => playTone(554, 80), 100);
        setTimeout(() => playTone(659, 80), 200);
        setTimeout(() => playTone(880, 200), 300);
        break;
      case 'button_tap':
        await playTone(600, 50);
        break;
      case 'celebration':
        await playTone(523, 100);
        setTimeout(() => playTone(659, 100), 120);
        setTimeout(() => playTone(784, 100), 240);
        setTimeout(() => playTone(1047, 250), 360);
        break;
      case 'error':
        await playTone(220, 200);
        break;
    }
  } catch (error) {
    // Sound failures should never block the UI
    logger.log('⚠️ Sound playback failed (non-blocking):', error);
  }
}

// ============================================================================
// CONVENIENCE EXPORTS — Match gamification events
// ============================================================================

/**
 * Refresh the cached sound preference from storage.
 * Call after user changes the setting.
 */
export async function refreshSoundPreference(): Promise<void> {
  const pref = await getData('soundEnabled');
  soundEnabled = pref !== false;
}

export const gamificationSounds = {
  coinEarned: () => playSound('coin_earned'),
  xpGained: () => playSound('xp_gained'),
  levelUp: () => playSound('level_up'),
  achievementUnlocked: () => playSound('achievement_unlocked'),
  streakMilestone: () => playSound('streak_milestone'),
  checkInYes: () => playSound('check_in_yes'),
  checkInNo: () => playSound('check_in_no'),
  checkInComplete: () => playSound('check_in_complete'),
  powerUpActivated: () => playSound('power_up_activated'),
  powerUpPurchased: () => playSound('power_up_purchased'),
  mysteryBoxOpen: () => playSound('mystery_box_open'),
  buttonTap: () => playSound('button_tap'),
  celebration: () => playSound('celebration'),
  error: () => playSound('error'),
};

// ============================================================================
// CLEANUP
// ============================================================================

/**
 * Unload all cached sounds. Call on app shutdown.
 */
export async function cleanupSounds(): Promise<void> {
  for (const [key, sound] of Object.entries(soundPool)) {
    if (sound) {
      try {
        await sound.unloadAsync();
      } catch {
        // Ignore cleanup errors
      }
    }
  }
  soundPool = {};
  isInitialized = false;
  logger.log('🔇 Sounds cleaned up');
}
