/**
 * Offline Queue Service
 * Queues failed Firestore writes to AsyncStorage and replays them on reconnect.
 *
 * Architecture:
 * 1. When a Firestore write fails (e.g., check-in during offline), call enqueue()
 * 2. Operations are persisted to AsyncStorage
 * 3. When connectivity restores, operations are replayed automatically
 * 4. Failed replays retry up to 5 times before being dropped
 */

import AsyncStorage from '@react-native-async-storage/async-storage';
import firestore from '@react-native-firebase/firestore';
import logger from '../utils/logger';
import { isOnline, onConnectivityChange } from '../utils/connectivity';

const QUEUE_KEY = '@focae_offline_queue';

interface QueuedOperation {
  id: string;
  timestamp: number;
  collection: string;
  docId?: string;
  type: 'set' | 'update' | 'add';
  data: Record<string, any>;
  mergeOptions?: { merge: boolean };
  retryCount: number;
}

let queue: QueuedOperation[] = [];
let isProcessing = false;

/**
 * Initialize the offline queue. Call once at app start.
 * Loads any persisted queue and sets up auto-replay on reconnect.
 */
export async function initOfflineQueue(): Promise<void> {
  try {
    const stored = await AsyncStorage.getItem(QUEUE_KEY);
    if (stored) {
      queue = JSON.parse(stored);
      if (queue.length > 0) {
        logger.log(`Offline queue: loaded ${queue.length} pending operations`);
      }
    }
  } catch {
    queue = [];
  }

  // Listen for connectivity restoration
  onConnectivityChange(async (connected) => {
    if (connected && queue.length > 0) {
      logger.log('Connectivity restored, processing offline queue...');
      await processQueue();
    }
  });

  // Try processing immediately if online and queue has items
  if (isOnline() && queue.length > 0) {
    await processQueue();
  }
}

/**
 * Add an operation to the offline queue.
 */
export async function enqueue(
  op: Omit<QueuedOperation, 'id' | 'timestamp' | 'retryCount'>
): Promise<void> {
  const entry: QueuedOperation = {
    ...op,
    id: `${Date.now()}_${Math.random().toString(36).substr(2, 6)}`,
    timestamp: Date.now(),
    retryCount: 0,
  };
  queue.push(entry);
  await persistQueue();
  logger.log(
    `Queued offline operation: ${op.type} ${op.collection}/${op.docId || 'new'}`
  );
}

/**
 * Get number of pending operations.
 */
export function getQueueLength(): number {
  return queue.length;
}

// ============================================================================
// Internal
// ============================================================================

async function persistQueue(): Promise<void> {
  try {
    await AsyncStorage.setItem(QUEUE_KEY, JSON.stringify(queue));
  } catch {
    // swallow
  }
}

async function processQueue(): Promise<void> {
  if (isProcessing || queue.length === 0) return;
  isProcessing = true;

  const toProcess = [...queue];
  const failed: QueuedOperation[] = [];

  for (const op of toProcess) {
    try {
      await executeOperation(op);
      logger.log(`Replayed offline operation: ${op.type} ${op.collection}/${op.docId || 'new'}`);
    } catch (error) {
      op.retryCount++;
      if (op.retryCount < 5) {
        failed.push(op);
        logger.warn(
          `Offline replay failed (attempt ${op.retryCount}/5): ${op.collection}/${op.docId}`
        );
      } else {
        logger.error(
          `Dropping offline operation after 5 retries: ${op.collection}/${op.docId}`
        );
      }
    }
  }

  queue = failed;
  await persistQueue();
  isProcessing = false;

  if (queue.length > 0) {
    logger.log(`Offline queue: ${queue.length} operations still pending`);
  } else {
    logger.log('Offline queue: all operations processed successfully');
  }
}

async function executeOperation(op: QueuedOperation): Promise<void> {
  const data = reconstructFieldValues(op.data);

  if (op.type === 'add') {
    await firestore().collection(op.collection).add(data);
    return;
  }

  if (!op.docId) {
    throw new Error(`Operation type "${op.type}" requires a docId`);
  }

  const ref = firestore().collection(op.collection).doc(op.docId);

  switch (op.type) {
    case 'set':
      await ref.set(data, op.mergeOptions || {});
      break;
    case 'update':
      await ref.update(data);
      break;
  }
}

/**
 * Reconstruct serialized FieldValue operations.
 * When we serialize Firestore FieldValue (increment, arrayUnion) to JSON,
 * they become plain objects. This reconstructs them before replay.
 */
function reconstructFieldValues(
  data: Record<string, any>
): Record<string, any> {
  const result: Record<string, any> = {};
  for (const [key, value] of Object.entries(data)) {
    if (value && typeof value === 'object' && value._type) {
      switch (value._type) {
        case 'increment':
          result[key] = firestore.FieldValue.increment(value._value);
          break;
        case 'arrayUnion':
          result[key] = firestore.FieldValue.arrayUnion(...(value._values || []));
          break;
        case 'arrayRemove':
          result[key] = firestore.FieldValue.arrayRemove(...(value._values || []));
          break;
        case 'serverTimestamp':
          result[key] = firestore.FieldValue.serverTimestamp();
          break;
        default:
          result[key] = value;
      }
    } else {
      result[key] = value;
    }
  }
  return result;
}
