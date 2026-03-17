import { clearAllData, getData, setData } from '@/app/dataManager';
import { auth } from '@/app/firebaseConfig';
import { useGoogleSignIn } from '@/app/hooks/useGoogleSignIn';
import { useRouter } from 'expo-router';
import { default as React, useState } from 'react';
import {
  Alert,
  Keyboard,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
  TouchableWithoutFeedback
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Image } from 'expo-image';
import { GradientButton } from '@/app/components/ui/GradientButton';
import { ModernInput } from '@/app/components/ui/ModernInput';
import { designSystem } from '@/app/theme/designSystem';
import { UserIcon, MailIcon, LockIcon, AlertIcon, CloseIcon } from '@/app/components/icons';
import logger from './utils/logger';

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

  // (Keep all your existing handler functions - handleGoogleSignIn, handleSignUp, handleLogin)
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
        logger.log('User metadata:', user.metadata);

        // AGUARDAR auth.currentUser estar disponível (timing crítico!)
        logger.log('⏳ Aguardando auth().currentUser estar disponível...');
        let waitCount = 0;
        while (!auth().currentUser && waitCount < 10) {
          await new Promise(resolve => setTimeout(resolve, 200));
          waitCount++;
          logger.log(`⏳ Tentativa ${waitCount}/10 - auth().currentUser:`, !!auth().currentUser);
        }

        if (!auth().currentUser) {
          logger.error('❌ auth().currentUser ainda não está disponível após 2 segundos');
          throw new Error('Falha na autenticação Firebase');
        }

        logger.log('✅ auth().currentUser disponível:', auth().currentUser?.uid);

        // Verificar se é primeira vez do usuário através de dados locais
        let isNewUser = false;
        try {
          logger.log('🔍 INICIANDO VERIFICAÇÃO DE NOVO USUÁRIO');

          const existingUser = await getData('user');
          const onboardingState = await getData('onboardingState');

          const currentUID = auth().currentUser?.uid;
          const savedUserUID = existingUser?.uid;

          // Se o UID mudou, limpar dados antigos primeiro
          if (savedUserUID && savedUserUID !== currentUID && existingUser) {
            logger.log('🗑️ UID diferente detectado - limpando dados antigos...');
            await clearAllData();
            logger.log('✅ Dados antigos limpos');
          }

          // Verificar se os dados são objetos vazios
          const isEmptyUser = !existingUser || Object.keys(existingUser).length === 0;
          const isEmptyOnboarding = !onboardingState || Object.keys(onboardingState).length === 0;

          isNewUser = isEmptyUser ||
                     isEmptyOnboarding ||
                     (savedUserUID && savedUserUID !== currentUID) ||
                     (onboardingState?.isFirstTime === true);

        } catch (error) {
          logger.log('❌ Erro ao verificar dados locais, assumindo novo usuário:', error);
          isNewUser = true;
        }

        if (isNewUser) {
          logger.log('🆕 Inicializando dados para novo usuário...');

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

            logger.log('✅ Dados inicializados com sucesso');
          } catch (error) {
            logger.error('❌ Erro ao inicializar dados do usuário:', error);
          }

          router.replace('/(tabs)/onboarding');
        } else {
          try {
            const { autoMigrateCurrentUser } = await import('./utils/migrateUserToGamification');
            await autoMigrateCurrentUser();
          } catch (migrationError) {
            logger.error('⚠️ Migration error (non-blocking):', migrationError);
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
            logger.log('📧 Cadastro por email realizado com sucesso');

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

              logger.log('✅ Dados de usuário inicializados com sucesso');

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

        logger.log('📧 Login com email realizado com sucesso');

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
        colors={designSystem.gradients.background.colors}
        start={designSystem.gradients.background.start}
        end={designSystem.gradients.background.end}
        style={styles.gradientBackground}
      >
        <TouchableWithoutFeedback onPress={Keyboard.dismiss}>
          <ScrollView
            contentContainerStyle={styles.scrollContent}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
          >
            {/* Header with Logo/Mascot */}
            <View style={styles.headerSection}>
              <View style={styles.mascotContainer}>
                <Image
                  source={require('@/assets/images/foca.png')}
                  style={styles.mascotImage}
                  contentFit="contain"
                />
              </View>
              <Text style={styles.welcomeText}>Bem-vindo ao Focae!</Text>
              <Text style={styles.subtitleText}>Crie sua conta e comece sua jornada</Text>
            </View>

            {/* Main Card */}
            <View style={styles.card}>
              <Text style={styles.cardTitle}>Crie o seu perfil</Text>

              {/* Form Inputs */}
              <View style={styles.formSection}>
                <ModernInput
                  label="Nome completo"
                  placeholder="Digite seu nome"
                  value={name}
                  onChangeText={setName}
                  leftIcon={<UserIcon size={20} color={designSystem.colors.textSecondary} />}
                  containerStyle={styles.inputContainer}
                />

                <ModernInput
                  label="E-mail"
                  placeholder="seu@email.com"
                  keyboardType="email-address"
                  autoCapitalize="none"
                  value={email}
                  onChangeText={setEmail}
                  leftIcon={<MailIcon size={20} color={designSystem.colors.textSecondary} />}
                  containerStyle={styles.inputContainer}
                />

                <ModernInput
                  label="Senha"
                  placeholder="••••••••"
                  value={password}
                  onChangeText={setPassword}
                  leftIcon={<LockIcon size={20} color={designSystem.colors.textSecondary} />}
                  showPasswordToggle
                  containerStyle={styles.inputContainer}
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
                <Image
                  source={{ uri: 'https://upload.wikimedia.org/wikipedia/commons/5/53/Google_%22G%22_Logo.svg' }}
                  style={styles.googleIcon}
                />
                <Text style={styles.googleButtonText}>
                  {isLoading ? 'ENTRANDO...' : 'CONTINUAR COM O GOOGLE'}
                </Text>
              </TouchableOpacity>

              {/* Login Link */}
              <View style={styles.loginLinkContainer}>
                <Text style={styles.loginText}>Já tem uma conta? </Text>
                <TouchableOpacity onPress={() => setLoginModalVisible(true)}>
                  <Text style={styles.loginLink}>Entrar</Text>
                </TouchableOpacity>
              </View>
            </View>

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
                      {/* Close Button */}
                      <TouchableOpacity
                        style={styles.closeButton}
                        onPress={() => setLoginModalVisible(false)}
                      >
                        <CloseIcon size={24} color="#fff" />
                      </TouchableOpacity>

                      <Text style={styles.modalTitle}>Bem-vindo de volta!</Text>
                      <Text style={styles.modalSubtitle}>Entre para continuar</Text>

                      <ModernInput
                        label="E-mail"
                        placeholder="seu@email.com"
                        keyboardType="email-address"
                        autoCapitalize="none"
                        value={loginEmail}
                        onChangeText={setLoginEmail}
                        leftIcon={<MailIcon size={20} color={designSystem.colors.textSecondary} />}
                        containerStyle={styles.inputContainer}
                      />

                      <ModernInput
                        label="Senha"
                        placeholder="••••••••"
                        value={loginPassword}
                        onChangeText={setLoginPassword}
                        leftIcon={<LockIcon size={20} color={designSystem.colors.textSecondary} />}
                        showPasswordToggle
                        containerStyle={styles.inputContainer}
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
    paddingTop: designSystem.spacing['3xl'],
  },
  headerSection: {
    alignItems: 'center',
    marginBottom: designSystem.spacing.xl,
  },
  mascotContainer: {
    width: 120,
    height: 120,
    borderRadius: designSystem.borderRadius.full,
    backgroundColor: designSystem.colors.white,
    ...designSystem.shadows.lg,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: designSystem.spacing.md,
  },
  mascotImage: {
    width: 100,
    height: 100,
  },
  welcomeText: {
    fontSize: designSystem.typography.fontSize['3xl'],
    fontWeight: designSystem.typography.fontWeight.bold,
    color: designSystem.colors.text,
    marginBottom: designSystem.spacing.xs,
  },
  subtitleText: {
    fontSize: designSystem.typography.fontSize.base,
    color: designSystem.colors.textSecondary,
    textAlign: 'center',
  },
  card: {
    backgroundColor: designSystem.colors.white,
    borderRadius: designSystem.borderRadius['2xl'],
    padding: designSystem.spacing.xl,
    ...designSystem.shadows.xl,
  },
  cardTitle: {
    fontSize: designSystem.typography.fontSize['2xl'],
    fontWeight: designSystem.typography.fontWeight.bold,
    color: designSystem.colors.text,
    marginBottom: designSystem.spacing.lg,
    textAlign: 'center',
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
    backgroundColor: designSystem.colors.errorLight,
    padding: designSystem.spacing.md,
    borderRadius: designSystem.borderRadius.md,
    marginBottom: designSystem.spacing.md,
    gap: designSystem.spacing.sm,
  },
  errorText: {
    flex: 1,
    fontSize: designSystem.typography.fontSize.sm,
    color: designSystem.colors.error,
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
    backgroundColor: designSystem.colors.borderLight,
  },
  dividerText: {
    marginHorizontal: designSystem.spacing.md,
    fontSize: designSystem.typography.fontSize.sm,
    color: designSystem.colors.textMuted,
    fontWeight: designSystem.typography.fontWeight.medium,
  },
  googleButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: designSystem.colors.white,
    borderWidth: 2,
    borderColor: designSystem.colors.border,
    borderRadius: designSystem.borderRadius.xl,
    height: designSystem.components.button.height.lg,
    paddingHorizontal: designSystem.spacing.lg,
    ...designSystem.shadows.sm,
  },
  googleButtonDisabled: {
    opacity: 0.6,
  },
  googleIcon: {
    width: 24,
    height: 24,
    marginRight: designSystem.spacing.sm,
  },
  googleButtonText: {
    fontSize: designSystem.typography.fontSize.base,
    fontWeight: designSystem.typography.fontWeight.bold,
    color: designSystem.colors.text,
  },
  loginLinkContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: designSystem.spacing.lg,
  },
  loginText: {
    fontSize: designSystem.typography.fontSize.sm,
    color: designSystem.colors.textSecondary,
  },
  loginLink: {
    fontSize: designSystem.typography.fontSize.sm,
    fontWeight: designSystem.typography.fontWeight.bold,
    color: designSystem.colors.primary,
  },
  // Modal Styles
  modalOverlay: {
    flex: 1,
    backgroundColor: designSystem.colors.overlay,
    justifyContent: 'flex-end',
  },
  modalCard: {
    backgroundColor: designSystem.colors.white,
    borderTopLeftRadius: designSystem.borderRadius['3xl'],
    borderTopRightRadius: designSystem.borderRadius['3xl'],
    padding: designSystem.spacing.xl,
    paddingTop: designSystem.spacing['2xl'],
    ...designSystem.shadows.xl,
  },
  closeButton: {
    position: 'absolute',
    top: designSystem.spacing.md,
    right: designSystem.spacing.md,
    width: 36,
    height: 36,
    borderRadius: designSystem.borderRadius.full,
    backgroundColor: designSystem.colors.backgroundGray,
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 1,
  },
  closeButtonText: {
    fontSize: 20,
    color: designSystem.colors.textSecondary,
    fontWeight: designSystem.typography.fontWeight.bold,
  },
  modalTitle: {
    fontSize: designSystem.typography.fontSize['2xl'],
    fontWeight: designSystem.typography.fontWeight.bold,
    color: designSystem.colors.text,
    marginBottom: designSystem.spacing.xs,
    textAlign: 'center',
  },
  modalSubtitle: {
    fontSize: designSystem.typography.fontSize.base,
    color: designSystem.colors.textSecondary,
    marginBottom: designSystem.spacing.xl,
    textAlign: 'center',
  },
  loginButton: {
    marginTop: designSystem.spacing.md,
  },
});
