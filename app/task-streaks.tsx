import firestore from '@react-native-firebase/firestore';
import { Image as ExpoImage } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import React, { useEffect, useState } from 'react';
import { ActivityIndicator, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { availableTasks } from './data/onboardingSystem';
import { auth } from './firebaseConfig';
import { DailyTask } from './types/checkin';
import { FlameIcon, TrophyIcon, CheckIcon } from './components/icons';
import { ThemeToggleIcon } from './components/ui/ThemeToggle';
import { useTheme } from './hooks/useTheme';
import logger from './utils/logger';
import { safeGoBack } from './utils/navigation';
import { getTaskIconSource } from './utils/taskIconMap';

interface TaskWithStreak extends DailyTask {
  currentStreak: number;
  longestStreak: number;
  lastCompletedDate?: string;
  totalCompletions: number;
}

export default function TaskStreaksScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { colors, gradients } = useTheme();
  const [tasks, setTasks] = useState<TaskWithStreak[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [totalStreak, setTotalStreak] = useState(0);

  useEffect(() => {
    loadTasksWithStreaks();
  }, []);

  const loadTasksWithStreaks = async () => {
    try {
      setIsLoading(true);
      const user = auth().currentUser;
      if (!user) return;

      // Buscar dados do usuário
      const userDoc = await firestore()
        .collection('users')
        .doc(user.uid)
        .get();

      const data = userDoc.data();
      const selectedTaskIds = data?.selectedTasks || [];
      const taskStreaks = data?.taskStreaks || {};
      const currentStreak = data?.currentStreak || 0;

      setTotalStreak(currentStreak);

      // Buscar tarefas selecionadas
      const selectedTasks = availableTasks.filter(task => selectedTaskIds.includes(task.id));

      // Buscar check-ins para calcular estatísticas
      const checkInsSnapshot = await firestore()
        .collection('users')
        .doc(user.uid)
        .collection('checkIns')
        .orderBy('date', 'desc')
        .limit(365) // Último ano
        .get();

      const checkIns = checkInsSnapshot.docs.map(doc => ({
        date: doc.data().date,
        tasks: doc.data().tasks || {},
      }));

      // Criar array com tarefas e suas estatísticas
      const tasksWithStreaks: TaskWithStreak[] = selectedTasks.map(task => {
        const currentStreak = taskStreaks[task.id] || 0;
        
        // Calcular longest streak e total completions
        let longestStreak = 0;
        let tempStreak = 0;
        let totalCompletions = 0;
        let lastCompletedDate: string | undefined;

        // Ordenar check-ins por data decrescente
        const sortedCheckIns = [...checkIns].sort((a, b) => b.date.localeCompare(a.date));

        // Encontrar última data de completude
        for (const checkIn of sortedCheckIns) {
          if (checkIn.tasks[task.id] === true) {
            lastCompletedDate = checkIn.date;
            break;
          }
        }

        // Calcular longest streak e total completions
        const allDates = checkIns.map(c => c.date).sort();
        for (let i = 0; i < allDates.length; i++) {
          const date = allDates[i];
          const checkIn = checkIns.find(c => c.date === date);
          
          if (checkIn?.tasks[task.id] === true) {
            totalCompletions++;
            tempStreak++;
            
            // Verificar se é consecutivo com o próximo
            if (i < allDates.length - 1) {
              const nextDate = new Date(allDates[i + 1]);
              const currentDate = new Date(date);
              const diffDays = Math.floor((nextDate.getTime() - currentDate.getTime()) / (1000 * 60 * 60 * 24));
              
              if (diffDays > 1) {
                // Streak quebrado
                longestStreak = Math.max(longestStreak, tempStreak);
                tempStreak = 0;
              }
            }
          } else {
            longestStreak = Math.max(longestStreak, tempStreak);
            tempStreak = 0;
          }
        }
        
        longestStreak = Math.max(longestStreak, tempStreak, currentStreak);

        return {
          ...task,
          currentStreak,
          longestStreak,
          lastCompletedDate,
          totalCompletions,
        };
      });

      // Ordenar por streak atual (maior primeiro)
      tasksWithStreaks.sort((a, b) => b.currentStreak - a.currentStreak);

      setTasks(tasksWithStreaks);
    } catch (error) {
      logger.error('❌ Erro ao carregar tarefas:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const getTaskIcon = (iconName?: string) => {
    if (!iconName) return require('@/assets/images/tasks/tarefas.png');
    return getTaskIconSource(iconName);
  };

  const formatDate = (dateStr?: string) => {
    if (!dateStr) return 'Nunca';
    
    const date = new Date(dateStr);
    const today = new Date();
    const yesterday = new Date(today);
    yesterday.setDate(yesterday.getDate() - 1);

    const dateOnly = dateStr.split('T')[0];
    const todayStr = today.toISOString().split('T')[0];
    const yesterdayStr = yesterday.toISOString().split('T')[0];

    if (dateOnly === todayStr) return 'Hoje';
    if (dateOnly === yesterdayStr) return 'Ontem';

    return date.toLocaleDateString('pt-BR', { day: '2-digit', month: 'short' });
  };

  if (isLoading) {
    return (
      <View style={styles.container}>
        <LinearGradient
          colors={[colors.backgroundGradientStart, colors.backgroundGradientEnd]}
          style={StyleSheet.absoluteFill}
        />
        <View style={[styles.header, { paddingTop: insets.top + 10 }]}>
          <TouchableOpacity onPress={() => safeGoBack(router)} style={styles.backButton}>
            <Text style={[styles.backButtonText, { color: colors.text }]}>←</Text>
          </TouchableOpacity>
          <Text style={[styles.headerTitle, { color: colors.text }]}>Streaks das Tarefas</Text>
          <ThemeToggleIcon />
        </View>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={colors.primary} />
          <Text style={[styles.loadingText, { color: colors.textSecondary }]}>Carregando estatísticas...</Text>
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
      {/* Header */}
      <View style={[styles.header, { paddingTop: insets.top + 10 }]}>
        <TouchableOpacity onPress={() => safeGoBack(router)} style={styles.backButton}>
          <Text style={[styles.backButtonText, { color: colors.text }]}>←</Text>
        </TouchableOpacity>
        <Text style={[styles.headerTitle, { color: colors.text }]}>Streaks das Tarefas</Text>
        <ThemeToggleIcon />
      </View>

      <ScrollView style={styles.scrollView} contentContainerStyle={[styles.scrollContent, { paddingBottom: insets.bottom + 20 }]}>
        {/* Card de Streak Total */}
        <LinearGradient
          colors={gradients.streak.colors as [string, string]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.totalStreakCard}
        >
          <Text style={styles.totalStreakLabel}>Streak Geral</Text>
          <View style={styles.totalStreakRow}>
            <Text style={styles.fireEmoji}>🔥</Text>
            <Text style={styles.totalStreakNumber}>{totalStreak}</Text>
            <Text style={styles.totalStreakDays}>{totalStreak === 1 ? 'dia' : 'dias'}</Text>
          </View>
          <Text style={styles.totalStreakSubtext}>Continue completando check-ins diários!</Text>
        </LinearGradient>

        {/* Lista de Tarefas */}
        <View style={styles.tasksSection}>
          <Text style={[styles.sectionTitle, { color: colors.text }]}>Suas Tarefas ({tasks.length})</Text>

          {tasks.length === 0 ? (
            <View style={styles.emptyState}>
              <Text style={[styles.emptyStateText, { color: colors.textSecondary }]}>Nenhuma tarefa selecionada</Text>
              <TouchableOpacity
                style={[styles.addTaskButton, { backgroundColor: colors.primary }]}
                onPress={() => router.push('/tarefas' as any)}
              >
                <Text style={styles.addTaskButtonText}>+ Adicionar Tarefas</Text>
              </TouchableOpacity>
            </View>
          ) : (
            tasks.map((task, index) => (
              <View key={task.id} style={[styles.taskCard, { backgroundColor: colors.glass.backgroundStrong }]}>
                {/* Ícone da tarefa */}
                <View style={styles.taskIconContainer}>
                  <ExpoImage 
                    source={getTaskIcon(task.icon)} 
                    style={styles.taskIcon}
                    contentFit="contain"
                  />
                </View>

                {/* Informações da tarefa */}
                <View style={styles.taskInfo}>
                  <Text style={[styles.taskTitle, { color: colors.text }]}>{task.title}</Text>

                  {/* Streak Atual */}
                  <View style={styles.streakRow}>
                    <View style={styles.streakIconWrapper}>
                      <FlameIcon size={22} />
                    </View>
                    <Text style={[styles.streakText, { color: colors.streak }]}>
                      {task.currentStreak} {task.currentStreak === 1 ? 'dia' : 'dias'} de streak
                    </Text>
                  </View>

                  {/* Estatísticas */}
                  <View style={styles.statsRow}>
                    <View style={styles.stat}>
                      <Text style={[styles.statLabel, { color: colors.textSecondary }]}>Recorde</Text>
                      <View style={styles.statValueRow}>
                        <TrophyIcon size={18} color={colors.coins} />
                        <Text style={[styles.statValue, { color: colors.text }]}> {task.longestStreak}</Text>
                      </View>
                    </View>
                    <View style={styles.stat}>
                      <Text style={[styles.statLabel, { color: colors.textSecondary }]}>Total</Text>
                      <View style={styles.statValueRow}>
                        <CheckIcon size={18} color={colors.success} />
                        <Text style={[styles.statValue, { color: colors.text }]}> {task.totalCompletions}</Text>
                      </View>
                    </View>
                    <View style={styles.stat}>
                      <Text style={[styles.statLabel, { color: colors.textSecondary }]}>Último</Text>
                      <Text style={[styles.statValue, { color: colors.text }]}>{formatDate(task.lastCompletedDate)}</Text>
                    </View>
                  </View>
                </View>

                {/* Badge de posição */}
                {index === 0 && task.currentStreak > 0 && (
                  <View style={styles.topBadge}>
                    <TrophyIcon size={24} color="#FFB100" />
                  </View>
                )}
              </View>
            ))
          )}
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  backButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    justifyContent: 'center',
    alignItems: 'center',
  },
  backButtonText: {
    fontSize: 28,
    fontWeight: '600',
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: '700',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    marginTop: 16,
    fontSize: 16,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    padding: 16,
  },
  totalStreakCard: {
    borderRadius: 20,
    padding: 24,
    alignItems: 'center',
    marginBottom: 24,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 6,
  },
  totalStreakLabel: {
    fontSize: 16,
    fontWeight: '600',
    color: '#fff',
    opacity: 0.9,
    marginBottom: 8,
  },
  totalStreakRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  fireEmoji: {
    fontSize: 40,
    marginRight: 12,
  },
  totalStreakNumber: {
    fontSize: 56,
    fontWeight: '800',
    color: '#fff',
    marginRight: 8,
  },
  totalStreakDays: {
    fontSize: 24,
    fontWeight: '600',
    color: '#fff',
    opacity: 0.9,
  },
  totalStreakSubtext: {
    fontSize: 14,
    color: '#fff',
    opacity: 0.8,
  },
  tasksSection: {
    flex: 1,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '700',
    marginBottom: 16,
  },
  emptyState: {
    alignItems: 'center',
    padding: 40,
  },
  emptyStateText: {
    fontSize: 16,
    marginBottom: 20,
  },
  addTaskButton: {
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 12,
  },
  addTaskButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  taskCard: {
    borderRadius: 16,
    padding: 16,
    marginBottom: 12,
    flexDirection: 'row',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  taskIconContainer: {
    width: 70,
    height: 70,
    borderRadius: 14,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 16,
  },
  taskIcon: {
    width: 70,
    height: 70,
  },
  taskInfo: {
    flex: 1,
  },
  taskTitle: {
    fontSize: 17,
    fontWeight: '800',
    marginBottom: 8,
  },
  streakRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  streakIconWrapper: {
    marginRight: 6,
  },
  streakText: {
    fontSize: 15,
    fontWeight: '700',
  },
  statsRow: {
    flexDirection: 'row',
    gap: 14,
  },
  stat: {
    flex: 1,
  },
  statLabel: {
    fontSize: 12,
    fontWeight: '500',
    marginBottom: 3,
  },
  statValue: {
    fontSize: 14,
    fontWeight: '700',
  },
  statValueRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  topBadge: {
    position: 'absolute',
    top: 8,
    right: 8,
  },
});
