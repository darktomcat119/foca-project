import { Router } from 'expo-router';

/**
 * Safely go back in navigation stack.
 * Falls back to home screen if there's no screen to go back to.
 */
export function safeGoBack(router: Router) {
  if (router.canGoBack()) {
    router.back();
  } else {
    router.replace('/(tabs)/' as any);
  }
}
