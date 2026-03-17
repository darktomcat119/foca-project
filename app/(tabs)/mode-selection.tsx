import { useCoachSkins } from '@/app/hooks/useCoachSkins';
import { useTheme } from '@/app/hooks/useTheme';
import { CheckIcon, TimerIcon, FlameIcon, SparkleIcon } from '@/app/components/icons';
import { GlassCard } from '@/app/components/ui/GlassCard';
import { ThemeToggleIcon } from '@/app/components/ui/ThemeToggle';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { Dimensions, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import Animated, { FadeInDown, useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { safeGoBack } from '../utils/navigation';

const { width } = Dimensions.get('window');

/**
 * TELA DE SELEÇÃO DE MODO
 *
 * Permite o usuário escolher entre:
 * - Check-in Manual: Responde sim/não para cada tarefa
 * - Método Pomodoro: Seleciona uma tarefa e inicia timer
 * - Modo Rápido: Marque tudo de uma vez
 */
export default function ModeSelection() {
  const { currentSkin } = useCoachSkins();
  const { colors, gradients } = useTheme();
  const insets = useSafeAreaInsets();

  // Press animations (must be at top level for Hermes)
  const card1Scale = useSharedValue(1);
  const card2Scale = useSharedValue(1);
  const card3Scale = useSharedValue(1);

  const card1AnimStyle = useAnimatedStyle(() => ({
    transform: [{ scale: card1Scale.value }],
  }));
  const card2AnimStyle = useAnimatedStyle(() => ({
    transform: [{ scale: card2Scale.value }],
  }));
  const card3AnimStyle = useAnimatedStyle(() => ({
    transform: [{ scale: card3Scale.value }],
  }));

  const handleManualCheckIn = () => {
    router.push('/(tabs)/check-in');
  };

  const handlePomodoro = () => {
    router.push('/(tabs)/pomodoro-task-selection');
  };

  const handleQuickMode = () => {
    router.push('/(tabs)/quick-checkin' as any);
  };

  return (
    <View style={styles.container}>
      {/* Gradient Background */}
      <LinearGradient
        colors={[colors.backgroundGradientStart, colors.backgroundGradientEnd]}
        style={StyleSheet.absoluteFill}
      />

      {/* Decorative background circles */}
      <View style={[styles.decoCircle1, { backgroundColor: colors.primary + '15' }]} />
      <View style={[styles.decoCircle2, { backgroundColor: colors.achievement + '10' }]} />

      {/* Header with navigation */}
      <View style={[styles.header, { paddingTop: insets.top + 10 }]}>
        <TouchableOpacity
          onPress={() => safeGoBack(router)}
          style={[styles.backButton, { backgroundColor: colors.glass.background, borderColor: colors.glass.border }]}
        >
          <Text style={[styles.backButtonText, { color: colors.text }]}>←</Text>
        </TouchableOpacity>
        <ThemeToggleIcon />
      </View>

      {/* Content */}
      <View style={styles.content}>
        {/* Foca */}
        <Animated.View entering={FadeInDown.delay(100).springify()} style={styles.coachContainer}>
          <Image
            source={currentSkin.source}
            style={styles.coachImage}
            contentFit="contain"
          />
        </Animated.View>

        {/* Título */}
        <Animated.View entering={FadeInDown.delay(200).springify()} style={styles.titleRow}>
          <SparkleIcon size={20} />
          <Text style={[styles.title, { color: colors.text }]}>
            Escolha seu modo
          </Text>
          <SparkleIcon size={20} />
        </Animated.View>

        {/* Opções */}
        <View style={styles.optionsContainer}>
          {/* Check-in Manual */}
          <Animated.View entering={FadeInDown.delay(300).springify()} style={card1AnimStyle}>
            <TouchableOpacity
              onPress={handleManualCheckIn}
              onPressIn={() => { card1Scale.value = withSpring(0.96, { damping: 15 }); }}
              onPressOut={() => { card1Scale.value = withSpring(1, { damping: 15 }); }}
              activeOpacity={0.9}
            >
              <GlassCard intensity="medium" style={styles.optionCardGlass} noPadding>
                <View style={styles.optionContent}>
                  <LinearGradient
                    colors={gradients.success.colors as [string, string]}
                    start={gradients.success.start}
                    end={gradients.success.end}
                    style={styles.iconCircle}
                  >
                    <CheckIcon size={28} color="#fff" />
                  </LinearGradient>
                  <View style={styles.optionTextContainer}>
                    <Text style={[styles.optionTitle, { color: colors.text }]}>Check-in Manual</Text>
                    <Text style={[styles.optionDescription, { color: colors.textSecondary }]}>
                      Responda sim ou não para cada tarefa
                    </Text>
                  </View>
                </View>
              </GlassCard>
            </TouchableOpacity>
          </Animated.View>

          {/* Método Pomodoro */}
          <Animated.View entering={FadeInDown.delay(400).springify()} style={card2AnimStyle}>
            <TouchableOpacity
              onPress={handlePomodoro}
              onPressIn={() => { card2Scale.value = withSpring(0.96, { damping: 15 }); }}
              onPressOut={() => { card2Scale.value = withSpring(1, { damping: 15 }); }}
              activeOpacity={0.9}
            >
              <GlassCard intensity="medium" style={styles.optionCardGlass} noPadding>
                <View style={styles.optionContent}>
                  <LinearGradient
                    colors={gradients.streak.colors as [string, string]}
                    start={gradients.streak.start}
                    end={gradients.streak.end}
                    style={styles.iconCircle}
                  >
                    <TimerIcon size={28} color="#fff" />
                  </LinearGradient>
                  <View style={styles.optionTextContainer}>
                    <Text style={[styles.optionTitle, { color: colors.text }]}>Método Pomodoro</Text>
                    <Text style={[styles.optionDescription, { color: colors.textSecondary }]}>
                      Escolha uma tarefa e trabalhe com timer
                    </Text>
                  </View>
                </View>
              </GlassCard>
            </TouchableOpacity>
          </Animated.View>

          {/* Modo Rápido / Hyperfocus */}
          <Animated.View entering={FadeInDown.delay(500).springify()} style={card3AnimStyle}>
            <TouchableOpacity
              onPress={handleQuickMode}
              onPressIn={() => { card3Scale.value = withSpring(0.96, { damping: 15 }); }}
              onPressOut={() => { card3Scale.value = withSpring(1, { damping: 15 }); }}
              activeOpacity={0.9}
            >
              <GlassCard intensity="medium" style={styles.optionCardGlass} noPadding>
                <View style={styles.optionContent}>
                  <LinearGradient
                    colors={gradients.premium.colors as [string, string]}
                    start={gradients.premium.start}
                    end={gradients.premium.end}
                    style={styles.iconCircle}
                  >
                    <FlameIcon size={28} />
                  </LinearGradient>
                  <View style={styles.optionTextContainer}>
                    <Text style={[styles.optionTitle, { color: colors.text }]}>Modo Rapido</Text>
                    <Text style={[styles.optionDescription, { color: colors.textSecondary }]}>
                      Marque todas as tarefas de uma vez
                    </Text>
                  </View>
                </View>
              </GlassCard>
            </TouchableOpacity>
          </Animated.View>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },

  // Decorative circles
  decoCircle1: {
    position: 'absolute',
    width: 250,
    height: 250,
    borderRadius: 125,
    top: -80,
    right: -80,
  },
  decoCircle2: {
    position: 'absolute',
    width: 180,
    height: 180,
    borderRadius: 90,
    bottom: 100,
    left: -60,
  },

  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    marginBottom: 10,
  },
  backButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
  },
  backButtonText: {
    fontSize: 24,
    fontWeight: '600',
  },
  content: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20,
  },
  coachContainer: {
    width: 140,
    height: 140,
    marginBottom: 16,
  },
  coachImage: {
    width: '100%',
    height: '100%',
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 28,
  },
  title: {
    fontSize: 22,
    fontWeight: '800',
    textAlign: 'center',
  },
  optionsContainer: {
    width: '100%',
    gap: 12,
  },
  optionCardGlass: {
    padding: 0,
  },
  optionContent: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 18,
    gap: 16,
  },
  iconCircle: {
    width: 56,
    height: 56,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 6,
  },
  optionTextContainer: {
    flex: 1,
    gap: 4,
  },
  optionTitle: {
    fontSize: 18,
    fontWeight: '800',
  },
  optionDescription: {
    fontSize: 14,
    lineHeight: 20,
  },
});
