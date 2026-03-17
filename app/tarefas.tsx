import firestore from '@react-native-firebase/firestore';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import React, { useEffect, useState } from 'react';
import { Alert, Dimensions, Modal, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, TouchableWithoutFeedback, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import TaskChecklistOnboarding from './components/TaskChecklistOnboarding';
import { HealthIcon, HomeIcon, StudyIcon, SocialIcon } from './components/icons';
import { ThemeToggleIcon } from './components/ui/ThemeToggle';
import { availableTasks } from './data/onboardingSystem';
import { getData, setData } from './dataManager';
import { auth } from './firebaseConfig';
import { useTheme } from './hooks/useTheme';
import { TaskChecklistItem } from './types/checkin';
import logger from './utils/logger';
import { safeGoBack } from './utils/navigation';

const { width } = Dimensions.get('window');

export default function ManageTasksScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { colors, gradients, isDark } = useTheme();
  const [tasks, setTasks] = useState<TaskChecklistItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [showCustomTaskModal, setShowCustomTaskModal] = useState(false);
  const [customTaskTitle, setCustomTaskTitle] = useState('');
  const [customTaskCategory, setCustomTaskCategory] = useState('health');

  useEffect(() => {
    loadSelectedTasks();
  }, []);

  const loadSelectedTasks = async () => {
    try {
      setIsLoading(true);
      
      const user = auth().currentUser;
      if (user) {
        const userDoc = await firestore()
          .collection('users')
          .doc(user.uid)
          .get();
        
        const data = userDoc.data();
        const selectedTaskIds = data?.selectedTasks || [];
        const customTasks = data?.customTasks || [];
        
        // Combinar tarefas padrão com tarefas customizadas
        const allTasks = [...availableTasks, ...customTasks];
        
        // Marcar tarefas selecionadas
        const tasksWithSelection = allTasks.map((task: any) => ({
          ...task,
          checked: selectedTaskIds.includes(task.id),
        }));
        
        setTasks(tasksWithSelection);
      }
    } catch (error) {
      logger.error('Error loading tasks:', error);
      Alert.alert('Erro', 'Não foi possível carregar suas tarefas.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleTasksComplete = async (selectedTaskIds: string[]) => {
    try {
      const user = auth().currentUser;
      if (!user) return;

      // Salvar no dataManager local
      const userData = await getData('user') || {};
      userData.selectedTasks = selectedTaskIds;
      await setData('user', userData);

      // IMPORTANTE: Limpar check-in do dia atual porque as tarefas mudaram
      const today = new Date().toISOString().split('T')[0];
      logger.log('🗑️ Limpando check-in de hoje devido a alteração de tarefas...');
      await firestore()
        .collection('users')
        .doc(user.uid)
        .collection('checkIns')
        .doc(today)
        .delete()
        .catch(() => logger.log('Nenhum check-in para limpar'));

      // Salvar no Firestore
      await firestore()
        .collection('users')
        .doc(user.uid)
        .set({ 
          selectedTasks: selectedTaskIds,
          updatedAt: new Date()
        }, { merge: true });
      
      Alert.alert(
        'Sucesso!',
        `Suas ${selectedTaskIds.length} tarefas foram atualizadas!`,
        [
          { 
            text: 'OK', 
            onPress: () => safeGoBack(router)
          }
        ]
      );
    } catch (error) {
      logger.error('Error saving tasks:', error);
      Alert.alert('Erro', 'Não foi possível salvar suas tarefas.');
    }
  };

  const handleAddCustomTask = async () => {
    if (!customTaskTitle.trim()) {
      Alert.alert('Atenção', 'Por favor, digite um título para a tarefa.');
      return;
    }

    try {
      const user = auth().currentUser;
      if (!user) return;

      // Criar nova tarefa customizada
      const newTask: TaskChecklistItem = {
        id: `custom_${Date.now()}`,
        title: customTaskTitle.trim(),
        category: customTaskCategory as any,
        icon: 'brain', // Ícone padrão para tarefas customizadas
        checked: true, // Marca automaticamente quando cria
        isCustom: true,
      };

      // Carregar tarefas customizadas existentes
      const userDoc = await firestore()
        .collection('users')
        .doc(user.uid)
        .get();
      
      const data = userDoc.data();
      const existingCustomTasks = data?.customTasks || [];
      const updatedCustomTasks = [...existingCustomTasks, newTask];

      // Salvar no Firestore
      await firestore()
        .collection('users')
        .doc(user.uid)
        .set({ 
          customTasks: updatedCustomTasks,
          updatedAt: new Date()
        }, { merge: true });

      // Atualizar lista local
      setTasks(prev => [...prev, { ...newTask, checked: false }]);
      
      // Fechar modal e limpar campos
      setShowCustomTaskModal(false);
      setCustomTaskTitle('');
      setCustomTaskCategory('health');

      Alert.alert('Sucesso!', 'Tarefa customizada criada!');
    } catch (error) {
      logger.error('Error adding custom task:', error);
      Alert.alert('Erro', 'Não foi possível criar a tarefa.');
    }
  };

  const handleDeleteCustomTask = async (taskId: string) => {
    try {
      const user = auth().currentUser;
      if (!user) return;

      Alert.alert(
        'Confirmar Exclusão',
        'Deseja realmente excluir esta tarefa customizada?',
        [
          { text: 'Cancelar', style: 'cancel' },
          {
            text: 'Excluir',
            style: 'destructive',
            onPress: async () => {
              // Remover da lista de tarefas customizadas no Firestore
              const userDoc = await firestore()
                .collection('users')
                .doc(user.uid)
                .get();
              
              const data = userDoc.data();
              const customTasks = data?.customTasks || [];
              const updatedCustomTasks = customTasks.filter((t: any) => t.id !== taskId);

              await firestore()
                .collection('users')
                .doc(user.uid)
                .set({ 
                  customTasks: updatedCustomTasks,
                  updatedAt: new Date()
                }, { merge: true });

              // Atualizar lista local
              setTasks(prev => prev.filter(t => t.id !== taskId));

              Alert.alert('Sucesso', 'Tarefa customizada excluída!');
            }
          }
        ]
      );
    } catch (error) {
      logger.error('Error deleting custom task:', error);
      Alert.alert('Erro', 'Não foi possível excluir a tarefa.');
    }
  };

  return (
    <View style={styles.container}>
      <LinearGradient
        colors={[colors.backgroundGradientStart, colors.backgroundGradientEnd]}
        style={StyleSheet.absoluteFill}
      />
      <View style={[styles.decoCircle1, { backgroundColor: colors.primary + '15' }]} />
      <View style={[styles.decoCircle2, { backgroundColor: colors.achievement + '10' }]} />
      {/* Header */}
      <View style={[styles.header, { paddingTop: insets.top + 10 }]}>
        <View style={styles.headerNav}>
          <TouchableOpacity onPress={() => safeGoBack(router)} style={[styles.backButton, { backgroundColor: colors.glass.background, borderColor: colors.glass.border }]}>
            <Text style={[styles.backButtonText, { color: colors.text }]}>←</Text>
          </TouchableOpacity>
          <ThemeToggleIcon />
        </View>
        <Text style={[styles.title, { color: colors.text }]}>Gerenciar Tarefas</Text>
        <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
          Selecione as tarefas que fazem parte da sua rotina
        </Text>
      </View>

      {/* Task Checklist */}
      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        {!isLoading && tasks.length > 0 && (
          <TaskChecklistOnboarding
            tasks={tasks}
            onComplete={handleTasksComplete}
            onDeleteCustomTask={handleDeleteCustomTask}
          />
        )}
        
        {/* Botão Adicionar Tarefa Customizada */}
        <TouchableOpacity
          style={[styles.addCustomTaskButton, { backgroundColor: colors.glass.backgroundStrong }]}
          onPress={() => setShowCustomTaskModal(true)}
        >
          <Text style={[styles.addCustomTaskIcon, { color: colors.primary }]}>+</Text>
          <Text style={[styles.addCustomTaskText, { color: colors.text }]}>Criar Tarefa Personalizada</Text>
        </TouchableOpacity>
      </ScrollView>

      {/* Footer Info */}
      <View style={[styles.footer, { backgroundColor: colors.glass.background, paddingBottom: insets.bottom + 16 }]}>
        <Text style={[styles.footerText, { color: colors.textSecondary }]}>
          Marque as tarefas e clique em "Continuar" no final da lista
        </Text>
      </View>

      {/* Modal para Criar Tarefa Customizada */}
      <Modal
        visible={showCustomTaskModal}
        transparent
        animationType="slide"
        onRequestClose={() => setShowCustomTaskModal(false)}
      >
        <TouchableWithoutFeedback onPress={() => setShowCustomTaskModal(false)}>
          <View style={styles.modalOverlay}>
            <TouchableWithoutFeedback onPress={(e) => e.stopPropagation()}>
              <View style={[styles.modalContent, { backgroundColor: isDark ? colors.backgroundElevated : colors.backgroundElevated }]}>
                <LinearGradient
                  colors={isDark
                    ? ['rgba(255,255,255,0.08)', 'rgba(255,255,255,0.03)']
                    : ['rgba(0,0,0,0.02)', 'rgba(0,0,0,0.05)']}
                  style={StyleSheet.absoluteFill}
                />
                <Text style={[styles.modalTitle, { color: colors.text }]}>Nova Tarefa Personalizada</Text>

                <View style={styles.inputGroup}>
                  <Text style={[styles.inputLabel, { color: colors.text }]}>Titulo da Tarefa</Text>
                  <TextInput
                    style={[styles.input, {
                      backgroundColor: isDark ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.04)',
                      borderColor: isDark ? 'rgba(255,255,255,0.15)' : 'rgba(0,0,0,0.1)',
                      color: colors.text,
                    }]}
                    placeholder="Ex: Regar as plantas"
                    placeholderTextColor={colors.textSecondary}
                    value={customTaskTitle}
                    onChangeText={setCustomTaskTitle}
                    maxLength={50}
                  />
                </View>

                <View style={styles.inputGroup}>
                  <Text style={[styles.inputLabel, { color: colors.text }]}>Categoria</Text>
                  <View style={styles.categoryButtons}>
                    <TouchableOpacity
                      style={[styles.categoryButton,
                        { backgroundColor: isDark ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.03)',
                          borderColor: isDark ? 'rgba(255,255,255,0.12)' : 'rgba(0,0,0,0.08)' },
                        customTaskCategory === 'health' && { backgroundColor: colors.primary + '20', borderColor: colors.primary }
                      ]}
                      onPress={() => setCustomTaskCategory('health')}
                    >
                      <View style={styles.categoryButtonContent}>
                        <HealthIcon size={18} color={customTaskCategory === 'health' ? colors.primary : colors.textSecondary} />
                        <Text style={[styles.categoryButtonText,
                          { color: customTaskCategory === 'health' ? colors.primary : colors.textSecondary },
                          customTaskCategory === 'health' && { fontWeight: '700' }
                        ]}>
                          Saude
                        </Text>
                      </View>
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={[styles.categoryButton,
                        { backgroundColor: isDark ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.03)',
                          borderColor: isDark ? 'rgba(255,255,255,0.12)' : 'rgba(0,0,0,0.08)' },
                        customTaskCategory === 'supermarket' && { backgroundColor: colors.primary + '20', borderColor: colors.primary }
                      ]}
                      onPress={() => setCustomTaskCategory('supermarket')}
                    >
                      <View style={styles.categoryButtonContent}>
                        <HomeIcon size={18} color={customTaskCategory === 'supermarket' ? colors.primary : colors.textSecondary} />
                        <Text style={[styles.categoryButtonText,
                          { color: customTaskCategory === 'supermarket' ? colors.primary : colors.textSecondary },
                          customTaskCategory === 'supermarket' && { fontWeight: '700' }
                        ]}>
                          Casa
                        </Text>
                      </View>
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={[styles.categoryButton,
                        { backgroundColor: isDark ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.03)',
                          borderColor: isDark ? 'rgba(255,255,255,0.12)' : 'rgba(0,0,0,0.08)' },
                        customTaskCategory === 'work' && { backgroundColor: colors.primary + '20', borderColor: colors.primary }
                      ]}
                      onPress={() => setCustomTaskCategory('work')}
                    >
                      <View style={styles.categoryButtonContent}>
                        <StudyIcon size={18} color={customTaskCategory === 'work' ? colors.primary : colors.textSecondary} />
                        <Text style={[styles.categoryButtonText,
                          { color: customTaskCategory === 'work' ? colors.primary : colors.textSecondary },
                          customTaskCategory === 'work' && { fontWeight: '700' }
                        ]}>
                          Trabalho
                        </Text>
                      </View>
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={[styles.categoryButton,
                        { backgroundColor: isDark ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.03)',
                          borderColor: isDark ? 'rgba(255,255,255,0.12)' : 'rgba(0,0,0,0.08)' },
                        customTaskCategory === 'social' && { backgroundColor: colors.primary + '20', borderColor: colors.primary }
                      ]}
                      onPress={() => setCustomTaskCategory('social')}
                    >
                      <View style={styles.categoryButtonContent}>
                        <SocialIcon size={18} color={customTaskCategory === 'social' ? colors.primary : colors.textSecondary} />
                        <Text style={[styles.categoryButtonText,
                          { color: customTaskCategory === 'social' ? colors.primary : colors.textSecondary },
                          customTaskCategory === 'social' && { fontWeight: '700' }
                        ]}>
                          Social
                        </Text>
                      </View>
                    </TouchableOpacity>
                  </View>
                </View>

                <View style={styles.modalButtons}>
                  <TouchableOpacity
                    style={[styles.modalCancelButton, { backgroundColor: isDark ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.06)' }]}
                    onPress={() => {
                      setShowCustomTaskModal(false);
                      setCustomTaskTitle('');
                      setCustomTaskCategory('health');
                    }}
                  >
                    <Text style={[styles.modalCancelButtonText, { color: colors.textSecondary }]}>Cancelar</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={[styles.modalCreateButton, !customTaskTitle.trim() && styles.modalCreateButtonDisabled]}
                    onPress={handleAddCustomTask}
                    disabled={!customTaskTitle.trim()}
                  >
                    <LinearGradient
                      colors={gradients.primary.colors as [string, string]}
                      start={{ x: 0, y: 0 }}
                      end={{ x: 1, y: 1 }}
                      style={styles.modalCreateButtonGradient}
                    >
                      <Text style={styles.modalCreateButtonText}>Criar</Text>
                    </LinearGradient>
                  </TouchableOpacity>
                </View>
              </View>
            </TouchableWithoutFeedback>
          </View>
        </TouchableWithoutFeedback>
      </Modal>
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
    paddingHorizontal: 20,
    paddingBottom: 16,
  },
  headerNav: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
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
  title: {
    fontSize: 28,
    fontWeight: '700',
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 14,
  },
  content: {
    flex: 1,
  },
  footer: {
    padding: 20,
  },
  footerText: {
    fontSize: 13,
    textAlign: 'center',
    fontStyle: 'italic',
  },
  addCustomTaskButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginHorizontal: 20,
    marginVertical: 20,
    paddingVertical: 18,
    borderRadius: 16,
  },
  addCustomTaskIcon: {
    fontSize: 24,
    marginRight: 10,
  },
  addCustomTaskText: {
    fontSize: 16,
    fontWeight: '600',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.6)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalContent: {
    borderRadius: 24,
    padding: 24,
    width: width - 40,
    maxWidth: 400,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.3,
    shadowRadius: 20,
    elevation: 20,
  },
  modalTitle: {
    fontSize: 22,
    fontWeight: '700',
    marginBottom: 20,
    textAlign: 'center',
  },
  inputGroup: {
    marginBottom: 20,
  },
  inputLabel: {
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 8,
  },
  input: {
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 12,
    fontSize: 16,
  },
  categoryButtons: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  categoryButton: {
    flex: 1,
    minWidth: '45%',
    borderWidth: 2,
    borderRadius: 12,
    paddingVertical: 12,
    paddingHorizontal: 8,
    alignItems: 'center',
  },
  categoryButtonContent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  categoryButtonText: {
    fontSize: 14,
    fontWeight: '500',
  },
  modalButtons: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 10,
  },
  modalCancelButton: {
    flex: 1,
    borderRadius: 14,
    paddingVertical: 14,
    alignItems: 'center',
  },
  modalCancelButtonText: {
    fontSize: 16,
    fontWeight: '600',
  },
  modalCreateButton: {
    flex: 1,
    borderRadius: 14,
    overflow: 'hidden',
  },
  modalCreateButtonGradient: {
    paddingVertical: 14,
    alignItems: 'center',
  },
  modalCreateButtonDisabled: {
    opacity: 0.4,
  },
  modalCreateButtonText: {
    fontSize: 16,
    fontWeight: '700',
    color: '#fff',
  },
});
