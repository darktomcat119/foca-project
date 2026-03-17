/**
 * Connectivity detection utility
 * Currently assumes device is online. When NetInfo native module is available
 * (after a dev client rebuild), replace with actual NetInfo integration.
 */

import logger from './logger';

type ConnectivityListener = (isConnected: boolean) => void;

let currentState = true;
const listeners = new Set<ConnectivityListener>();

/**
 * Initialize connectivity monitoring. Call once at app start.
 */
export function initConnectivity(): void {
  logger.log('Connectivity monitoring initialized (assuming online)');
}

/**
 * Check if the device is currently online.
 */
export function isOnline(): boolean {
  return currentState;
}

/**
 * Register a listener for connectivity changes.
 * Returns an unsubscribe function.
 */
export function onConnectivityChange(listener: ConnectivityListener): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}
