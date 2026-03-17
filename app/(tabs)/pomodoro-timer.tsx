import firestore from '@react-native-firebase/firestore';
import { Image as ExpoImage } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { useLocalSearchParams, useRouter } from 'expo-router';
import React, { useEffect, useState } from 'react';
import { Alert, Dimensions, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { CheckIcon, TimerIcon, CloseIcon } from '../components/icons';
import { ThemeToggleIcon } from '../components/ui/ThemeToggle';
import { auth } from '../firebaseConfig';
import { useCoachSkins } from '../hooks/useCoachSkins';
import { useTheme } from '../hooks/useTheme';
import logger from '../utils/logger';
import { safeGoBack } from '../utils/navigation';
import { getTaskIconSource } from '../utils/taskIconMap';

const { width } = Dimensions.get('window');

/**
 * TIMER POMODORO
 *
 * Timer de 25 minutos para foco em uma tarefa específica
 * Ao final, pergunta se o usuário completou a tarefa
 */
export default function PomodoroTimer() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { currentSkin } = useCoachSkins();
  const { colors, gradients } = useTheme();
  const params = useLocalSearchParams();

  const taskId = params.taskId as string;
  const taskTitle = params.taskTitle as string;
  const taskIcon = params.taskIcon as string;

  const WORK_TIME = 25 * 60; // 25 minutos em segundos
  const BREAK_TIME = 5 * 60; // 5 minutos em segundos

  const [timeLeft, setTimeLeft] = useState(WORK_TIME);
  const [isRunning, setIsRunning] = useState(false);
  const [isBreak, setIsBreak] = useState(false);
  const [showCompletion, setShowCompletion] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    let interval: ReturnType<typeof setInterval>;

    if (isRunning && timeLeft > 0) {
      interval = setInterval(() => {
        setTimeLeft((prev) => {
          if (prev <= 1) {
            setIsRunning(false);
            if (!isBreak) {
              // Trabalho terminou
              setShowCompletion(true);
            } else {
              // Pausa terminou - ir para home
              Alert.alert('Pausa finalizada!', 'Ótimo descanso! Voltando para o início.', [
                { text: 'OK', onPress: () => router.replace('/(tabs)/daily-checkin') },
              ]);
            }
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    }

    return () => {
      if (interval) clearInterval(interval);
    };
  }, [isRunning, timeLeft, isBreak]);

  const formatTime = (seconds: number): string => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  const handleStart = () => {
    setIsRunning(true);
  };

  const handlePause = () => {
    setIsRunning(false);
  };

  const handleReset = () => {
    setIsRunning(false);
    setTimeLeft(isBreak ? BREAK_TIME : WORK_TIME);
  };

  const handleSkip = () => {
    // Se está em break, pular vai direto para home
    if (isBreak) {
      Alert.alert('Pular pausa?', 'Tem certeza que quer pular a pausa?', [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Sim, pular',
          style: 'destructive',
          onPress: () => router.replace('/(tabs)/daily-checkin'),
        },
      ]);
      return;
    }

    // Se está no trabalho, mostrar tela de completion
    Alert.alert('Pular Pomodoro?', 'Tem certeza que quer pular este Pomodoro?', [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Sim, pular',
        style: 'destructive',
        onPress: () => {
          setIsRunning(false);
          setTimeLeft(0);
          setShowCompletion(true);
        },
      },
    ]);
  };

  const handleComplete = async (completed: boolean) => {
    if (isSaving) return;

    try {
      setIsSaving(true);
      logger.log(`Pomodoro finalizado: ${completed ? 'Completado' : 'Não completado'}`);

      const user = auth().currentUser;
      if (!user) {
        Alert.alert('Erro', 'Usuário não autenticado');
        return;
      }

      // Salvar no check-in do dia
      const today = new Date().toISOString().split('T')[0];
      const checkInRef = firestore()
        .collection('users')
        .doc(user.uid)
        .collection('checkIns')
        .doc(today);

      const checkInDoc = await checkInRef.get();
      const existingData = checkInDoc.data() || {};
      const existingTasks = existingData.tasks || {};

      // Atualizar tarefa
      await checkInRef.set(
        {
          date: today,
          tasks: {
            ...existingTasks,
            [taskId]: completed,
          },
          responses: [
            ...(existingData.responses || []),
            {
              taskId,
              completed,
              timestamp: new Date(),
              method: 'pomodoro', // Identificar que foi via Pomodoro
            },
          ],
          isPartial: true, // Ainda é parcial até fazer check-in completo
          lastUpdated: new Date(),
        },
        { merge: true }
      );

      logger.log('Pomodoro salvo no check-in');

      // Mostrar mensagem de sucesso
      Alert.alert(
        completed ? 'Parabéns!' : 'Que pena!',
        completed
          ? 'Você completou a tarefa! Quer fazer uma pausa de 5 minutos?'
          : 'Não conseguiu desta vez? Sem problemas, você pode tentar novamente!',
        [
          {
            text: completed ? 'Sim, pausar' : 'Voltar',
            onPress: () => {
              if (completed) {
                // Iniciar pausa
                setShowCompletion(false);
                setIsBreak(true);
                setIsRunning(false);
                setTimeout(() => {
                  setTimeLeft(BREAK_TIME);
                  setIsRunning(true);
                }, 100);
              } else {
                router.replace('/(tabs)/daily-checkin');
              }
            },
          },
          {
            text: 'Finalizar',
            onPress: () => router.replace('/(tabs)/daily-checkin'),
          },
        ]
      );
    } catch (error) {
      logger.error('Erro ao salvar Pomodoro:', error);
      Alert.alert('Erro', 'Não foi possível salvar o Pomodoro');
    } finally {
      setIsSaving(false);
    }
  };

  const getTaskIcon = (iconName: string) => {
    return getTaskIconSource(iconName, require('@/assets/images/brain.png'));
  };

  if (showCompletion && !isBreak) {
    return (
      <View style={styles.container}>
        <LinearGradient
          colors={[colors.backgroundGradientStart, colors.backgroundGradientEnd]}
          style={StyleSheet.absoluteFill}
        />
        <View style={[styles.decoCircle1, { backgroundColor: colors.streak + '15' }]} />
        <View style={[styles.decoCircle2, { backgroundColor: colors.primary + '10' }]} />

        <View style={[styles.header, { paddingTop: insets.top + 10 }]}>
          <TouchableOpacity onPress={() => safeGoBack(router)} style={[styles.backButton, { backgroundColor: colors.glass.background, borderColor: colors.glass.border }]}>
            <Text style={[styles.backButtonText, { color: colors.text }]}>←</Text>
          </TouchableOpacity>
          <ThemeToggleIcon />
        </View>

        <View style={styles.completionContent}>
          {/* Foca */}
          <Animated.View entering={FadeInDown.delay(100).springify()}>
            <ExpoImage source={currentSkin.source} style={styles.coachImage} contentFit="contain" />
          </Animated.View>

          {/* Mensagem */}
          <Animated.View entering={FadeInDown.delay(200).springify()}>
            <View style={styles.completionTitleRow}>
              <Text style={[styles.completionTitle, { color: colors.text }]}>Pomodoro finalizado!</Text>
              <TimerIcon size={28} color={colors.streak} />
            </View>
            <Text style={[styles.completionSubtitle, { color: colors.textSecondary }]}>
              Você conseguiu completar:
            </Text>
            <Text style={[styles.taskTitleLarge, { color: colors.primary }]}>{taskTitle}?</Text>
          </Animated.View>

          {/* Botões */}
          <Animated.View entering={FadeInDown.delay(400).springify()} style={styles.completionButtons}>
            <TouchableOpacity
              onPress={() => handleComplete(false)}
              disabled={isSaving}
              activeOpacity={0.9}
              style={{ flex: 1 }}
            >
              <LinearGradient
                colors={gradients.error.colors as [string, string]}
                start={gradients.error.start}
                end={gradients.error.end}
                style={[styles.completionButton, { shadowColor: colors.error, borderColor: colors.error + '40' }]}
              >
                <View style={styles.buttonContent}>
                  {!isSaving && <CloseIcon size={22} color="#fff" />}
                  <Text style={styles.completionButtonText}>{isSaving ? 'Salvando...' : 'Nao'}</Text>
                </View>
              </LinearGradient>
            </TouchableOpacity>

            <TouchableOpacity
              onPress={() => handleComplete(true)}
              disabled={isSaving}
              activeOpacity={0.9}
              style={{ flex: 1 }}
            >
              <LinearGradient
                colors={gradients.success.colors as [string, string]}
                start={gradients.success.start}
                end={gradients.success.end}
                style={[styles.completionButton, { shadowColor: colors.success, borderColor: colors.success + '40' }]}
              >
                <View style={styles.buttonContent}>
                  {!isSaving && <CheckIcon size={22} color="#fff" />}
                  <Text style={styles.completionButtonText}>{isSaving ? 'Salvando...' : 'Sim'}</Text>
                </View>
              </LinearGradient>
            </TouchableOpacity>
          </Animated.View>
        </View>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <LinearGradient
        colors={[colors.backgroundGradientStart, colors.backgroundGradientEnd]}
        style={StyleSheet.absoluteFill}
      />
      <View style={[styles.decoCircle1, { backgroundColor: colors.streak + '15' }]} />
      <View style={[styles.decoCircle2, { backgroundColor: colors.primary + '10' }]} />

      {/* Header */}
      <View style={[styles.header, { paddingTop: insets.top + 10 }]}>
        <TouchableOpacity onPress={() => safeGoBack(router)} style={[styles.backButton, { backgroundColor: colors.glass.background, borderColor: colors.glass.border }]}>
          <Text style={[styles.backButtonText, { color: colors.text }]}>←</Text>
        </TouchableOpacity>
        <ThemeToggleIcon />
      </View>

      <View style={styles.content}>
        {/* Ícone da tarefa */}
        <Animated.View entering={FadeInDown.delay(100).springify()} style={styles.taskIconContainer}>
          <ExpoImage
            source={getTaskIcon(taskIcon)}
            style={styles.taskIconLarge}
            contentFit="contain"
          />
        </Animated.View>

        {/* Título da tarefa */}
        <Animated.View entering={FadeInDown.delay(200).springify()}>
          <Text style={[styles.taskTitle, { color: colors.text }]}>{taskTitle}</Text>
          <View style={styles.phaseLabelContainer}>
            <TimerIcon size={20} color={isBreak ? colors.warning : colors.streak} />
            <Text style={[styles.phaseLabel, { color: colors.textSecondary }]}>
              {isBreak ? ' Pausa' : ' Foco'}
            </Text>
          </View>
        </Animated.View>

        {/* Timer */}
        <Animated.View entering={FadeInDown.delay(300).springify()} style={[styles.timerContainer, { backgroundColor: colors.glass.backgroundStrong, borderColor: colors.glass.border }]}>
          <Text style={[styles.timerText, { color: colors.primary }]}>{formatTime(timeLeft)}</Text>
        </Animated.View>

        {/* Barra de progresso */}
        <Animated.View entering={FadeInDown.delay(400).springify()} style={[styles.progressBarContainer, { backgroundColor: colors.glass.background, borderColor: colors.glass.border }]}>
          <LinearGradient
            colors={gradients.primary.colors as [string, string]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
            style={[
              styles.progressBar,
              {
                width: `${(((isBreak ? BREAK_TIME : WORK_TIME) - timeLeft) / (isBreak ? BREAK_TIME : WORK_TIME)) * 100}%`,
              },
            ]}
          />
        </Animated.View>

        {/* Botões de controle */}
        <Animated.View entering={FadeInDown.delay(500).springify()} style={styles.controls}>
          {!isRunning ? (
            <TouchableOpacity onPress={handleStart} activeOpacity={0.9} style={{ flex: 1 }}>
              <LinearGradient
                colors={gradients.success.colors as [string, string]}
                start={gradients.success.start}
                end={gradients.success.end}
                style={[styles.controlButton, { shadowColor: colors.success, borderColor: colors.success + '40' }]}
              >
                <Text style={styles.controlButtonText}>Iniciar</Text>
              </LinearGradient>
            </TouchableOpacity>
          ) : (
            <TouchableOpacity onPress={handlePause} activeOpacity={0.9} style={{ flex: 1 }}>
              <LinearGradient
                colors={gradients.streak.colors as [string, string]}
                start={gradients.streak.start}
                end={gradients.streak.end}
                style={[styles.controlButton, { shadowColor: colors.streak, borderColor: colors.streak + '40' }]}
              >
                <Text style={styles.controlButtonText}>Pausar</Text>
              </LinearGradient>
            </TouchableOpacity>
          )}

          <TouchableOpacity onPress={handleReset} activeOpacity={0.9} style={{ flex: 1 }}>
            <View style={[styles.controlButton, { backgroundColor: colors.glass.backgroundStrong, borderColor: colors.glass.border }]}>
              <Text style={[styles.controlButtonText, { color: colors.textSecondary }]}>Reiniciar</Text>
            </View>
          </TouchableOpacity>
        </Animated.View>

        {/* Botão para pular */}
        <Animated.View entering={FadeInDown.delay(600).springify()}>
          <TouchableOpacity style={styles.skipButton} onPress={handleSkip}>
            <Text style={[styles.skipButtonText, { color: colors.textSecondary }]}>
              Pular e finalizar
            </Text>
          </TouchableOpacity>
        </Animated.View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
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
    paddingHorizontal: 20,
  },
  taskIconContainer: {
    width: 120,
    height: 120,
    marginTop: 20,
    marginBottom: 20,
  },
  taskIconLarge: {
    width: '100%',
    height: '100%',
  },
  taskTitle: {
    fontSize: 22,
    fontWeight: '700',
    textAlign: 'center',
    marginBottom: 10,
  },
  phaseLabelContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 30,
  },
  phaseLabel: {
    fontSize: 18,
  },
  timerContainer: {
    borderRadius: 30,
    paddingHorizontal: 50,
    paddingVertical: 30,
    marginBottom: 20,
    borderWidth: 1,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 12,
    elevation: 6,
  },
  timerText: {
    fontSize: 64,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
  },
  progressBarContainer: {
    width: '100%',
    height: 12,
    borderRadius: 6,
    overflow: 'hidden',
    marginBottom: 40,
    borderWidth: 1,
  },
  progressBar: {
    height: '100%',
  },
  controls: {
    flexDirection: 'row',
    gap: 15,
    marginBottom: 20,
  },
  controlButton: {
    paddingVertical: 18,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 12,
    elevation: 6,
  },
  controlButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '800',
    textAlign: 'center',
  },
  skipButton: {
    marginTop: 20,
    padding: 15,
  },
  skipButtonText: {
    fontSize: 14,
    textDecorationLine: 'underline',
  },
  coachImage: {
    width: 150,
    height: 150,
    marginTop: 40,
    marginBottom: 30,
  },
  completionContent: {
    flex: 1,
    alignItems: 'center',
    paddingHorizontal: 20,
  },
  completionTitle: {
    fontSize: 24,
    fontWeight: '700',
    textAlign: 'center',
  },
  completionSubtitle: {
    fontSize: 16,
    textAlign: 'center',
    marginBottom: 15,
  },
  taskTitleLarge: {
    fontSize: 20,
    fontWeight: '700',
    textAlign: 'center',
    marginBottom: 40,
  },
  completionButtons: {
    flexDirection: 'row',
    gap: 15,
  },
  completionButton: {
    paddingVertical: 20,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.4,
    shadowRadius: 16,
    elevation: 6,
  },
  completionButtonText: {
    color: '#FFFFFF',
    fontSize: 20,
    fontWeight: '800',
    textAlign: 'center',
  },
  buttonContent: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  completionTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    marginBottom: 10,
  },
});
