import firestore from '@react-native-firebase/firestore';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import React, { useEffect, useState } from 'react';
import { Alert, StyleSheet, View } from 'react-native';
import CoachConversation from '../components/CoachConversation';
import { availableTasks } from '../data/onboardingSystem';
import { getData } from '../dataManager';
import { auth } from '../firebaseConfig';
import { useTheme } from '../hooks/useTheme';
import { DailyTask } from '../types/checkin';
import logger from '../utils/logger';
import { safeGoBack } from '../utils/navigation';

/**
 * TELA DE CHECK-IN CONVERSACIONAL
 * 
 * Tela dedicada apenas para a conversa com a foca durante o check-in
 */
export default function CheckInScreen() {
  const router = useRouter();
  const { colors } = useTheme();
  const [userTasks, setUserTasks] = useState<DailyTask[]>([]);
  const [userName, setUserName] = useState('');
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    loadUserData();
  }, []);

  const loadUserData = async () => {
    try {
      setIsLoading(true);
      
      // Buscar nome do usuário
      const userData = await getData('user');
      setUserName(userData?.displayName || 'amigo');
      
      // Buscar tarefas selecionadas
      const user = auth().currentUser;
      if (!user) {
        router.replace('/login');
        return;
      }

      const userDoc = await firestore()
        .collection('users')
        .doc(user.uid)
        .get();
      
      const data = userDoc.data();
      const selectedTaskIds = data?.selectedTasks || [];
      
      // Converter IDs em tarefas completas
      const allTasks = await loadTasksFromIds(selectedTaskIds);
      
      // Buscar check-in parcial de hoje
      const today = new Date().toISOString().split('T')[0];
      const todayCheckIn = await firestore()
        .collection('users')
        .doc(user.uid)
        .collection('checkIns')
        .doc(today)
        .get();
      
      const checkInData = todayCheckIn.data();
      
      // Filtrar tarefas completadas (SIM) para não perguntar novamente
      const completedTaskIds = checkInData?.tasks 
        ? Object.keys(checkInData.tasks).filter(id => checkInData.tasks[id] === true)
        : [];
      
      // Filtrar apenas tarefas ainda não completadas
      const pendingTasks = allTasks.filter((task: any) => {
        const isCompleted = completedTaskIds.includes(task.id);
        return !isCompleted;
      });
      
      logger.log('📋 Tarefas pendentes para check-in:', pendingTasks.length);
      
      if (pendingTasks.length === 0) {
        Alert.alert(
          'Tudo completo!',
          'Você já completou todas as tarefas de hoje!',
          [{ text: 'OK', onPress: () => safeGoBack(router) }]
        );
        return;
      }
      
      setUserTasks(pendingTasks);
    } catch (error) {
      logger.error('❌ Erro ao carregar dados:', error);
      Alert.alert('Erro', 'Não foi possível carregar suas tarefas');
    } finally {
      setIsLoading(false);
    }
  };

  const loadTasksFromIds = async (taskIds: string[]): Promise<DailyTask[]> => {
    const selectedTasks: DailyTask[] = taskIds
      .map((id: string) => availableTasks.find(task => task.id === id))
      .filter(task => task != null) as DailyTask[];
    
    let customTasks: DailyTask[] = [];
    
    const user = auth().currentUser;
    if (user) {
      const userDoc = await firestore()
        .collection('users')
        .doc(user.uid)
        .get();
      
      const data = userDoc.data();
      const firestoreCustomTasks = data?.customTasks || [];
      
      customTasks = firestoreCustomTasks
        .filter((task: any) => taskIds.includes(task.id))
        .map((task: any) => ({
          id: task.id,
          title: task.title,
          category: task.category as any,
          icon: task.icon,
          isCustom: true,
        }));
    }
    
    return [...selectedTasks, ...customTasks];
  };

  const handleCheckInComplete = async () => {
    logger.log('✅ Check-in completo!');
    
    // Atualizar data do último check-in
    const user = auth().currentUser;
    if (user) {
      await firestore()
        .collection('users')
        .doc(user.uid)
        .update({
          lastCheckIn: new Date().toISOString()
        });
    }
    
    // Voltar para a home
    router.replace('/(tabs)/daily-checkin');
  };

  if (isLoading) {
    return (
      <View style={styles.container}>
        <LinearGradient
          colors={[colors.backgroundGradientStart, colors.backgroundGradientEnd]}
          style={StyleSheet.absoluteFill}
        />
      </View>
    );
  }

  return (
    <CoachConversation
      tasks={userTasks}
      userName={userName}
      onComplete={handleCheckInComplete}
    />
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
});
