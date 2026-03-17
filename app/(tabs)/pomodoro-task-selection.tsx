import firestore from '@react-native-firebase/firestore';
import { Image as ExpoImage } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import React, { useCallback, useEffect, useState } from 'react';
import { Dimensions, RefreshControl, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { TimerIcon } from '../components/icons';
import { ThemeToggleIcon } from '../components/ui/ThemeToggle';
import { availableTasks } from '../data/onboardingSystem';
import { auth } from '../firebaseConfig';
import { useCoachSkins } from '../hooks/useCoachSkins';
import { useTheme } from '../hooks/useTheme';
import { DailyTask } from '../types/checkin';
import { getTaskIconSource } from '../utils/taskIconMap';
import logger from '../utils/logger';
import { safeGoBack } from '../utils/navigation';

const { width } = Dimensions.get('window');

/**
 * TELA DE SELEÇÃO DE TAREFA PARA POMODORO
 *
 * Lista todas as tarefas do usuário para escolher qual fazer com o método Pomodoro
 */
export default function PomodoroTaskSelection() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { currentSkin } = useCoachSkins();
  const { colors, gradients } = useTheme();
  const [userTasks, setUserTasks] = useState<DailyTask[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    loadUserTasks();
  }, []);

  const loadUserTasks = async () => {
    try {
      setIsLoading(true);

      const user = auth().currentUser;
      if (!user) {
        router.replace('/login');
        return;
      }

      const userDoc = await firestore().collection('users').doc(user.uid).get();

      const data = userDoc.data();
      const selectedTaskIds = data?.selectedTasks || [];

      // Converter IDs em tarefas completas
      const allTasks = selectedTaskIds
        .map((id: string) => availableTasks.find((task) => task.id === id))
        .filter((task: DailyTask | undefined): task is DailyTask => task !== undefined);

      // Buscar check-in de hoje para filtrar tarefas já completadas
      const today = new Date().toISOString().split('T')[0];
      const todayCheckIn = await firestore()
        .collection('users')
        .doc(user.uid)
        .collection('checkIns')
        .doc(today)
        .get();

      const checkInData = todayCheckIn.data();

      // Filtrar tarefas completadas (SIM) para não mostrar no Pomodoro
      const completedTaskIds = checkInData?.tasks
        ? Object.keys(checkInData.tasks).filter((id) => checkInData.tasks[id] === true)
        : [];

      // Filtrar apenas tarefas ainda não completadas
      const pendingTasks = allTasks.filter((task: DailyTask) => {
        return !completedTaskIds.includes(task.id);
      });

      setUserTasks(pendingTasks);
      logger.log('Tarefas pendentes para Pomodoro:', pendingTasks.length);
      logger.log('Tarefas já completadas hoje:', completedTaskIds.length);
    } catch (error) {
      logger.error('Erro ao carregar tarefas:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await loadUserTasks();
    setRefreshing(false);
  }, []);

  const handleSelectTask = (task: DailyTask) => {
    logger.log('Tarefa selecionada para Pomodoro:', task.title);
    // Navegar para o timer passando a tarefa
    router.push({
      pathname: '/(tabs)/pomodoro-timer',
      params: {
        taskId: task.id,
        taskTitle: task.title,
        taskIcon: task.icon,
      },
    } as any);
  };

  if (isLoading) {
    return (
      <View style={styles.container}>
        <LinearGradient
          colors={[colors.backgroundGradientStart, colors.backgroundGradientEnd]}
          style={StyleSheet.absoluteFill}
        />
        <Text style={[styles.loadingText, { color: colors.textSecondary }]}>
          Carregando tarefas...
        </Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {/* Gradient Background */}
      <LinearGradient
        colors={[colors.backgroundGradientStart, colors.backgroundGradientEnd]}
        style={StyleSheet.absoluteFill}
      />

      {/* Decorative background circles */}
      <View style={[styles.decoCircle1, { backgroundColor: colors.streak + '15' }]} />
      <View style={[styles.decoCircle2, { backgroundColor: colors.primary + '10' }]} />

      {/* Header */}
      <View style={[styles.header, { paddingTop: insets.top + 10 }]}>
        <TouchableOpacity onPress={() => safeGoBack(router)} style={[styles.backButton, { backgroundColor: colors.glass.background, borderColor: colors.glass.border }]}>
          <Text style={[styles.backButtonText, { color: colors.text }]}>←</Text>
        </TouchableOpacity>

        <ExpoImage source={currentSkin.source} style={styles.smallCoachImage} contentFit="contain" />

        <ThemeToggleIcon />
      </View>

      {/* Título */}
      <Animated.View entering={FadeInDown.delay(100).springify()}>
        <Text style={[styles.title, { color: colors.text }]}>Escolha uma tarefa para focar</Text>
        <View style={styles.subtitleRow}>
          <TimerIcon size={20} color={colors.streak} />
          <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
            Vamos usar o método Pomodoro!
          </Text>
        </View>
      </Animated.View>

      {/* Lista de tarefas */}
      <ScrollView
        style={styles.taskList}
        contentContainerStyle={[styles.taskListContent, { paddingBottom: insets.bottom + 20 }]}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.primary} />}
      >
        {userTasks.length === 0 ? (
          <View style={styles.emptyContainer}>
            <Text style={[styles.emptyText, { color: colors.textSecondary }]}>
              Você ainda não tem tarefas cadastradas
            </Text>
            <TouchableOpacity
              style={[styles.addTaskButton, { backgroundColor: colors.primary }]}
              onPress={() => router.push('/tarefas')}
            >
              <Text style={styles.addTaskButtonText}>+ Adicionar Tarefas</Text>
            </TouchableOpacity>
          </View>
        ) : (
          userTasks.map((task, index) => (
            <Animated.View key={task.id} entering={FadeInDown.delay(200 + index * 60).springify()}>
            <TouchableOpacity
              style={[styles.taskCard, { backgroundColor: colors.glass.backgroundStrong }]}
              onPress={() => handleSelectTask(task)}
            >
              {/* Ícone da tarefa */}
              {task.icon && (
                <View style={styles.taskIconContainer}>
                  <ExpoImage
                    source={getTaskIcon(task.icon)}
                    style={styles.taskIcon}
                    contentFit="contain"
                  />
                </View>
              )}

              {/* Info da tarefa */}
              <View style={styles.taskInfo}>
                <Text style={[styles.taskTitle, { color: colors.text }]}>{task.title}</Text>
                <View style={styles.taskTimeRow}>
                  <TimerIcon size={14} color={colors.textSecondary} />
                  <Text style={[styles.taskTime, { color: colors.textSecondary }]}>
                    {' '}25 minutos de foco
                  </Text>
                </View>
              </View>

              {/* Seta */}
              <Text style={[styles.arrow, { color: colors.primary }]}>→</Text>
            </TouchableOpacity>
            </Animated.View>
          ))
        )}
      </ScrollView>
    </View>
  );
}

// Função auxiliar para carregar ícones das tarefas
function getTaskIcon(iconName: string) {
  return getTaskIconSource(iconName, require('@/assets/images/brain.png'));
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
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 10,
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
  smallCoachImage: {
    width: 60,
    height: 60,
  },
  title: {
    fontSize: 24,
    fontWeight: '700',
    textAlign: 'center',
    paddingHorizontal: 20,
    marginTop: 10,
  },
  subtitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 8,
    marginBottom: 20,
    gap: 6,
  },
  subtitle: {
    fontSize: 16,
  },
  taskList: {
    flex: 1,
  },
  taskListContent: {
    padding: 20,
    gap: 15,
  },
  taskCard: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 20,
    padding: 15,
    marginBottom: 15,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 4,
  },
  taskIconContainer: {
    width: 50,
    height: 50,
    marginRight: 15,
  },
  taskIcon: {
    width: '100%',
    height: '100%',
  },
  taskInfo: {
    flex: 1,
  },
  taskTitle: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 4,
  },
  taskTimeRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  taskTime: {
    fontSize: 14,
  },
  arrow: {
    fontSize: 24,
    marginLeft: 10,
  },
  emptyContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 60,
  },
  emptyText: {
    fontSize: 16,
    textAlign: 'center',
    marginBottom: 20,
  },
  addTaskButton: {
    paddingHorizontal: 25,
    paddingVertical: 12,
    borderRadius: 25,
  },
  addTaskButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
  },
  loadingText: {
    fontSize: 16,
    textAlign: 'center',
    marginTop: 100,
  },
});
