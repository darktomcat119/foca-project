import AsyncStorage from '@react-native-async-storage/async-storage';
import logger from './utils/logger';

// ============================================================================
// In-memory cache with TTL (avoids repeated AsyncStorage reads)
// ============================================================================

interface CacheEntry {
  value: any;
  expiresAt: number;
}

const memoryCache = new Map<string, CacheEntry>();
const DEFAULT_TTL_MS = 30_000; // 30 seconds

function getCached(key: string): any | undefined {
  const entry = memoryCache.get(key);
  if (!entry) return undefined;
  if (Date.now() > entry.expiresAt) {
    memoryCache.delete(key);
    return undefined;
  }
  return entry.value;
}

function setCache(key: string, value: any, ttlMs: number = DEFAULT_TTL_MS) {
  memoryCache.set(key, { value, expiresAt: Date.now() + ttlMs });
}

/** Invalidate a specific cache key or all keys matching a prefix */
export function invalidateCache(keyOrPrefix?: string) {
  if (!keyOrPrefix) {
    memoryCache.clear();
    return;
  }
  for (const k of memoryCache.keys()) {
    if (k === keyOrPrefix || k.startsWith(keyOrPrefix + ':')) {
      memoryCache.delete(k);
    }
  }
}

// ============================================================================
// AsyncStorage wrappers with memory cache
// ============================================================================

export async function getData(key: string): Promise<any> {
  // Check memory cache first
  const cached = getCached(key);
  if (cached !== undefined) return cached;

  try {
    const value = await AsyncStorage.getItem(key);
    const parsed = value != null ? JSON.parse(value) : null;
    if (parsed != null) {
      setCache(key, parsed);
    }
    return parsed;
  } catch (error) {
    logger.error('Error reading data:', error);
    return null;
  }
}

export async function setData(key: string, value: any): Promise<void> {
  // Update memory cache immediately
  setCache(key, value);
  try {
    await AsyncStorage.setItem(key, JSON.stringify(value));
  } catch (error) {
    logger.error('Error saving data:', error);
  }
}

export async function removeData(key: string): Promise<void> {
  memoryCache.delete(key);
  try {
    await AsyncStorage.removeItem(key);
  } catch (error) {
    logger.error('Error removing data:', error);
  }
}

export async function clearAllData(): Promise<void> {
  memoryCache.clear();
  try {
    await AsyncStorage.clear();
  } catch (error) {
    logger.error('Error clearing data:', error);
  }
}

// ============================================================================
// Firestore query cache (deduplicates identical reads within TTL window)
// ============================================================================

const firestoreQueryCache = new Map<string, { promise: Promise<any>; expiresAt: number }>();

/**
 * Cache a Firestore read by a unique key.
 * If the same key is requested within ttlMs, returns the cached result.
 * Use for frequently-read, infrequently-written data (user profile, settings).
 */
export function cachedFirestoreRead<T>(
  cacheKey: string,
  fetchFn: () => Promise<T>,
  ttlMs: number = 15_000
): Promise<T> {
  const existing = firestoreQueryCache.get(cacheKey);
  if (existing && Date.now() < existing.expiresAt) {
    return existing.promise as Promise<T>;
  }

  const promise = fetchFn();
  firestoreQueryCache.set(cacheKey, { promise, expiresAt: Date.now() + ttlMs });

  // Clean up on rejection to allow retry
  promise.catch(() => firestoreQueryCache.delete(cacheKey));

  return promise;
}

/** Invalidate a Firestore query cache entry */
export function invalidateFirestoreCache(keyOrPrefix?: string) {
  if (!keyOrPrefix) {
    firestoreQueryCache.clear();
    return;
  }
  for (const k of firestoreQueryCache.keys()) {
    if (k === keyOrPrefix || k.startsWith(keyOrPrefix + ':')) {
      firestoreQueryCache.delete(k);
    }
  }
}
