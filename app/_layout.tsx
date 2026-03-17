import { useFonts } from 'expo-font';
import * as NavigationBar from 'expo-navigation-bar';
import * as Notifications from 'expo-notifications';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useState } from 'react';
import { Alert, Keyboard, Platform } from 'react-native';
import 'react-native-reanimated';

import AnimatedAppLoader from '@/components/AnimatedAppLoader';
import ErrorBoundary from './components/ErrorBoundary';
import { auth } from './firebaseConfig';
import { initOfflineQueue } from './services/offlineQueueService';
import { ThemeProvider, useTheme } from './theme';
import { initConnectivity } from './utils/connectivity';
import logger from './utils/logger';

/**
 * ROOT LAYOUT - Configuração principal do app
 * 
 * Responsável por:
 * - Carregar fontes
 * - Configurar navegação
 * - Inicializar sistema de notificações
 * - Configurar barra de navegação Android
 */

export default function RootLayout() {
  const [loaded] = useFonts({
    SpaceMono: require('../assets/fonts/SpaceMono-Regular.ttf'),
  });
  const [isAppInitialized, setAppInitialized] = useState(false);

  useEffect(() => {
    // Esconder barra de navegação Android
    NavigationBar.setVisibilityAsync('hidden');
    const hideNavBar = () => NavigationBar.setVisibilityAsync('hidden');
    const keyboardDidHideListener = Keyboard.addListener('keyboardDidHide', hideNavBar);

    // Initialize connectivity monitoring and offline queue
    initConnectivity();
    initOfflineQueue();

    // Inicializar notificações de forma assíncrona (não bloquear o boot)
    setTimeout(() => {
      initializeNotifications();
    }, 1000);

    setAppInitialized(true);

    return () => {
      keyboardDidHideListener.remove();
    };
  }, []);

  // Função para inicializar sistema de notificações
  async function initializeNotifications() {
    try {
      logger.log('🔔 Inicializando sistema de notificações...');
      
      // Configurar comportamento das notificações
      Notifications.setNotificationHandler({
        handleNotification: async () => ({
          shouldShowAlert: true,
          shouldPlaySound: true,
          shouldSetBadge: false,
          shouldShowBanner: true,
          shouldShowList: true,
        }),
      });

      // Verificar e solicitar permissões
      const { status: existingStatus } = await Notifications.getPermissionsAsync();
      let finalStatus = existingStatus;
      
      if (existingStatus !== 'granted') {
        const { status } = await Notifications.requestPermissionsAsync();
        finalStatus = status;
      }

      if (finalStatus !== 'granted') {
        logger.log('⚠️ Permissão de notificação negada');
        if (Platform.OS === 'android') {
          Alert.alert(
            'Permissões necessárias',
            'Para receber lembretes de check-in diário, permita notificações.',
            [{ text: 'OK' }]
          );
        }
        return;
      }

      // Android: configurar canal de notificação
      if (Platform.OS === 'android') {
        await Notifications.setNotificationChannelAsync('default', {
          name: 'Lembretes FOCAE',
          importance: Notifications.AndroidImportance.HIGH,
          vibrationPattern: [0, 250, 250, 250],
          sound: 'default',
          enableVibrate: true,
        });
      }

      logger.log('✅ Sistema de notificações inicializado');
      
    } catch (error) {
      logger.error('❌ Erro ao inicializar notificações:', error);
    }
  }

  if (!loaded || !isAppInitialized) return null;

  NavigationBar.setVisibilityAsync('hidden');

  return (
    <ErrorBoundary>
      <ThemeProvider>
        <AnimatedAppLoader image={require('../assets/images/foca_intro.gif')}>
          <AppContent />
        </AnimatedAppLoader>
      </ThemeProvider>
    </ErrorBoundary>
  );
}

// Separate component to use theme hook inside ThemeProvider
function AppContent() {
  const { isDark } = useTheme();

  return (
    <>
      <Stack>
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen name="login" options={{ headerShown: false }} />
        <Stack.Screen
          name="tarefas"
          options={{
            headerShown: false,
            presentation: 'modal'
          }}
        />
        <Stack.Screen
          name="task-streaks"
          options={{
            headerShown: false,
            presentation: 'modal'
          }}
        />
        <Stack.Screen name="+not-found" />
      </Stack>
      <StatusBar style={isDark ? 'light' : 'dark'} />
    </>
  );
}
