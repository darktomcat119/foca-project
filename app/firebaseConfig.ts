import firebaseAuth from '@react-native-firebase/auth';
import firebaseFirestore from '@react-native-firebase/firestore';
import { Alert, Platform } from 'react-native';
import logger from './utils/logger';

/**
 * On native (iOS/Android) we use React Native Firebase directly.
 * On web, Firebase is not configured for this project, so we provide
 * a safe stub that prevents the app from crashing and shows a clear message.
 */

const webAuthStub = () => {
  const message =
    'Firebase Auth is not configured for the web build of this app. ' +
    'Use the native apps (Android/iOS) for real authentication.';

  logger.log('[Web Mode] Firebase Auth not available - using mock authentication');

  return {
    currentUser: null,

    // Mock onAuthStateChanged for web - immediately calls callback with null user
    onAuthStateChanged(callback: (user: any) => void) {
      logger.log('[Web Mode] onAuthStateChanged called - returning null user');
      // Simulate async behavior
      setTimeout(() => {
        callback(null); // No user on web
      }, 100);

      // Return unsubscribe function
      return () => {
        logger.log('[Web Mode] Auth listener unsubscribed');
      };
    },

    // Keep the same method names used in the app, but make them explicit no‑ops.
    async createUserWithEmailAndPassword() {
      Alert.alert('Login indisponível no navegador', message);
      throw new Error(message);
    },
    async signInWithEmailAndPassword() {
      Alert.alert('Login indisponível no navegador', message);
      throw new Error(message);
    },
    async signOut() {
      logger.log('[Web Mode] Sign out called');
    },
  } as any;
};

export const auth = Platform.OS === 'web' ? (webAuthStub as any) : firebaseAuth;
export const firestore = Platform.OS === 'web' ? (null as any) : firebaseFirestore;

export default {
  auth,
  firestore,
};
