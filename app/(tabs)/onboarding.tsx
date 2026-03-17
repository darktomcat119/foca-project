import { getOnboardingManager, onboardingSteps } from '@/app/data/onboardingSystem';
import DateTimePicker from '@react-native-community/datetimepicker';
import { useRouter } from 'expo-router';
import React, { useEffect, useState, useRef } from 'react';
import {
  Animated,
  Dimensions,
  Image,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import ReAnimated, { useAnimatedStyle, useSharedValue, withSpring, withTiming, Easing } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import TaskChecklistOnboarding from '../components/TaskChecklistOnboarding';
import { TargetIcon, ChartIcon, TrophyIcon, StarIcon, UserIcon, SealIcon, BellIcon, CheckCircleIcon, PartyIcon, CoinIcon, FlameIcon, SparkleIcon, ShoppingBagIcon } from '../components/icons';
import FireworksEffect from '../components/FireworksEffect';
import { designSystem } from '../theme/designSystem';
import { GradientButton } from '../components/ui/GradientButton';
import gamificationHaptics from '../utils/hapticFeedback';
import logger from '../utils/logger';

const OB_COLORS = {
  // Background gradient
  bgGradient: ['#1A1F3A', '#2D1B3D', '#1A1F3A'] as const,

  // Text hierarchy
  textPrimary: '#FFFFFF',
  textSecondary: 'rgba(255, 255, 255, 0.9)',
  textTertiary: 'rgba(255, 255, 255, 0.8)',
  textMuted: 'rgba(255, 255, 255, 0.7)',
  textSubtle: 'rgba(255, 255, 255, 0.6)',
  textHint: 'rgba(255, 255, 255, 0.5)',
  textDim: 'rgba(255, 255, 255, 0.4)',

  // Surfaces (glass-like overlays)
  surfaceLight: 'rgba(255, 255, 255, 0.15)',
  surfaceMedium: 'rgba(255, 255, 255, 0.1)',
  surfaceSubtle: 'rgba(255, 255, 255, 0.08)',
  surfaceFaint: 'rgba(255, 255, 255, 0.06)',
  surfaceMin: 'rgba(255, 255, 255, 0.05)',

  // Borders
  borderLight: 'rgba(255, 255, 255, 0.2)',
  borderSubtle: 'rgba(255, 255, 255, 0.15)',
  borderFaint: 'rgba(255, 255, 255, 0.1)',

  // Shadows
  shadow: 'rgba(0, 0, 0, 0.3)',

  // Footer
  footerBg: 'rgba(26, 31, 58, 0.95)',

  // Gold/coin accents
  goldGlow: 'rgba(255, 215, 0, 0.4)',
  goldGlowMedium: 'rgba(255, 215, 0, 0.3)',
  goldGlowSubtle: 'rgba(255, 215, 0, 0.2)',
  goldGlowFaint: 'rgba(255, 215, 0, 0.15)',

  // Accent glows
  cyanGlow: 'rgba(88, 216, 255, 0.25)',
  purpleGlow: 'rgba(206, 130, 255, 0.15)',
  pinkGlow: 'rgba(255, 107, 157, 0.2)',
  orangeGlow: 'rgba(255, 107, 53, 0.1)',
  orangeGlowMedium: 'rgba(255, 165, 0, 0.1)',
  rewardGoldGlow: 'rgba(255, 200, 0, 0.2)',

  // Button accents
  accentPurple: '#5B4CFF',
  accentRed: '#D32F2F',

  // Progress bar
  progressFill: 'rgba(255, 255, 255, 0.12)',
} as const;

const { width, height } = Dimensions.get('window');

// Helper function to render step icons
const renderStepIcon = (stepIcon?: string) => {
  const iconProps = { size: 28, color: designSystem.colors.xp };

  switch (stepIcon) {
    case 'seal':
      return <SealIcon {...iconProps} color={designSystem.colors.primaryLight} />;
    case 'user':
      return <UserIcon {...iconProps} color={designSystem.colors.accentPurple} />;
    case 'check':
      return <CheckCircleIcon {...iconProps} color={designSystem.colors.secondary} />;
    case 'bell':
      return <BellIcon {...iconProps} color={designSystem.colors.xp} />;
    case 'party':
      return <PartyIcon {...iconProps} color={designSystem.colors.accentPink} />;
    case 'sparkle':
      return <SparkleIcon {...iconProps} />;
    default:
      return null;
  }
};

// Floating particle component
const FloatingParticle = ({ delay = 0 }: { delay?: number }) => {
  const translateY = useRef(new Animated.Value(0)).current;
  const opacity = useRef(new Animated.Value(0)).current;
  const leftPosition = useRef(Math.random() * 80 + 10).current;
  const topPosition = useRef(Math.random() * 80 + 10).current;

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
              toValue: 0.8,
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
          left: `${leftPosition}%`,
          top: `${topPosition}%`,
        },
      ]}
    >
      <StarIcon size={14} color={designSystem.colors.xp} />
    </Animated.View>
  );
};

interface OnboardingScreenProps {
  onComplete?: () => void;
}

export default function OnboardingScreen({ onComplete }: OnboardingScreenProps) {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const [currentStepIndex, setCurrentStepIndex] = useState(0);
  const [manager] = useState(() => getOnboardingManager());

  // Animations
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(30)).current;

  // Reanimated press animations (top-level for Hermes)
  const continueScale = useSharedValue(1);
  const skipScale = useSharedValue(1);
  const startJourneyScale = useSharedValue(1);
  const progressWidth = useSharedValue(0);

  const continueAnimStyle = useAnimatedStyle(() => ({
    transform: [{ scale: continueScale.value }],
  }));
  const skipAnimStyle = useAnimatedStyle(() => ({
    transform: [{ scale: skipScale.value }],
  }));
  const startJourneyAnimStyle = useAnimatedStyle(() => ({
    transform: [{ scale: startJourneyScale.value }],
  }));
  const progressBarAnimStyle = useAnimatedStyle(() => ({
    width: `${progressWidth.value}%`,
  }));

  useEffect(() => {
    initializeOnboarding();
  }, []);

  useEffect(() => {
    // Reset and play animation when step changes
    fadeAnim.setValue(0);
    slideAnim.setValue(30);

    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 500,
        useNativeDriver: true,
      }),
      Animated.spring(slideAnim, {
        toValue: 0,
        tension: 50,
        friction: 8,
        useNativeDriver: true,
      }),
    ]).start();

    // Animate progress bar
    const pct = ((currentStepIndex + 1) / onboardingSteps.length) * 100;
    progressWidth.value = withTiming(pct, { duration: 600, easing: Easing.out(Easing.cubic) });
  }, [currentStepIndex]);

  const initializeOnboarding = async () => {
    logger.log('🎓 ONBOARDING: Inicializando...');

    await manager.initializeOnboarding();

    const currentStep = manager.getCurrentStep();
    logger.log('🎓 ONBOARDING: Step atual recebido:', currentStep);

    if (currentStep) {
      const stepIndex = onboardingSteps.findIndex((step: any) => step.id === currentStep.id);
      logger.log('🎓 ONBOARDING: Índice do step:', stepIndex, 'de', onboardingSteps.length);
      setCurrentStepIndex(stepIndex);
    } else {
      logger.log('🎓 ONBOARDING: Nenhum step atual - iniciando do zero');
      setCurrentStepIndex(0);
    }
  };

  const handleNext = async () => {
    gamificationHaptics.buttonPress();
    const currentStep = onboardingSteps[currentStepIndex];

    if (currentStep.id !== 'task_selection') {
      await manager.completeStep(currentStep.id);
    }

    if (currentStepIndex >= onboardingSteps.length - 1) {
      gamificationHaptics.levelUp();
      router.replace('/(tabs)/daily-checkin' as any);
      return;
    }

    setCurrentStepIndex(prev => prev + 1);
  };

  const handleTaskSelection = async (selectedTaskIds: string[]) => {
    try {
      gamificationHaptics.success();
      await manager.handleTaskSelection(selectedTaskIds);
      setCurrentStepIndex(prev => prev + 1);
    } catch (error) {
      logger.error('Error saving task selection:', error);
    }
  };

  const handleSkip = async () => {
    gamificationHaptics.buttonPress();
    const currentStep = onboardingSteps[currentStepIndex];
    if (currentStep.skippable) {
      await manager.skipStep(currentStep.id);
      router.replace('/(tabs)/daily-checkin' as any);
      onComplete?.();
    }
  };

  const renderWelcomeStep = () => {
    const step = onboardingSteps[currentStepIndex];
    const isTaskSelection = step.id === 'task_selection';

    return (
      <View style={styles.container}>
        <LinearGradient
          colors={OB_COLORS.bgGradient as any}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.gradientBackground}
        >
          {/* Floating particles */}
          {[...Array(6)].map((_, i) => (
            <FloatingParticle key={i} delay={i * 500} />
          ))}

          <ScrollView
            contentContainerStyle={[
              styles.scrollContent,
              { paddingTop: insets.top + 20, paddingBottom: insets.bottom + 100 },
            ]}
            showsVerticalScrollIndicator={false}
          >
            {/* Animated Progress Bar */}
            <View style={styles.progressContainer}>
              <View style={styles.progressBarTrack}>
                <ReAnimated.View style={[styles.progressBarFillAnim, progressBarAnimStyle]}>
                  <LinearGradient
                    colors={[designSystem.colors.primary, designSystem.colors.accentPink]}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 0 }}
                    style={styles.progressBarGradient}
                  />
                </ReAnimated.View>
              </View>
              <Text style={styles.progressLabel}>
                {currentStepIndex + 1} / {onboardingSteps.length}
              </Text>
            </View>

            <Animated.View
              style={[
                styles.contentContainer,
                {
                  opacity: fadeAnim,
                  transform: [{ translateY: slideAnim }]
                }
              ]}
            >
              {/* Step Icon / Coach Mascot */}
              {step.id === 'welcome_intro' ? (
                <View style={styles.welcomeMascotContainer}>
                  <LinearGradient
                    colors={[OB_COLORS.cyanGlow, OB_COLORS.purpleGlow, 'transparent']}
                    style={styles.mascotGlowLarge}
                  />
                  <Image
                    source={require('@/assets/images/foca-festa.png')}
                    style={styles.welcomeMascot}
                    resizeMode="contain"
                  />
                </View>
              ) : step.icon ? (
                <View style={styles.iconContainer}>
                  <LinearGradient
                    colors={[OB_COLORS.goldGlowMedium, OB_COLORS.orangeGlowMedium]}
                    style={styles.iconGlow}
                  />
                  <Image source={step.icon} style={styles.stepIcon} resizeMode="contain" />
                </View>
              ) : null}

              {/* Title with icon */}
              {!isTaskSelection && (
                <>
                  <View style={styles.titleContainer}>
                    <Text style={styles.stepTitle}>{step.title}</Text>
                    {step.stepIcon && (
                      <View style={styles.stepIconWrapper}>
                        {renderStepIcon(step.stepIcon)}
                      </View>
                    )}
                  </View>
                  <Text style={styles.stepDescription}>{step.description}</Text>
                </>
              )}

              {/* Step specific content */}
              {step.id === 'welcome_intro' && (
                <View style={styles.featuresContainer}>
                  <FeatureItem
                    icon={require('@/assets/images/lista-tarefas.png')}
                    title="Tarefas Inteligentes"
                    description="Organize suas atividades com gamificação"
                  />
                  <FeatureItem
                    icon={require('@/assets/images/medalha.png')}
                    title="Sistema de Conquistas"
                    description="Desbloqueie troféus conforme progride"
                  />
                  <FeatureItem
                    icon={require('@/assets/images/mensagem-coach.png')}
                    title="Coach Pessoal"
                    description="Receba dicas e encorajamento personalizado"
                  />
                </View>
              )}

              {step.id === 'welcome_benefits' && (
                <View style={styles.benefitsContainer}>
                  <BenefitItem
                    icon={<TargetIcon size={36} color={designSystem.colors.primaryLight} />}
                    title="Foco Aprimorado"
                    description="Mantenha-se concentrado nas suas metas principais"
                  />
                  <BenefitItem
                    icon={<ChartIcon size={36} color={designSystem.colors.secondary} />}
                    title="Progresso Visível"
                    description="Veja sua evolução através de níveis e estatísticas"
                  />
                  <BenefitItem
                    icon={<TrophyIcon size={36} color={designSystem.colors.xp} />}
                    title="Motivação Constante"
                    description="Conquistas e recompensas mantêm você engajado"
                  />
                </View>
              )}

              {step.id === 'user_setup' && (
                <ProfileSetupForm onComplete={handleNext} />
              )}

              {step.id === 'task_selection' && step.tasks && (
                <View style={styles.taskSelectionContainer}>
                  <View style={styles.titleContainer}>
                    <Image source={require('@/assets/images/lapisCaderno.png')} style={{ width: 36, height: 36, marginRight: 8 }} resizeMode="contain" />
                    <Text style={styles.stepTitle}>{step.title}</Text>
                    {step.stepIcon && (
                      <View style={styles.stepIconWrapper}>
                        {renderStepIcon(step.stepIcon)}
                      </View>
                    )}
                  </View>
                  <Text style={styles.stepDescription}>{step.description}</Text>
                  <TaskChecklistOnboarding
                    tasks={step.tasks}
                    onComplete={handleTaskSelection}
                  />
                </View>
              )}

              {step.id === 'gamification_intro' && (
                <View style={styles.gamificationContainer}>
                  <Image source={require('@/assets/images/desenvolva-habito.png')} style={{ width: 80, height: 80, alignSelf: 'center', marginBottom: 8 }} resizeMode="contain" />
                  <GamificationFeature
                    icon={<StarIcon size={32} />}
                    title="XP e Niveis"
                    description="Ganhe XP a cada check-in. Complete tarefas para subir de nivel!"
                    color={designSystem.colors.xp}
                  />
                  <GamificationFeature
                    icon={<CoinIcon size={32} />}
                    title="Moedas"
                    description="Acumule moedas para comprar power-ups e skins na loja."
                    color={designSystem.colors.coins}
                  />
                  <GamificationFeature
                    icon={<FlameIcon size={32} />}
                    title="Sequencia Diaria"
                    description="Faca check-in todo dia para manter sua sequencia e ganhar bonus!"
                    color={designSystem.colors.streak}
                  />
                  <GamificationFeature
                    icon={<TrophyIcon size={32} color={designSystem.colors.accentPurple} />}
                    title="Conquistas"
                    description="Desbloqueie conquistas especiais conforme voce progride."
                    color={designSystem.colors.accentPurple}
                  />
                </View>
              )}

              {step.id === 'interactive_tutorial' && (
                <InteractiveTutorial onComplete={handleNext} onSkip={handleSkip} />
              )}

              {step.id === 'notification_time' && (
                <NotificationTimeSetup onComplete={handleNext} onSkip={handleSkip} />
              )}

              {step.id === 'onboarding_complete' && (
                <View style={styles.completionContainer}>
                  {/* Celebration mascot */}
                  <View style={styles.celebrationMascot}>
                    <LinearGradient
                      colors={[OB_COLORS.goldGlow, OB_COLORS.pinkGlow, 'transparent']}
                      style={styles.mascotGlow}
                    />
                    <Image
                      source={require('@/assets/images/foca-praia.gif')}
                      style={styles.celebrationImage}
                      resizeMode="contain"
                    />
                  </View>

                  {/* Reward card */}
                  <View style={styles.rewardCard}>
                    <LinearGradient
                      colors={[OB_COLORS.rewardGoldGlow, OB_COLORS.orangeGlow]}
                      style={styles.rewardCardGradient}
                    />
                    <View style={styles.rewardRow}>
                      <View style={styles.rewardItem}>
                        <View style={[styles.rewardIconCircle, { backgroundColor: designSystem.colors.xp + '4D' }]}>
                          <StarIcon size={28} color={designSystem.colors.xp} />
                        </View>
                        <Text style={styles.rewardValue}>+{step.xpReward || 50}</Text>
                        <Text style={styles.rewardLabel}>XP Bônus</Text>
                      </View>
                      <View style={styles.rewardDivider} />
                      <View style={styles.rewardItem}>
                        <View style={[styles.rewardIconCircle, { backgroundColor: designSystem.colors.coins + '4D' }]}>
                          <CoinIcon size={28} color={designSystem.colors.coins} />
                        </View>
                        <Text style={styles.rewardValue}>+10</Text>
                        <Text style={styles.rewardLabel}>Moedas</Text>
                      </View>
                      <View style={styles.rewardDivider} />
                      <View style={styles.rewardItem}>
                        <View style={[styles.rewardIconCircle, { backgroundColor: designSystem.colors.streak + '4D' }]}>
                          <FlameIcon size={28} color={designSystem.colors.streak} />
                        </View>
                        <Text style={styles.rewardValue}>1</Text>
                        <Text style={styles.rewardLabel}>Dia Streak</Text>
                      </View>
                    </View>
                  </View>

                  {/* Features unlocked */}
                  <View style={styles.featuresUnlocked}>
                    <Text style={styles.featuresTitle}>Recursos Desbloqueados</Text>
                    <View style={styles.featuresList}>
                      <View style={styles.featureUnlocked}>
                        <CheckCircleIcon size={20} color={designSystem.colors.secondary} />
                        <Text style={styles.featureText}>Check-in diário com coach</Text>
                      </View>
                      <View style={styles.featureUnlocked}>
                        <CheckCircleIcon size={20} color={designSystem.colors.secondary} />
                        <Text style={styles.featureText}>Sistema de conquistas</Text>
                      </View>
                      <View style={styles.featureUnlocked}>
                        <CheckCircleIcon size={20} color={designSystem.colors.secondary} />
                        <Text style={styles.featureText}>Loja de recompensas</Text>
                      </View>
                      <View style={styles.featureUnlocked}>
                        <CheckCircleIcon size={20} color={designSystem.colors.secondary} />
                        <Text style={styles.featureText}>Timer Pomodoro</Text>
                      </View>
                    </View>
                  </View>
                </View>
              )}
            </Animated.View>
          </ScrollView>

          {/* Fireworks effect for final step */}
          {step.id === 'onboarding_complete' && <FireworksEffect />}

          {/* Action Buttons */}
          {step.id !== 'user_setup' && step.id !== 'task_selection' && step.id !== 'notification_time' && step.id !== 'interactive_tutorial' && (
            <View style={[styles.buttonContainer, { paddingBottom: insets.bottom + 20 }]}>
              {step.skippable && (
                <ReAnimated.View style={[skipAnimStyle, { flex: 1 }]}>
                  <TouchableOpacity
                    style={styles.skipButton}
                    onPress={handleSkip}
                    onPressIn={() => { skipScale.value = withSpring(0.95, { damping: 15 }); }}
                    onPressOut={() => { skipScale.value = withSpring(1, { damping: 15 }); }}
                    activeOpacity={0.9}
                  >
                    <Text style={styles.skipButtonText}>Pular</Text>
                  </TouchableOpacity>
                </ReAnimated.View>
              )}

              {step.id === 'onboarding_complete' ? (
                <ReAnimated.View style={[startJourneyAnimStyle, { width: '100%' }]}>
                  <TouchableOpacity
                    style={styles.startJourneyButton}
                    onPress={handleNext}
                    onPressIn={() => { startJourneyScale.value = withSpring(0.95, { damping: 15 }); }}
                    onPressOut={() => { startJourneyScale.value = withSpring(1, { damping: 15 }); }}
                    activeOpacity={0.9}
                  >
                    <LinearGradient
                      colors={[designSystem.colors.secondary, designSystem.colors.secondaryDark]}
                      start={{ x: 0, y: 0 }}
                      end={{ x: 1, y: 1 }}
                      style={styles.startJourneyGradient}
                    >
                      <SparkleIcon size={22} />
                      <Text style={styles.startJourneyText}>Comecar Minha Jornada!</Text>
                      <PartyIcon size={24} color={OB_COLORS.textPrimary} />
                    </LinearGradient>
                  </TouchableOpacity>
                </ReAnimated.View>
              ) : (
                <ReAnimated.View style={[continueAnimStyle, { flex: 2 }]}>
                  <TouchableOpacity
                    onPress={handleNext}
                    onPressIn={() => { continueScale.value = withSpring(0.95, { damping: 15 }); }}
                    onPressOut={() => { continueScale.value = withSpring(1, { damping: 15 }); }}
                    activeOpacity={0.9}
                  >
                    <LinearGradient
                      colors={[designSystem.colors.primary, OB_COLORS.accentPurple]}
                      start={{ x: 0, y: 0 }}
                      end={{ x: 1, y: 1 }}
                      style={styles.continueButtonGradient}
                    >
                      <Text style={styles.continueButtonText}>Continuar</Text>
                      <SparkleIcon size={20} />
                    </LinearGradient>
                  </TouchableOpacity>
                </ReAnimated.View>
              )}
            </View>
          )}
        </LinearGradient>
      </View>
    );
  };

  return renderWelcomeStep();
}

// Feature item component
function FeatureItem({ icon, title, description }: { icon: any; title: string; description: string }) {
  return (
    <View style={styles.featureItem}>
      <LinearGradient
        colors={[OB_COLORS.surfaceMedium, OB_COLORS.surfaceMin]}
        style={styles.featureGradient}
      />
      <Image source={icon} style={styles.featureIcon} />
      <View style={styles.featureContent}>
        <Text style={styles.featureTitle}>{title}</Text>
        <Text style={styles.featureDescription}>{description}</Text>
      </View>
    </View>
  );
}

// Benefit item component
function BenefitItem({ icon, title, description }: { icon: React.ReactNode; title: string; description: string }) {
  return (
    <View style={styles.benefitItem}>
      <View style={styles.benefitIconContainer}>
        {icon}
      </View>
      <View style={styles.benefitContent}>
        <Text style={styles.benefitTitle}>{title}</Text>
        <Text style={styles.benefitDescription}>{description}</Text>
      </View>
    </View>
  );
}

// Gamification feature item for onboarding
function GamificationFeature({ icon, title, description, color }: { icon: React.ReactNode; title: string; description: string; color: string }) {
  return (
    <View style={[styles.gamificationItem, { borderColor: color + '30' }]}>
      <View style={[styles.gamificationIconCircle, { backgroundColor: color + '20' }]}>
        {icon}
      </View>
      <View style={styles.gamificationContent}>
        <Text style={[styles.gamificationTitle, { color }]}>{title}</Text>
        <Text style={styles.gamificationDesc}>{description}</Text>
      </View>
    </View>
  );
}

// Notification time setup component
function NotificationTimeSetup({ onComplete, onSkip }: { onComplete: () => void; onSkip: () => void }) {
  const [selectedTime, setSelectedTime] = useState(new Date());
  const [showPicker, setShowPicker] = useState(Platform.OS === 'ios');
  const [manager] = useState(() => getOnboardingManager());

  useEffect(() => {
    const defaultTime = new Date();
    defaultTime.setHours(9, 0, 0, 0);
    setSelectedTime(defaultTime);
  }, []);

  const handleTimeChange = (event: any, date?: Date) => {
    if (Platform.OS === 'android') {
      setShowPicker(false);
    }
    if (date) {
      setSelectedTime(date);
    }
  };

  const handleSave = async () => {
    try {
      const { setData, getData } = await import('@/app/dataManager');
      const userData = await getData('user') || {};
      userData.notificationTime = {
        hours: selectedTime.getHours(),
        minutes: selectedTime.getMinutes(),
      };
      await setData('user', userData);

      try {
        const Notifications = await import('expo-notifications');
        await Notifications.cancelAllScheduledNotificationsAsync();
        await Notifications.scheduleNotificationAsync({
          content: {
            title: 'Hora do Check-in!',
            body: 'Vamos ver como foi o seu dia?',
            sound: true,
          },
          trigger: {
            type: Notifications.SchedulableTriggerInputTypes.DAILY,
            hour: selectedTime.getHours(),
            minute: selectedTime.getMinutes(),
          },
        });
        logger.log('✅ Notificação agendada para:', selectedTime.getHours() + ':' + selectedTime.getMinutes());
      } catch (error) {
        logger.log('⚠️ Erro ao agendar notificação:', error);
      }

      await manager.completeStep('notification_time');
      onComplete();
    } catch (error) {
      logger.error('Error saving notification time:', error);
      onComplete();
    }
  };

  const formatTime = (date: Date) => {
    const hours = date.getHours().toString().padStart(2, '0');
    const minutes = date.getMinutes().toString().padStart(2, '0');
    return `${hours}:${minutes}`;
  };

  return (
    <View style={styles.notificationSetup}>
      <View style={styles.timePickerContainer}>
        {Platform.OS === 'android' && !showPicker && (
          <TouchableOpacity
            style={styles.timeButton}
            onPress={() => setShowPicker(true)}
          >
            <LinearGradient
              colors={[OB_COLORS.surfaceLight, OB_COLORS.surfaceMin]}
              style={styles.timeButtonGradient}
            >
              <Text style={styles.timeButtonText}>{formatTime(selectedTime)}</Text>
              <Text style={styles.timeButtonSubtext}>Toque para alterar</Text>
            </LinearGradient>
          </TouchableOpacity>
        )}

        {(showPicker || Platform.OS === 'ios') && (
          <DateTimePicker
            value={selectedTime}
            mode="time"
            is24Hour={true}
            display={Platform.OS === 'ios' ? 'spinner' : 'default'}
            onChange={handleTimeChange}
            style={styles.timePicker}
            textColor={OB_COLORS.textPrimary}
          />
        )}
      </View>

      <View style={styles.notificationButtons}>
        <TouchableOpacity style={styles.skipButtonSmall} onPress={onSkip}>
          <Text style={styles.skipButtonText}>Pular</Text>
        </TouchableOpacity>

        <GradientButton
          title="Continuar"
          onPress={handleSave}
          variant="primary"
          size="lg"
          style={{ flex: 2 }}
        />
      </View>
    </View>
  );
}

// Profile setup form component
function ProfileSetupForm({ onComplete }: { onComplete: () => void }) {
  const [displayName, setDisplayName] = useState('');
  const [manager] = useState(() => getOnboardingManager());

  const handleSubmit = async () => {
    if (displayName.trim()) {
      try {
        await manager.handleSetupProfile(displayName.trim());
        onComplete();
      } catch (error) {
        logger.error('Error setting up profile:', error);
        onComplete();
      }
    }
  };

  return (
    <View style={styles.profileSetup}>
      <View style={styles.inputWrapper}>
        <Text style={styles.inputLabel}>Como você gostaria de ser chamado?</Text>
        <View style={styles.inputContainer}>
          <LinearGradient
            colors={[OB_COLORS.surfaceMedium, OB_COLORS.surfaceMin]}
            style={styles.inputGradient}
          />
          <UserIcon size={20} color={designSystem.colors.primary} />
          <TextInput
            style={styles.textInput}
            placeholder="Seu nome"
            placeholderTextColor={OB_COLORS.textDim}
            value={displayName}
            onChangeText={setDisplayName}
            maxLength={30}
          />
        </View>
      </View>

      <GradientButton
        title="Começar Jornada!"
        onPress={handleSubmit}
        variant="success"
        size="lg"
        fullWidth
        disabled={!displayName.trim()}
      />
    </View>
  );
}

// Interactive tutorial — mini check-in practice
function InteractiveTutorial({ onComplete, onSkip }: { onComplete: () => void; onSkip: () => void }) {
  const [tutorialStep, setTutorialStep] = useState<'ask' | 'feedback' | 'done'>('ask');
  const [answer, setAnswer] = useState<boolean | null>(null);
  const [manager] = useState(() => getOnboardingManager());

  // Press animations (top-level for Hermes)
  const yesScale = useSharedValue(1);
  const noScale = useSharedValue(1);
  const yesAnimStyle = useAnimatedStyle(() => ({ transform: [{ scale: yesScale.value }] }));
  const noAnimStyle = useAnimatedStyle(() => ({ transform: [{ scale: noScale.value }] }));

  const handleAnswer = async (completed: boolean) => {
    setAnswer(completed);
    if (completed) {
      gamificationHaptics.success();
    } else {
      gamificationHaptics.warning();
    }
    setTutorialStep('feedback');

    // Auto-advance after short delay
    setTimeout(() => {
      setTutorialStep('done');
    }, 1500);
  };

  const handleFinish = async () => {
    gamificationHaptics.levelUp();
    await manager.completeStep('interactive_tutorial');
    onComplete();
  };

  return (
    <View style={tutorialStyles.container}>
      {/* Coach mascot */}
      <Image
        source={
          tutorialStep === 'feedback' && answer
            ? require('@/assets/images/tasks/feliz.png')
            : tutorialStep === 'feedback' && !answer
            ? require('@/assets/images/tasks/papelada.png')
            : require('@/assets/images/foca.png')
        }
        style={tutorialStyles.mascot}
        resizeMode="contain"
      />

      {/* Speech bubble */}
      <View style={tutorialStyles.speechBubble}>
        {tutorialStep === 'ask' && (
          <>
            <Text style={tutorialStyles.questionLabel}>Voce fez:</Text>
            <Text style={tutorialStyles.questionTask}>Beber agua? 💧</Text>
            <Text style={tutorialStyles.hint}>
              (Isso e so um exemplo! Toque em Sim ou Nao)
            </Text>
          </>
        )}
        {tutorialStep === 'feedback' && answer && (
          <Text style={tutorialStyles.feedbackText}>
            Boa! Voce ganhou +10 XP! ⭐
          </Text>
        )}
        {tutorialStep === 'feedback' && !answer && (
          <Text style={tutorialStyles.feedbackText}>
            Tudo bem! Amanha voce consegue! 💪
          </Text>
        )}
        {tutorialStep === 'done' && (
          <Text style={tutorialStyles.feedbackText}>
            Perfeito! E assim que funciona — rapido e facil! 🎉
          </Text>
        )}
      </View>

      {/* Buttons */}
      {tutorialStep === 'ask' && (
        <View style={tutorialStyles.buttonRow}>
          <ReAnimated.View style={[noAnimStyle, { flex: 1 }]}>
            <TouchableOpacity
              onPress={() => handleAnswer(false)}
              onPressIn={() => { noScale.value = withSpring(0.93, { damping: 15 }); }}
              onPressOut={() => { noScale.value = withSpring(1, { damping: 15 }); }}
              activeOpacity={0.9}
            >
              <LinearGradient
                colors={[designSystem.colors.accentRed, OB_COLORS.accentRed]}
                style={tutorialStyles.noBtn}
              >
                <Text style={tutorialStyles.btnText}>Nao</Text>
              </LinearGradient>
            </TouchableOpacity>
          </ReAnimated.View>
          <ReAnimated.View style={[yesAnimStyle, { flex: 1 }]}>
            <TouchableOpacity
              onPress={() => handleAnswer(true)}
              onPressIn={() => { yesScale.value = withSpring(0.93, { damping: 15 }); }}
              onPressOut={() => { yesScale.value = withSpring(1, { damping: 15 }); }}
              activeOpacity={0.9}
            >
              <LinearGradient
                colors={[designSystem.colors.secondary, designSystem.colors.secondaryDark]}
                style={tutorialStyles.yesBtn}
              >
                <Text style={tutorialStyles.btnText}>Sim</Text>
              </LinearGradient>
            </TouchableOpacity>
          </ReAnimated.View>
        </View>
      )}

      {tutorialStep === 'done' && (
        <View style={tutorialStyles.finishRow}>
          <TouchableOpacity style={tutorialStyles.skipSmall} onPress={onSkip}>
            <Text style={tutorialStyles.skipText}>Pular</Text>
          </TouchableOpacity>
          <TouchableOpacity onPress={handleFinish} style={{ flex: 2 }}>
            <LinearGradient
              colors={[designSystem.colors.primary, OB_COLORS.accentPurple]}
              style={tutorialStyles.continueBtn}
            >
              <Text style={tutorialStyles.continueBtnText}>Continuar</Text>
              <SparkleIcon size={20} />
            </LinearGradient>
          </TouchableOpacity>
        </View>
      )}

      {/* XP reward preview */}
      {tutorialStep === 'done' && (
        <View style={tutorialStyles.rewardBadge}>
          <StarIcon size={18} />
          <Text style={tutorialStyles.rewardText}>+10 XP bonus de tutorial!</Text>
        </View>
      )}
    </View>
  );
}

const tutorialStyles = StyleSheet.create({
  container: {
    width: '100%',
    alignItems: 'center',
    gap: 20,
  },
  mascot: {
    width: 120,
    height: 120,
    marginBottom: 8,
  },
  speechBubble: {
    backgroundColor: OB_COLORS.surfaceMedium,
    borderRadius: 20,
    padding: 24,
    width: '100%',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: OB_COLORS.borderSubtle,
  },
  questionLabel: {
    fontSize: 16,
    color: OB_COLORS.textMuted,
    fontWeight: '500',
  },
  questionTask: {
    fontSize: 24,
    fontWeight: '800',
    color: OB_COLORS.textPrimary,
    marginTop: 8,
    textAlign: 'center',
  },
  hint: {
    fontSize: 13,
    color: OB_COLORS.textDim,
    marginTop: 12,
    textAlign: 'center',
    fontStyle: 'italic',
  },
  feedbackText: {
    fontSize: 18,
    fontWeight: '700',
    color: OB_COLORS.textPrimary,
    textAlign: 'center',
    lineHeight: 26,
  },
  buttonRow: {
    flexDirection: 'row',
    gap: 12,
    width: '100%',
  },
  yesBtn: {
    borderRadius: 18,
    paddingVertical: 18,
    alignItems: 'center',
    shadowColor: designSystem.colors.secondary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.4,
    shadowRadius: 10,
    elevation: 6,
  },
  noBtn: {
    borderRadius: 18,
    paddingVertical: 18,
    alignItems: 'center',
    shadowColor: designSystem.colors.accentRed,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.4,
    shadowRadius: 10,
    elevation: 6,
  },
  btnText: {
    fontSize: 20,
    fontWeight: '800',
    color: OB_COLORS.textPrimary,
  },
  finishRow: {
    flexDirection: 'row',
    gap: 12,
    width: '100%',
  },
  skipSmall: {
    flex: 1,
    paddingVertical: 16,
    borderRadius: 16,
    borderWidth: 2,
    borderColor: OB_COLORS.borderLight,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: OB_COLORS.surfaceMin,
  },
  skipText: {
    fontSize: 16,
    color: OB_COLORS.textMuted,
    fontWeight: '600',
  },
  continueBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 16,
    borderRadius: 16,
    gap: 10,
  },
  continueBtnText: {
    fontSize: 18,
    fontWeight: '800',
    color: OB_COLORS.textPrimary,
  },
  rewardBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: OB_COLORS.goldGlowFaint,
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: OB_COLORS.goldGlowMedium,
  },
  rewardText: {
    fontSize: 14,
    fontWeight: '700',
    color: designSystem.colors.xp,
  },
});

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  gradientBackground: {
    flex: 1,
  },
  particle: {
    position: 'absolute',
    zIndex: 0,
  },
  scrollContent: {
    flexGrow: 1,
    paddingHorizontal: 24,
  },
  progressContainer: {
    alignItems: 'center',
    paddingVertical: 16,
    gap: 8,
  },
  progressBarTrack: {
    width: '80%',
    height: 8,
    borderRadius: 4,
    backgroundColor: OB_COLORS.progressFill,
    overflow: 'hidden',
  },
  progressBarFillAnim: {
    height: '100%',
    borderRadius: 4,
    overflow: 'hidden',
  },
  progressBarGradient: {
    flex: 1,
    borderRadius: 4,
  },
  progressLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: OB_COLORS.textHint,
    letterSpacing: 0.5,
  },
  contentContainer: {
    flex: 1,
    alignItems: 'center',
  },
  iconContainer: {
    width: 140,
    height: 140,
    borderRadius: 70,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 24,
    borderWidth: 3,
    borderColor: OB_COLORS.goldGlow,
  },
  iconGlow: {
    position: 'absolute',
    width: '100%',
    height: '100%',
    borderRadius: 70,
  },
  stepIcon: {
    width: 100,
    height: 100,
  },
  titleContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    marginBottom: 12,
  },
  stepIconWrapper: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: OB_COLORS.surfaceLight,
    justifyContent: 'center',
    alignItems: 'center',
  },
  stepTitle: {
    fontSize: 28,
    fontWeight: '800',
    color: OB_COLORS.textPrimary,
    textAlign: 'center',
    textShadowColor: OB_COLORS.shadow,
    textShadowOffset: { width: 0, height: 2 },
    textShadowRadius: 4,
  },
  stepDescription: {
    fontSize: 16,
    color: OB_COLORS.textTertiary,
    textAlign: 'center',
    lineHeight: 24,
    marginBottom: 32,
    paddingHorizontal: 16,
  },
  featuresContainer: {
    width: '100%',
    gap: 16,
  },
  featureItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: OB_COLORS.surfaceSubtle,
    padding: 16,
    borderRadius: 16,
    gap: 16,
    borderWidth: 1,
    borderColor: OB_COLORS.borderFaint,
    overflow: 'hidden',
  },
  featureGradient: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
  },
  featureIcon: {
    width: 44,
    height: 44,
  },
  featureContent: {
    flex: 1,
  },
  featureTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: OB_COLORS.textPrimary,
    marginBottom: 4,
  },
  featureDescription: {
    fontSize: 14,
    color: OB_COLORS.textMuted,
  },
  benefitsContainer: {
    width: '100%',
    gap: 16,
  },
  benefitItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
    padding: 16,
    backgroundColor: OB_COLORS.surfaceMin,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: OB_COLORS.borderFaint,
  },
  benefitIconContainer: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: OB_COLORS.surfaceMedium,
    alignItems: 'center',
    justifyContent: 'center',
  },
  benefitContent: {
    flex: 1,
  },
  benefitTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: OB_COLORS.textPrimary,
    marginBottom: 4,
  },
  benefitDescription: {
    fontSize: 14,
    color: OB_COLORS.textMuted,
    lineHeight: 20,
  },
  taskSelectionContainer: {
    flex: 1,
    width: '100%',
  },
  profileSetup: {
    width: '100%',
    gap: 24,
  },
  inputWrapper: {
    gap: 12,
  },
  inputLabel: {
    fontSize: 16,
    fontWeight: '600',
    color: OB_COLORS.textSecondary,
    textAlign: 'center',
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: OB_COLORS.surfaceMedium,
    borderWidth: 2,
    borderColor: OB_COLORS.borderLight,
    borderRadius: 16,
    paddingHorizontal: 16,
    paddingVertical: 14,
    gap: 12,
    overflow: 'hidden',
  },
  inputGradient: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
  },
  textInput: {
    flex: 1,
    fontSize: 16,
    color: OB_COLORS.textPrimary,
    textAlign: 'center',
  },
  buttonContainer: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    paddingHorizontal: 24,
    paddingTop: 16,
    flexDirection: 'row',
    gap: 12,
    backgroundColor: OB_COLORS.footerBg,
    borderTopWidth: 1,
    borderTopColor: OB_COLORS.borderFaint,
  },
  skipButton: {
    flex: 1,
    paddingVertical: 16,
    borderRadius: 16,
    borderWidth: 2,
    borderColor: OB_COLORS.borderLight,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: OB_COLORS.surfaceMin,
  },
  skipButtonSmall: {
    flex: 1,
    paddingVertical: 16,
    borderRadius: 16,
    borderWidth: 2,
    borderColor: OB_COLORS.borderLight,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: OB_COLORS.surfaceMin,
  },
  skipButtonText: {
    fontSize: 16,
    color: OB_COLORS.textMuted,
    fontWeight: '600',
  },
  notificationSetup: {
    width: '100%',
    alignItems: 'center',
    gap: 32,
  },
  timePickerContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 150,
  },
  timeButton: {
    borderRadius: 20,
    overflow: 'hidden',
    borderWidth: 2,
    borderColor: OB_COLORS.borderLight,
  },
  timeButtonGradient: {
    paddingHorizontal: 48,
    paddingVertical: 24,
    alignItems: 'center',
  },
  timeButtonText: {
    fontSize: 56,
    fontWeight: '800',
    color: designSystem.colors.primaryLight,
    textShadowColor: OB_COLORS.shadow,
    textShadowOffset: { width: 0, height: 2 },
    textShadowRadius: 4,
  },
  timeButtonSubtext: {
    fontSize: 14,
    color: OB_COLORS.textSubtle,
    marginTop: 8,
    fontWeight: '500',
  },
  timePicker: {
    width: 200,
    height: 150,
  },
  notificationButtons: {
    flexDirection: 'row',
    gap: 12,
    width: '100%',
  },

  // Completion Step Styles
  completionContainer: {
    flex: 1,
    width: '100%',
    alignItems: 'center',
    gap: 24,
  },
  celebrationMascot: {
    width: 160,
    height: 160,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 8,
    overflow: 'hidden',
    borderRadius: 80,
  },
  mascotGlow: {
    position: 'absolute',
    width: 200,
    height: 200,
    borderRadius: 100,
  },
  celebrationImage: {
    width: 140,
    height: 140,
    borderRadius: 70,
  },
  rewardCard: {
    width: '100%',
    backgroundColor: OB_COLORS.surfaceMedium,
    borderRadius: 20,
    padding: 20,
    borderWidth: 1,
    borderColor: OB_COLORS.goldGlowMedium,
    overflow: 'hidden',
  },
  rewardCardGradient: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
  },
  rewardRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'center',
  },
  rewardItem: {
    alignItems: 'center',
    gap: 8,
  },
  rewardIconCircle: {
    width: 56,
    height: 56,
    borderRadius: 28,
    justifyContent: 'center',
    alignItems: 'center',
  },
  rewardValue: {
    fontSize: 22,
    fontWeight: '800',
    color: OB_COLORS.textPrimary,
    textShadowColor: OB_COLORS.shadow,
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 2,
  },
  rewardLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: OB_COLORS.textMuted,
  },
  rewardDivider: {
    width: 1,
    height: 60,
    backgroundColor: OB_COLORS.borderLight,
  },
  featuresUnlocked: {
    width: '100%',
    backgroundColor: OB_COLORS.surfaceSubtle,
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: OB_COLORS.borderFaint,
  },
  featuresTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: OB_COLORS.textPrimary,
    textAlign: 'center',
    marginBottom: 16,
  },
  featuresList: {
    gap: 12,
  },
  featureUnlocked: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  featureText: {
    fontSize: 14,
    color: OB_COLORS.textSecondary,
    fontWeight: '500',
  },

  // Gamification intro
  gamificationContainer: {
    width: '100%',
    gap: 14,
  },
  gamificationItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    padding: 16,
    backgroundColor: OB_COLORS.surfaceFaint,
    borderRadius: 16,
    borderWidth: 1,
  },
  gamificationIconCircle: {
    width: 52,
    height: 52,
    borderRadius: 26,
    justifyContent: 'center',
    alignItems: 'center',
  },
  gamificationContent: {
    flex: 1,
  },
  gamificationTitle: {
    fontSize: 17,
    fontWeight: '800',
    marginBottom: 3,
  },
  gamificationDesc: {
    fontSize: 13,
    color: OB_COLORS.textMuted,
    lineHeight: 19,
  },

  // Start Journey Button
  startJourneyButton: {
    width: '100%',
    borderRadius: 16,
    overflow: 'hidden',
    shadowColor: designSystem.colors.secondary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.4,
    shadowRadius: 12,
    elevation: 8,
  },
  startJourneyGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 18,
    gap: 12,
  },
  startJourneyText: {
    fontSize: 18,
    fontWeight: '800',
    color: OB_COLORS.textPrimary,
    letterSpacing: 0.5,
  },

  // Continue button (gradient + icon)
  continueButtonGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 18,
    borderRadius: 16,
    gap: 10,
    shadowColor: designSystem.colors.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.4,
    shadowRadius: 12,
    elevation: 6,
  },
  continueButtonText: {
    fontSize: 18,
    fontWeight: '800',
    color: OB_COLORS.textPrimary,
    letterSpacing: 0.3,
  },

  // Welcome mascot
  welcomeMascotContainer: {
    width: 180,
    height: 180,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 16,
  },
  mascotGlowLarge: {
    position: 'absolute',
    width: 220,
    height: 220,
    borderRadius: 110,
  },
  welcomeMascot: {
    width: 160,
    height: 160,
  },
});
