/**
 * Friends System Service
 * Add friends, view activity feed, send cheers
 */

import firestore from '@react-native-firebase/firestore';
import { cachedFirestoreRead, invalidateFirestoreCache } from '../dataManager';
import logger from '../utils/logger';

// ============================================================================
// TYPES
// ============================================================================

export interface FriendProfile {
  userId: string;
  displayName: string;
  avatar: string;
  currentStreak: number;
  level: number;
  leagueType?: string;
  lastCheckIn?: string; // ISO date
}

export interface FriendRequest {
  id: string;
  fromUserId: string;
  fromName: string;
  fromAvatar: string;
  toUserId: string;
  status: 'pending' | 'accepted' | 'rejected';
  createdAt: Date;
}

export interface ActivityFeedItem {
  id: string;
  userId: string;
  displayName: string;
  avatar: string;
  type: 'streak' | 'level_up' | 'achievement' | 'perfect_day' | 'league_promotion';
  message: string;
  timestamp: Date;
}

// ============================================================================
// FRIEND CODE
// ============================================================================

/**
 * Generate a unique friend code for the user (6 chars alphanumeric).
 */
export async function getOrCreateFriendCode(userId: string): Promise<string> {
  try {
    const userRef = firestore().collection('users').doc(userId);
    const userDoc = await userRef.get();
    const data = userDoc.data();

    if (data?.friendCode) {
      return data.friendCode;
    }

    // Generate unique code
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; // No I,O,0,1 to avoid confusion
    let code = '';
    for (let i = 0; i < 6; i++) {
      code += chars.charAt(Math.floor(Math.random() * chars.length));
    }

    await userRef.update({ friendCode: code });
    return code;
  } catch (error) {
    logger.error('Error getting friend code:', error);
    return '';
  }
}

// ============================================================================
// FRIEND REQUESTS
// ============================================================================

/**
 * Send a friend request by friend code.
 */
export async function sendFriendRequest(
  fromUserId: string,
  friendCode: string
): Promise<{ success: boolean; message: string }> {
  try {
    // Find user by friend code
    const usersQuery = await firestore()
      .collection('users')
      .where('friendCode', '==', friendCode.toUpperCase())
      .limit(1)
      .get();

    if (usersQuery.empty) {
      return { success: false, message: 'Codigo de amigo nao encontrado.' };
    }

    const targetUser = usersQuery.docs[0];
    const targetUserId = targetUser.id;

    if (targetUserId === fromUserId) {
      return { success: false, message: 'Voce nao pode adicionar a si mesmo!' };
    }

    // Check if already friends
    const existingFriend = await firestore()
      .collection('users')
      .doc(fromUserId)
      .collection('friends')
      .doc(targetUserId)
      .get();

    if (existingFriend.exists()) {
      return { success: false, message: 'Voces ja sao amigos!' };
    }

    // Check for existing pending request (single where to avoid composite index)
    const existingRequest = await firestore()
      .collection('friendRequests')
      .where('fromUserId', '==', fromUserId)
      .get();

    const hasPending = existingRequest.docs.some(doc => {
      const d = doc.data();
      return d.toUserId === targetUserId && d.status === 'pending';
    });

    if (hasPending) {
      return { success: false, message: 'Solicitacao ja enviada!' };
    }

    // Get sender info
    const fromUser = await firestore().collection('users').doc(fromUserId).get();
    const fromData = fromUser.data();

    // Create request
    await firestore().collection('friendRequests').add({
      fromUserId,
      fromName: fromData?.name || fromData?.displayName || 'Jogador',
      fromAvatar: fromData?.avatar || '',
      toUserId: targetUserId,
      status: 'pending',
      createdAt: new Date(),
    });

    return { success: true, message: 'Solicitacao enviada!' };
  } catch (error) {
    logger.error('Error sending friend request:', error);
    return { success: false, message: 'Erro ao enviar solicitacao.' };
  }
}

/**
 * Get pending friend requests for the user.
 */
export function getPendingRequests(userId: string): Promise<FriendRequest[]> {
  return cachedFirestoreRead(`pendingRequests:${userId}`, async () => {
    try {
      // Use single where clause to avoid composite index requirement
      const snapshot = await firestore()
        .collection('friendRequests')
        .where('toUserId', '==', userId)
        .get();

      const requests = snapshot.docs
        .filter(doc => doc.data().status === 'pending')
        .map(doc => ({
          id: doc.id,
          ...doc.data(),
          createdAt: doc.data().createdAt?.toDate() || new Date(),
        })) as FriendRequest[];

      // Sort in-memory to avoid composite index requirement
      return requests.sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
    } catch (error) {
      logger.error('Error getting pending requests:', error);
      return [];
    }
  }, 15_000);
}

/**
 * Accept or reject a friend request.
 */
export async function respondToRequest(
  requestId: string,
  accept: boolean
): Promise<void> {
  try {
    const requestRef = firestore().collection('friendRequests').doc(requestId);
    const requestDoc = await requestRef.get();
    const data = requestDoc.data();

    if (!data) return;

    if (accept) {
      const { fromUserId, toUserId, fromName, fromAvatar } = data;

      // Get receiver info
      const toUser = await firestore().collection('users').doc(toUserId).get();
      const toData = toUser.data();

      // Add to both users' friend lists
      const batch = firestore().batch();

      batch.set(
        firestore().collection('users').doc(fromUserId).collection('friends').doc(toUserId),
        {
          userId: toUserId,
          displayName: toData?.name || toData?.displayName || 'Jogador',
          avatar: toData?.avatar || '',
          addedAt: new Date(),
        }
      );

      batch.set(
        firestore().collection('users').doc(toUserId).collection('friends').doc(fromUserId),
        {
          userId: fromUserId,
          displayName: fromName,
          avatar: fromAvatar,
          addedAt: new Date(),
        }
      );

      batch.update(requestRef, { status: 'accepted' });
      await batch.commit();

      invalidateFirestoreCache(`friendsList:${fromUserId}`);
      invalidateFirestoreCache(`friendsList:${toUserId}`);
      invalidateFirestoreCache(`friendCount:${fromUserId}`);
      invalidateFirestoreCache(`friendCount:${toUserId}`);
      invalidateFirestoreCache(`pendingRequests:${toUserId}`);
      logger.log(`👥 Friendship created: ${fromUserId} <-> ${toUserId}`);
    } else {
      await requestRef.update({ status: 'rejected' });
      invalidateFirestoreCache(`pendingRequests:${data.toUserId}`);
    }
  } catch (error) {
    logger.error('Error responding to request:', error);
  }
}

// ============================================================================
// FRIENDS LIST
// ============================================================================

/**
 * Get friends list with live stats.
 */
export function getFriendsList(userId: string): Promise<FriendProfile[]> {
  return cachedFirestoreRead(`friendsList:${userId}`, async () => {
    try {
      const friendsSnapshot = await firestore()
        .collection('users')
        .doc(userId)
        .collection('friends')
        .get();

      if (friendsSnapshot.empty) return [];

      const friends: FriendProfile[] = [];

      for (const friendDoc of friendsSnapshot.docs) {
        const friendId = friendDoc.id;
        const userDoc = await firestore().collection('users').doc(friendId).get();
        const data = userDoc.data();

        if (data) {
          const level = data.level || Math.floor((data.points || 0) / 100) + 1;
          friends.push({
            userId: friendId,
            displayName: data.name || data.displayName || 'Jogador',
            avatar: data.avatar || '',
            currentStreak: data.currentStreak || 0,
            level,
            leagueType: data.leagueType,
            lastCheckIn: data.lastCheckIn,
          });
        }
      }

      // Sort by streak descending
      friends.sort((a, b) => b.currentStreak - a.currentStreak);
      return friends;
    } catch (error) {
      logger.error('Error getting friends list:', error);
      return [];
    }
  }, 30_000);
}

/**
 * Remove a friend.
 */
export async function removeFriend(userId: string, friendId: string): Promise<void> {
  try {
    const batch = firestore().batch();
    batch.delete(firestore().collection('users').doc(userId).collection('friends').doc(friendId));
    batch.delete(firestore().collection('users').doc(friendId).collection('friends').doc(userId));
    await batch.commit();
    invalidateFirestoreCache(`friendsList:${userId}`);
    invalidateFirestoreCache(`friendsList:${friendId}`);
    invalidateFirestoreCache(`friendCount:${userId}`);
    invalidateFirestoreCache(`friendCount:${friendId}`);
    logger.log(`👥 Friendship removed: ${userId} <-> ${friendId}`);
  } catch (error) {
    logger.error('Error removing friend:', error);
  }
}

// ============================================================================
// ACTIVITY FEED
// ============================================================================

/**
 * Post an activity to the user's feed (visible to friends).
 */
export async function postActivity(
  userId: string,
  type: ActivityFeedItem['type'],
  message: string
): Promise<void> {
  try {
    const userDoc = await firestore().collection('users').doc(userId).get();
    const data = userDoc.data();

    await firestore().collection('users').doc(userId).collection('activityFeed').add({
      userId,
      displayName: data?.name || data?.displayName || 'Jogador',
      avatar: data?.avatar || '',
      type,
      message,
      timestamp: new Date(),
    });
  } catch (error) {
    logger.error('Error posting activity:', error);
  }
}

/**
 * Get friends' activity feed.
 */
export async function getFriendsActivity(userId: string): Promise<ActivityFeedItem[]> {
  try {
    // Get friend IDs
    const friendsSnapshot = await firestore()
      .collection('users')
      .doc(userId)
      .collection('friends')
      .get();

    if (friendsSnapshot.empty) return [];

    const friendIds = friendsSnapshot.docs.map(doc => doc.id);

    // Get recent activities from all friends (last 7 days)
    const weekAgo = new Date();
    weekAgo.setDate(weekAgo.getDate() - 7);

    const activities: ActivityFeedItem[] = [];

    // Fetch from each friend (Firestore doesn't support 'in' with subcollections well)
    for (const friendId of friendIds.slice(0, 20)) { // Limit to 20 friends
      const feedSnapshot = await firestore()
        .collection('users')
        .doc(friendId)
        .collection('activityFeed')
        .where('timestamp', '>=', weekAgo)
        .orderBy('timestamp', 'desc')
        .limit(5)
        .get();

      for (const doc of feedSnapshot.docs) {
        activities.push({
          id: doc.id,
          ...doc.data(),
          timestamp: doc.data().timestamp?.toDate() || new Date(),
        } as ActivityFeedItem);
      }
    }

    // Sort all by timestamp
    activities.sort((a, b) => b.timestamp.getTime() - a.timestamp.getTime());
    return activities.slice(0, 30); // Return top 30
  } catch (error) {
    logger.error('Error getting friends activity:', error);
    return [];
  }
}

/**
 * Get friend count.
 */
export function getFriendCount(userId: string): Promise<number> {
  return cachedFirestoreRead(`friendCount:${userId}`, async () => {
    try {
      const snapshot = await firestore()
        .collection('users')
        .doc(userId)
        .collection('friends')
        .get();
      return snapshot.size;
    } catch (error) {
      return 0;
    }
  }, 30_000);
}
