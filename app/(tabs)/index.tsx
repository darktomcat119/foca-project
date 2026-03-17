import { getData } from '@/app/dataManager';
import { Image as ExpoImage } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { default as React } from 'react';
import { ActivityIndicator, Platform, StyleSheet, Text, View } from 'react-native';
import { auth } from '../firebaseConfig';
import { useTheme } from '../hooks/useTheme';
import logger from '../utils/logger';

/**
 * TELA DE ENTRADA - Roteamento inteligente
 *
 * Fluxo de navegação:
 * 1. Verifica autenticação do Firebase
 * 2. Se autenticado:
 *    - Verifica se precisa fazer onboarding
 *    - Se sim → redireciona para /onboarding
 *    - Se não → redireciona para /daily-checkin (tela principal)
 * 3. Se não autenticado → redireciona para /login
 */

// Cache para evitar verificações repetidas
let onboardingCache: boolean | null = null;
let authCheckInProgress: boolean = false;

async function checkOnboardingStatusFast(): Promise<boolean> {
  if (onboardingCache !== null) {
    return onboardingCache;
  }

  try {
    // Timeout de 3 segundos para não travar o app
    const timeoutPromise = new Promise<boolean>((resolve) => {
      setTimeout(() => {
        logger.log('⏱️ Onboarding check timeout - assumindo não precisa');
        resolve(false);
      }, 3000);
    });

    const dataPromise = getData('onboardingState').then((onboardingState: any) => {
      if (!onboardingState) {
        return true; // Novo usuário - precisa de onboarding
      }

      // Verifica se ainda está no onboarding (não completou todos os steps)
      const needsOnboarding = onboardingState.isFirstTime && onboardingState.currentStep < (onboardingState.totalSteps || 7);
      logger.log('📋 Status do onboarding:', {
        isFirstTime: onboardingState.isFirstTime,
        currentStep: onboardingState.currentStep,
        needsOnboarding
      });

      return needsOnboarding;
    });

    const needsOnboarding = await Promise.race([dataPromise, timeoutPromise]);
    onboardingCache = needsOnboarding;
    return needsOnboarding;
  } catch (error) {
    logger.log('❌ Erro no check de onboarding:', error);
    onboardingCache = false;
    return false;
  }
}

export default function HomeScreen() {
  const router = useRouter();
  const { colors, gradients } = useTheme();
  const [isChecking, setIsChecking] = React.useState(true);

  React.useEffect(() => {
    let redirected = false;

    logger.log('🚀 Iniciando verificação de autenticação...');
    logger.log('📱 Plataforma:', Platform.OS);

    // On web, show a helpful message since Firebase doesn't work
    if (Platform.OS === 'web') {
      logger.log('🌐 Modo Web: Firebase não disponível. Redirecionando para login.');
    }

    const unsubscribe = auth().onAuthStateChanged(async (user: any) => {
      // Evitar múltiplas verificações simultâneas
      if (authCheckInProgress) {
        logger.log('⏸️ Auth check já em progresso, ignorando...');
        return;
      }

      authCheckInProgress = true;

      try {
        logger.log('👤 Estado de autenticação:', user ? 'Logado' : 'Não logado');

        if (user && !redirected) {
          // Aguardar sincronização do Firebase
          await new Promise(resolve => setTimeout(resolve, 500));

          // Verificar se precisa de onboarding
          const needsOnboarding = await checkOnboardingStatusFast();

          if (!redirected) {
            redirected = true;
            if (needsOnboarding) {
              logger.log('➡️ Redirecionando para: Onboarding');
              router.replace('/(tabs)/onboarding' as any);
            } else {
              logger.log('➡️ Redirecionando para: Daily Check-in');
              router.replace('/(tabs)/daily-checkin' as any);
            }
          }
        } else if (!user && !redirected) {
          logger.log('➡️ Redirecionando para: Login');
          redirected = true;
          router.replace('/login' as any);
        }
      } catch (error) {
        logger.error('❌ Erro na verificação de auth:', error);
        if (!redirected) {
          redirected = true;
          router.replace('/login' as any);
        }
      } finally {
        authCheckInProgress = false;
        setIsChecking(false);
      }
    });

    // Timeout de segurança (15 segundos)
    const timeoutId = setTimeout(() => {
      logger.log('⏱️ Timeout de autenticação atingido');
      if (!redirected) {
        logger.log('➡️ Redirecionando para login (timeout)');
        redirected = true;
        router.replace('/login' as any);
      }
      setIsChecking(false);
    }, 15000);

    return () => {
      unsubscribe();
      clearTimeout(timeoutId);
    };
  }, []);

  return (
    <View style={styles.container}>
      <LinearGradient
        colors={[colors.backgroundGradientStart, colors.backgroundGradientEnd]}
        style={StyleSheet.absoluteFill}
      />
      <ExpoImage
        source={require('@/assets/images/foca.png')}
        style={styles.logo}
        contentFit="contain"
      />
      <ActivityIndicator size="large" color={colors.primary} style={styles.spinner} />
      <Text style={[styles.loadingText, { color: colors.textSecondary }]}>Carregando...</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  logo: {
    width: 120,
    height: 120,
    marginBottom: 24,
  },
  spinner: {
    marginBottom: 12,
  },
  loadingText: {
    fontSize: 16,
    fontWeight: '500',
  },
});
