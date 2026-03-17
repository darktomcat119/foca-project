import { clearAllData, getData, setData } from '@/app/dataManager';
import { auth } from '@/app/firebaseConfig';
import { useGoogleSignIn } from '@/app/hooks/useGoogleSignIn';
import { useRouter } from 'expo-router';
import { default as React, useState, useEffect, useRef } from 'react';
import logger from '@/app/utils/logger';
import {
  Alert,
  Keyboard,
  KeyboardAvoidingView,
  Modal,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
  TouchableWithoutFeedback,
  Animated,
  Dimensions
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Image as ExpoImage } from 'expo-image';
import { GradientButton } from '@/app/components/ui/GradientButton';
import { ModernInput } from '@/app/components/ui/ModernInput';
import { designSystem } from '@/app/theme/designSystem';
import { UserIcon, MailIcon, LockIcon, AlertIcon, GoogleIcon, StarIcon, SparkleIcon, CloseIcon, ControllerIcon } from '@/app/components/icons';

const { width, height } = Dimensions.get('window');

// Floating particle component
const FloatingParticle = ({ delay = 0 }: { delay?: number }) => {
  const translateY = useRef(new Animated.Value(0)).current;
  const opacity = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.loop(
      Animated.sequence([
        Animated.delay(delay),
        Animated.parallel([
          Animated.timing(translateY, {
            toValue: -50,
            duration: 3000,
            useNativeDriver: true,
          }),
          Animated.sequence([
            Animated.timing(opacity, {
              toValue: 1,
              duration: 500,
              useNativeDriver: true,
            }),
            Animated.delay(2000),
            Animated.timing(opacity, {
              toValue: 0,
              duration: 500,
              useNativeDriver: true,
            }),
          ]),
        ]),
      ])
    ).start();
  }, []);

  return (
    <Animated.View
      style={[
        styles.particle,
        {
          opacity,
          transform: [{ translateY }],
          left: `${Math.random() * 80 + 10}%`,
          top: `${Math.random() * 80 + 10}%`,
        },
      ]}
    >
      <StarIcon size={16} color={designSystem.colors.xp} />
    </Animated.View>
  );
};

export default function LoginScreen() {
  const [showPassword, setShowPassword] = useState(false);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const router = useRouter();
  const { signInWithGoogle, isReady } = useGoogleSignIn();

  const [loginModalVisible, setLoginModalVisible] = useState(false);
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [loginError, setLoginError] = useState('');

  // Animations
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const scaleAnim = useRef(new Animated.Value(0.9)).current;
  const mascotScale = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    // Fade in animation
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 800,
        useNativeDriver: true,
      }),
      Animated.spring(scaleAnim, {
        toValue: 1,
        tension: 50,
        friction: 7,
        useNativeDriver: true,
      }),
    ]).start();

    // Mascot pulse animation
    Animated.loop(
      Animated.sequence([
        Animated.timing(mascotScale, {
          toValue: 1.05,
          duration: 1500,
          useNativeDriver: true,
        }),
        Animated.timing(mascotScale, {
          toValue: 1,
          duration: 1500,
          useNativeDriver: true,
        }),
      ])
    ).start();
  }, []);

  const handleGoogleSignIn = async () => {
    if (!isReady) {
      Alert.alert('Erro', 'Sistema de autenticação não está pronto. Tente novamente.');
      return;
    }

    setIsLoading(true);
    setError('');

    try {
      const user = await signInWithGoogle();

      if (user) {
        logger.log('Google login successful:', user);
        let waitCount = 0;
        while (!auth().currentUser && waitCount < 10) {
          await new Promise(resolve => setTimeout(resolve, 200));
          waitCount++;
        }

        if (!auth().currentUser) {
          throw new Error('Falha na autenticação Firebase');
        }

        let isNewUser = false;
        try {
          const existingUser = await getData('user');
          const onboardingState = await getData('onboardingState');
          const currentUID = auth().currentUser?.uid;
          const savedUserUID = existingUser?.uid;

          if (savedUserUID && savedUserUID !== currentUID && existingUser) {
            await clearAllData();
          }

          const isEmptyUser = !existingUser || Object.keys(existingUser).length === 0;
          const isEmptyOnboarding = !onboardingState || Object.keys(onboardingState).length === 0;

          isNewUser = isEmptyUser ||
                     isEmptyOnboarding ||
                     (savedUserUID && savedUserUID !== currentUID) ||
                     (onboardingState?.isFirstTime === true);
        } catch (error) {
          isNewUser = true;
        }

        if (isNewUser) {
          try {
            await setData('user', {
              uid: auth().currentUser?.uid,
              displayName: user.displayName || 'Usuário Google',
              email: user.email,
              photoURL: user.photoURL,
              points: 0,
              isFirstTime: true,
              createdAt: new Date().toISOString()
            });

            await setData('onboardingState', {
              isFirstTime: true,
              currentStep: 0,
              completedSteps: [],
              skippedSteps: [],
              startedAt: new Date().toISOString(),
              totalSteps: 5
            });
          } catch (error) {
            logger.error('❌ Erro ao inicializar dados do usuário:', error);
          }

          router.replace('/(tabs)/onboarding');
        } else {
          try {
            const { autoMigrateCurrentUser } = await import('./utils/migrateUserToGamification');
            await autoMigrateCurrentUser();
          } catch (migrationError) {
            logger.error('⚠️ Migration error:', migrationError);
          }

          router.replace('/(tabs)/daily-checkin');
        }
      } else {
        setError('Erro no login com Google');
        Alert.alert('Erro no Login', 'Não foi possível fazer login com Google');
      }
    } catch (error) {
      logger.error('Google Sign-In Error:', error);
      setError('Erro inesperado no login');
      Alert.alert('Erro', 'Ocorreu um erro inesperado. Tente novamente.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleSignUp = () => {
    setError('');
    auth().createUserWithEmailAndPassword(email, password)
    .then((userCredential: any) => {
        const user = userCredential.user;
        user.updateProfile({ displayName: name })
        .then(async () => {
            try {
              await setData('user', {
                displayName: name,
                email: email,
                points: 0,
                isFirstTime: true,
                createdAt: new Date().toISOString()
              });

              await setData('onboardingState', {
                isFirstTime: true,
                currentStep: 0,
                completedSteps: [],
                skippedSteps: [],
                startedAt: new Date().toISOString(),
                totalSteps: 5
              });
            } catch (error) {
              logger.log('❌ Erro ao inicializar dados do usuário:', error);
            }

            router.replace('/(tabs)/onboarding');
        })
        .catch((error: any) => {
            setError(error.message);
        });
    })
    .catch((error: any) => {
        setError(error.message);
    });
  };

  const handleLogin = () => {
    setLoginError('');
    auth().signInWithEmailAndPassword(loginEmail, loginPassword)
      .then(async (userCredential: any) => {
        setLoginModalVisible(false);
        setLoginEmail('');
        setLoginPassword('');

        try {
          const onboardingState = await getData('onboardingState');

          if (!onboardingState || onboardingState.isFirstTime === true) {
            router.replace('/(tabs)/onboarding');
          } else {
            router.replace('/(tabs)/daily-checkin');
          }
        } catch (error) {
          router.replace('/(tabs)/daily-checkin');
        }
      })
      .catch((error: any) => {
        setLoginError(error.message);
      });
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      style={styles.keyboardView}
    >
      <LinearGradient
        colors={['#1A1F3A', '#2D1B3D', '#1A1F3A']}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.gradientBackground}
      >
        {/* Floating particles */}
        {[...Array(8)].map((_, i) => (
          <FloatingParticle key={i} delay={i * 400} />
        ))}

        <TouchableWithoutFeedback onPress={Keyboard.dismiss}>
          <ScrollView
            contentContainerStyle={styles.scrollContent}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
          >
            <Animated.View style={[styles.content, { opacity: fadeAnim, transform: [{ scale: scaleAnim }] }]}>
              {/* Header with Logo/Mascot */}
              <View style={styles.headerSection}>
                <Animated.View style={[styles.mascotContainer, { transform: [{ scale: mascotScale }] }]}>
                  <LinearGradient
                    colors={[designSystem.colors.xp, designSystem.colors.accent]}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 1 }}
                    style={styles.mascotGlow}
                  />
                  <ExpoImage
                    source={require('@/assets/images/anime_images/login.gif')}
                    style={styles.mascotImage}
                    contentFit="cover"
                  />
                  {/* Bottom fade gradient */}
                  <LinearGradient
                    colors={['transparent', 'rgba(26, 31, 58, 0.3)', 'rgba(26, 31, 58, 0.6)']}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 0, y: 1 }}
                    style={styles.mascotFade}
                  />
                </Animated.View>
                <Text style={styles.welcomeText}>Bem-vindo ao Focae!</Text>
                <View style={styles.subtitleContainer}>
                  <Text style={styles.subtitleText}>Sua jornada começa aqui</Text>
                  <SparkleIcon size={20} color={designSystem.colors.xp} />
                </View>
              </View>

              {/* Main Card */}
              <View style={styles.card}>
                <LinearGradient
                  colors={['rgba(255, 255, 255, 0.1)', 'rgba(255, 255, 255, 0.05)']}
                  style={styles.cardGradient}
                />

                <Text style={styles.cardTitle}>Crie seu perfil</Text>

                {/* Form Inputs */}
                <View style={styles.formSection}>
                  <ModernInput
                    label="Nome completo"
                    placeholder="Digite seu nome"
                    value={name}
                    onChangeText={setName}
                    leftIcon={<UserIcon size={20} color={designSystem.colors.primary} />}
                    containerStyle={styles.inputContainer}
                    theme="dark"
                  />

                  <ModernInput
                    label="E-mail"
                    placeholder="seu@email.com"
                    keyboardType="email-address"
                    autoCapitalize="none"
                    value={email}
                    onChangeText={setEmail}
                    leftIcon={<MailIcon size={20} color={designSystem.colors.primary} />}
                    containerStyle={styles.inputContainer}
                    theme="dark"
                  />

                  <ModernInput
                    label="Senha"
                    placeholder="••••••••"
                    value={password}
                    onChangeText={setPassword}
                    leftIcon={<LockIcon size={20} color={designSystem.colors.primary} />}
                    showPasswordToggle
                    containerStyle={styles.inputContainer}
                    theme="dark"
                  />

                  {error ? (
                    <View style={styles.errorContainer}>
                      <AlertIcon size={20} color={designSystem.colors.error} />
                      <Text style={styles.errorText}>{error}</Text>
                    </View>
                  ) : null}

                  {/* Sign Up Button */}
                  <GradientButton
                    title="CRIAR MINHA CONTA"
                    onPress={handleSignUp}
                    variant="primary"
                    size="lg"
                    fullWidth
                    loading={isLoading}
                    style={styles.createButton}
                  />
                </View>

                {/* Divider */}
                <View style={styles.dividerContainer}>
                  <View style={styles.dividerLine} />
                  <Text style={styles.dividerText}>ou</Text>
                  <View style={styles.dividerLine} />
                </View>

                {/* Google Sign In Button */}
                <TouchableOpacity
                  style={[
                    styles.googleButton,
                    (isLoading || !isReady) && styles.googleButtonDisabled
                  ]}
                  onPress={handleGoogleSignIn}
                  disabled={isLoading || !isReady}
                  activeOpacity={0.8}
                >
                  <LinearGradient
                    colors={['rgba(255, 255, 255, 0.15)', 'rgba(255, 255, 255, 0.08)']}
                    style={styles.googleButtonGradient}
                  >
                    <View style={styles.googleIcon}>
                      <GoogleIcon size={24} />
                    </View>
                    <Text style={styles.googleButtonText}>
                      {isLoading ? 'ENTRANDO...' : 'CONTINUAR COM O GOOGLE'}
                    </Text>
                  </LinearGradient>
                </TouchableOpacity>

                {/* Login Link */}
                <View style={styles.loginLinkContainer}>
                  <Text style={styles.loginText}>Já tem uma conta? </Text>
                  <TouchableOpacity onPress={() => setLoginModalVisible(true)}>
                    <Text style={styles.loginLink}>Entrar</Text>
                  </TouchableOpacity>
                </View>
              </View>
            </Animated.View>

            {/* Login Modal */}
            <Modal
              visible={loginModalVisible}
              animationType="slide"
              transparent
              onRequestClose={() => setLoginModalVisible(false)}
            >
              <TouchableWithoutFeedback onPress={() => setLoginModalVisible(false)}>
                <View style={styles.modalOverlay}>
                  <TouchableWithoutFeedback onPress={(e) => e.stopPropagation()}>
                    <View style={styles.modalCard}>
                      <LinearGradient
                        colors={['rgba(255, 255, 255, 0.1)', 'rgba(255, 255, 255, 0.05)']}
                        style={styles.modalGradient}
                      />

                      <TouchableOpacity
                        style={styles.closeButton}
                        onPress={() => setLoginModalVisible(false)}
                      >
                        <CloseIcon size={24} color="#fff" />
                      </TouchableOpacity>

                      <View style={styles.modalTitleRow}>
                        <Text style={styles.modalTitle}>Bem-vindo de volta!</Text>
                        <ControllerIcon size={24} color={designSystem.colors.xp} />
                      </View>
                      <Text style={styles.modalSubtitle}>Continue sua jornada</Text>

                      <ModernInput
                        label="E-mail"
                        placeholder="seu@email.com"
                        keyboardType="email-address"
                        autoCapitalize="none"
                        value={loginEmail}
                        onChangeText={setLoginEmail}
                        leftIcon={<MailIcon size={20} color={designSystem.colors.primary} />}
                        containerStyle={styles.inputContainer}
                        theme="dark"
                      />

                      <ModernInput
                        label="Senha"
                        placeholder="••••••••"
                        value={loginPassword}
                        onChangeText={setLoginPassword}
                        leftIcon={<LockIcon size={20} color={designSystem.colors.primary} />}
                        showPasswordToggle
                        containerStyle={styles.inputContainer}
                        theme="dark"
                      />

                      {loginError ? (
                        <View style={styles.errorContainer}>
                          <AlertIcon size={20} color={designSystem.colors.error} />
                          <Text style={styles.errorText}>{loginError}</Text>
                        </View>
                      ) : null}

                      <GradientButton
                        title="ENTRAR"
                        onPress={handleLogin}
                        variant="secondary"
                        size="lg"
                        fullWidth
                        style={styles.loginButton}
                      />
                    </View>
                  </TouchableWithoutFeedback>
                </View>
              </TouchableWithoutFeedback>
            </Modal>
          </ScrollView>
        </TouchableWithoutFeedback>
      </LinearGradient>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  keyboardView: {
    flex: 1,
  },
  gradientBackground: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    padding: designSystem.spacing.lg,
    paddingTop: designSystem.spacing['2xl'],
  },
  content: {
    flex: 1,
  },
  particle: {
    position: 'absolute',
    zIndex: 0,
  },
  headerSection: {
    alignItems: 'center',
    marginBottom: designSystem.spacing.xl,
    zIndex: 1,
  },
  mascotContainer: {
    width: 140,
    height: 140,
    borderRadius: designSystem.borderRadius.full,
    backgroundColor: 'transparent',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: designSystem.spacing.md,
    borderWidth: 3,
    borderColor: designSystem.colors.xp + '80',
    shadowColor: designSystem.colors.xp,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.5,
    shadowRadius: 20,
    elevation: 10,
    overflow: 'hidden',
  },
  mascotGlow: {
    position: 'absolute',
    width: '100%',
    height: '100%',
    borderRadius: designSystem.borderRadius.full,
    opacity: 0.2,
  },
  mascotImage: {
    width: 130,
    height: 130,
    borderRadius: designSystem.borderRadius.full,
    backgroundColor: 'transparent',
  },
  mascotFade: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    height: '50%',
    borderBottomLeftRadius: designSystem.borderRadius.full,
    borderBottomRightRadius: designSystem.borderRadius.full,
  },
  welcomeText: {
    fontSize: designSystem.typography.fontSize['4xl'],
    fontWeight: '800',
    color: '#FFFFFF',
    marginBottom: designSystem.spacing.xs,
    textShadowColor: 'rgba(0, 0, 0, 0.3)',
    textShadowOffset: { width: 0, height: 2 },
    textShadowRadius: 4,
    letterSpacing: 0.5,
  },
  subtitleContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  subtitleText: {
    fontSize: designSystem.typography.fontSize.lg,
    color: 'rgba(255, 255, 255, 0.8)',
    textAlign: 'center',
    fontWeight: '600',
  },
  card: {
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    borderRadius: designSystem.borderRadius['3xl'],
    padding: designSystem.spacing.xl,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.15)',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.3,
    shadowRadius: 20,
    elevation: 10,
    overflow: 'hidden',
    zIndex: 1,
  },
  cardGradient: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
  },
  cardTitle: {
    fontSize: designSystem.typography.fontSize['3xl'],
    fontWeight: '800',
    color: '#FFFFFF',
    marginBottom: designSystem.spacing.lg,
    textAlign: 'center',
    textShadowColor: 'rgba(0, 0, 0, 0.2)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 2,
  },
  formSection: {
    marginBottom: designSystem.spacing.md,
  },
  inputContainer: {
    marginBottom: designSystem.spacing.md,
  },
  errorContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 75, 75, 0.15)',
    padding: designSystem.spacing.md,
    borderRadius: designSystem.borderRadius.md,
    marginBottom: designSystem.spacing.md,
    gap: designSystem.spacing.sm,
    borderWidth: 1,
    borderColor: 'rgba(255, 75, 75, 0.3)',
  },
  errorText: {
    flex: 1,
    fontSize: designSystem.typography.fontSize.sm,
    color: '#FFB3B3',
    fontWeight: '600',
  },
  createButton: {
    marginTop: designSystem.spacing.sm,
  },
  dividerContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginVertical: designSystem.spacing.lg,
  },
  dividerLine: {
    flex: 1,
    height: 1,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
  },
  dividerText: {
    marginHorizontal: designSystem.spacing.md,
    fontSize: designSystem.typography.fontSize.sm,
    color: 'rgba(255, 255, 255, 0.6)',
    fontWeight: '700',
    textTransform: 'uppercase',
  },
  googleButton: {
    borderRadius: designSystem.borderRadius.xl,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.2)',
  },
  googleButtonGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    height: designSystem.components.button.height.lg,
    paddingHorizontal: designSystem.spacing.lg,
  },
  googleButtonDisabled: {
    opacity: 0.6,
  },
  googleIcon: {
    marginRight: designSystem.spacing.sm,
  },
  googleButtonText: {
    fontSize: designSystem.typography.fontSize.base,
    fontWeight: '700',
    color: '#FFFFFF',
    letterSpacing: 0.5,
  },
  loginLinkContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: designSystem.spacing.lg,
  },
  loginText: {
    fontSize: designSystem.typography.fontSize.sm,
    color: 'rgba(255, 255, 255, 0.7)',
    fontWeight: '600',
  },
  loginLink: {
    fontSize: designSystem.typography.fontSize.sm,
    fontWeight: '800',
    color: designSystem.colors.primaryLight,
    textDecorationLine: 'underline',
  },
  // Modal Styles
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.8)',
    justifyContent: 'flex-end',
  },
  modalCard: {
    backgroundColor: 'rgba(26, 31, 58, 0.98)',
    borderTopLeftRadius: designSystem.borderRadius['3xl'],
    borderTopRightRadius: designSystem.borderRadius['3xl'],
    padding: designSystem.spacing.xl,
    paddingTop: designSystem.spacing['2xl'],
    borderTopWidth: 2,
    borderLeftWidth: 1,
    borderRightWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.15)',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -10 },
    shadowOpacity: 0.5,
    shadowRadius: 20,
    elevation: 20,
    overflow: 'hidden',
  },
  modalGradient: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
  },
  closeButton: {
    position: 'absolute',
    top: designSystem.spacing.md,
    right: designSystem.spacing.md,
    width: 40,
    height: 40,
    borderRadius: designSystem.borderRadius.full,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 1,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.2)',
  },
  closeButtonText: {
    fontSize: 24,
    color: '#FFFFFF',
    fontWeight: '700',
  },
  modalTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  modalTitle: {
    fontSize: designSystem.typography.fontSize['2xl'],
    fontWeight: '800',
    color: '#FFFFFF',
    marginBottom: designSystem.spacing.xs,
    textAlign: 'center',
    textShadowColor: 'rgba(0, 0, 0, 0.3)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 2,
  },
  modalSubtitle: {
    fontSize: designSystem.typography.fontSize.base,
    color: 'rgba(255, 255, 255, 0.7)',
    marginBottom: designSystem.spacing.xl,
    textAlign: 'center',
    fontWeight: '600',
  },
  loginButton: {
    marginTop: designSystem.spacing.md,
  },
});
