/**
 * Migration Utility for Existing Users
 * Initializes gamification fields for users who signed up before the system was added
 */

import firestore from '@react-native-firebase/firestore';
import { auth } from '../firebaseConfig';
import logger from './logger';

/**
 * Check if user needs gamification migration
 */
export async function needsGamificationMigration(userId: string): Promise<boolean> {
  try {
    const userDoc = await firestore()
      .collection('users')
      .doc(userId)
      .get();

    const data = userDoc.data();

    // If coins field doesn't exist, user needs migration
    return data?.coins === undefined;
  } catch (error) {
    logger.error('Error checking migration status:', error);
    return false;
  }
}

/**
 * Migrate existing user to gamification system
 */
export async function migrateUserToGamification(userId: string): Promise<boolean> {
  try {
    logger.log(`🔄 Starting gamification migration for user: ${userId}`);

    const userRef = firestore().collection('users').doc(userId);
    const userDoc = await userRef.get();

    if (!userDoc.exists()) {
      logger.error('User document does not exist');
      return false;
    }

    const existingData = userDoc.data();

    // Check if already migrated
    if (existingData?.coins !== undefined) {
      logger.log('✅ User already migrated');
      return true;
    }

    // Calculate welcome bonus based on existing progress
    const existingXP = existingData?.points || 0;
    const existingStreak = existingData?.currentStreak || 0;
    const existingCheckIns = existingData?.totalCheckIns || 0;

    // Generous welcome bonus for existing users
    let welcomeBonus = 50; // Base bonus

    // Bonus for existing progress
    if (existingStreak >= 7) welcomeBonus += 25;
    if (existingStreak >= 30) welcomeBonus += 50;
    if (existingCheckIns >= 50) welcomeBonus += 50;
    if (existingCheckIns >= 100) welcomeBonus += 100;

    logger.log(`💰 Welcome bonus: ${welcomeBonus} coins`);

    // Prepare migration data
    const migrationData = {
      // Coins (NEW)
      coins: welcomeBonus,
      coinsLifetime: welcomeBonus,
      coinsSpent: 0,

      // Stats (initialize if missing)
      totalCheckIns: existingCheckIns,
      perfectDays: existingData?.perfectDays || 0,

      // Power-ups (NEW)
      powerUps: [],

      // Achievements (NEW)
      unlockedAchievements: [],

      // Skins (NEW)
      unlockedSkins: existingData?.unlockedSkins || ['default'],
      currentSkin: existingData?.currentSkin || 'default',

      // Login tracking (NEW)
      lastLoginDate: new Date().toISOString().split('T')[0],
      loginStreak: 1,

      // Ensure other fields exist
      points: existingXP,
      currentStreak: existingStreak,
      longestStreak: existingData?.longestStreak || existingStreak,
      taskStreaks: existingData?.taskStreaks || {},
    };

    // Update user document
    await userRef.update(migrationData);

    // Log migration transaction (optional - don't fail if permissions denied)
    try {
      await firestore()
        .collection('coinTransactions')
        .add({
          userId,
          amount: welcomeBonus,
          type: 'admin_grant',
          reason: `Bem-vindo à Gamificação! 🎮 (Bônus de migração)`,
          timestamp: new Date(),
          metadata: {
            migration: true,
            existingXP,
            existingStreak,
            existingCheckIns,
          },
        });
    } catch (transactionError) {
      // Non-critical - migration still succeeds even if transaction log fails
      logger.log('⚠️ Could not log transaction (permissions), migration still succeeded');
    }

    logger.log('✅ Gamification migration completed successfully!');
    logger.log(`   - Welcome bonus: ${welcomeBonus} coins`);
    logger.log(`   - Preserved XP: ${existingXP}`);
    logger.log(`   - Preserved streak: ${existingStreak}`);

    return true;
  } catch (error) {
    logger.error('❌ Error during gamification migration:', error);
    return false;
  }
}

/**
 * Auto-check and migrate current user on app start
 */
export async function autoMigrateCurrentUser(): Promise<void> {
  try {
    const user = auth().currentUser;
    if (!user) return;

    const needsMigration = await needsGamificationMigration(user.uid);

    if (needsMigration) {
      logger.log('🔄 User needs gamification migration...');
      const success = await migrateUserToGamification(user.uid);

      if (success) {
        // You could show a welcome modal here
        logger.log('🎉 Migration completed! User received welcome bonus!');
      }
    }
  } catch (error) {
    logger.error('Error in auto-migration:', error);
  }
}

/**
 * Batch migrate all users (admin function - use with caution)
 */
export async function batchMigrateAllUsers(): Promise<{ success: number; failed: number }> {
  try {
    logger.log('🔄 Starting batch migration of all users...');

    const usersSnapshot = await firestore()
      .collection('users')
      .get();

    let successCount = 0;
    let failedCount = 0;

    for (const doc of usersSnapshot.docs) {
      const userId = doc.id;
      const needsMigration = await needsGamificationMigration(userId);

      if (needsMigration) {
        const success = await migrateUserToGamification(userId);
        if (success) {
          successCount++;
        } else {
          failedCount++;
        }
      }
    }

    logger.log(`✅ Batch migration completed:`);
    logger.log(`   - Success: ${successCount} users`);
    logger.log(`   - Failed: ${failedCount} users`);

    return { success: successCount, failed: failedCount };
  } catch (error) {
    logger.error('Error in batch migration:', error);
    return { success: 0, failed: 0 };
  }
}
