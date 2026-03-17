import { Image as ExpoImage } from 'expo-image';
import React, { useEffect, useState } from 'react';
import { Alert, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { TaskChecklistItem } from '../types/checkin';
import { HealthIcon, HomeIcon, StudyIcon, SocialIcon, CheckIcon, TrashIcon } from '@/app/components/icons';
import { GradientButton } from '@/app/components/ui/GradientButton';
import { useTheme } from '@/app/hooks/useTheme';
import { getTaskIconSource } from '@/app/utils/taskIconMap';

interface TaskChecklistOnboardingProps {
  tasks: TaskChecklistItem[];
  onComplete: (selectedTaskIds: string[]) => void;
  onDeleteCustomTask?: (taskId: string) => void;
}

export default function TaskChecklistOnboarding({ tasks, onComplete, onDeleteCustomTask }: TaskChecklistOnboardingProps) {
  const { colors, isDark } = useTheme();
  const [selectedTasks, setSelectedTasks] = useState<TaskChecklistItem[]>(tasks);

  useEffect(() => {
    setSelectedTasks(tasks);
  }, [tasks]);

  const toggleTask = (taskId: string) => {
    setSelectedTasks(prev =>
      prev.map(task =>
        task.id === taskId ? { ...task, checked: !task.checked } : task
      )
    );
  };

  const handleContinue = () => {
    const selected = selectedTasks.filter(t => t.checked);

    if (selected.length === 0) {
      Alert.alert(
        'Nenhuma tarefa selecionada',
        'Por favor, marque pelo menos uma tarefa para continuar.',
        [{ text: 'OK' }]
      );
      return;
    }

    const selectedIds = selected.map(t => t.id);
    onComplete(selectedIds);
  };

  const categorizedTasks = {
    health: selectedTasks.filter(t => t.category === 'health' || t.category === 'gym'),
    home: selectedTasks.filter(t => t.category === 'supermarket'),
    work: selectedTasks.filter(t => t.category === 'work' || t.category === 'study' || t.category === 'reading'),
    social: selectedTasks.filter(t => t.category === 'social'),
  };

  const getIconSource = (iconName: string) => {
    return getTaskIconSource(iconName, require('@/assets/images/check-tarefa.png'));
  };

  const selectedCount = selectedTasks.filter(t => t.checked).length;

  return (
    <View style={styles.container}>
      <ScrollView style={styles.scrollView} showsVerticalScrollIndicator={false}>
        {/* Saúde & Bem-estar */}
        {categorizedTasks.health.length > 0 && (
          <TaskCategory
            title="Saúde & Bem-estar"
            icon={<HealthIcon size={24} color="#58CC02" />}
            colors={colors}
            isDark={isDark}
          >
            {categorizedTasks.health.map(task => (
              <TaskCheckItem
                key={task.id}
                task={task}
                onToggle={toggleTask}
                iconSource={getIconSource(task.icon || '')}
                onDelete={task.isCustom && onDeleteCustomTask ? () => onDeleteCustomTask(task.id) : undefined}
                colors={colors}
                isDark={isDark}
              />
            ))}
          </TaskCategory>
        )}

        {/* Tarefas Domésticas */}
        {categorizedTasks.home.length > 0 && (
          <TaskCategory
            title="Casa & Compras"
            icon={<HomeIcon size={24} color="#FF9600" />}
            colors={colors}
            isDark={isDark}
          >
            {categorizedTasks.home.map(task => (
              <TaskCheckItem
                key={task.id}
                task={task}
                onToggle={toggleTask}
                iconSource={getIconSource(task.icon || '')}
                onDelete={task.isCustom && onDeleteCustomTask ? () => onDeleteCustomTask(task.id) : undefined}
                colors={colors}
                isDark={isDark}
              />
            ))}
          </TaskCategory>
        )}

        {/* Trabalho & Estudo */}
        {categorizedTasks.work.length > 0 && (
          <TaskCategory
            title="Trabalho & Estudo"
            icon={<StudyIcon size={24} color="#1CB0F6" />}
            colors={colors}
            isDark={isDark}
          >
            {categorizedTasks.work.map(task => (
              <TaskCheckItem
                key={task.id}
                task={task}
                onToggle={toggleTask}
                iconSource={getIconSource(task.icon || '')}
                onDelete={task.isCustom && onDeleteCustomTask ? () => onDeleteCustomTask(task.id) : undefined}
                colors={colors}
                isDark={isDark}
              />
            ))}
          </TaskCategory>
        )}

        {/* Social & Lazer */}
        {categorizedTasks.social.length > 0 && (
          <TaskCategory
            title="Social & Lazer"
            icon={<SocialIcon size={24} color="#CE82FF" />}
            colors={colors}
            isDark={isDark}
          >
            {categorizedTasks.social.map(task => (
              <TaskCheckItem
                key={task.id}
                task={task}
                onToggle={toggleTask}
                iconSource={getIconSource(task.icon || '')}
                onDelete={task.isCustom && onDeleteCustomTask ? () => onDeleteCustomTask(task.id) : undefined}
                colors={colors}
                isDark={isDark}
              />
            ))}
          </TaskCategory>
        )}
      </ScrollView>

      {/* Footer */}
      <View style={styles.footer}>
        <LinearGradient
          colors={isDark
            ? ['rgba(13, 17, 23, 0)', 'rgba(13, 17, 23, 0.95)', 'rgba(13, 17, 23, 1)']
            : ['rgba(240, 244, 248, 0)', 'rgba(240, 244, 248, 0.95)', 'rgba(240, 244, 248, 1)']}
          style={styles.footerGradient}
        />
        <Text style={[styles.selectedCount, { color: colors.textSecondary }]}>
          {selectedCount} {selectedCount === 1 ? 'tarefa selecionada' : 'tarefas selecionadas'}
        </Text>
        <GradientButton
          title="Continuar"
          onPress={handleContinue}
          variant="primary"
          size="lg"
          fullWidth
          disabled={selectedCount === 0}
        />
      </View>
    </View>
  );
}

function TaskCategory({ title, icon, children, colors, isDark }: { title: string; icon: React.ReactNode; children: React.ReactNode; colors: any; isDark: boolean }) {
  return (
    <View style={styles.category}>
      <View style={styles.categoryTitleContainer}>
        <View style={[styles.categoryIconWrapper, { backgroundColor: isDark ? 'rgba(255, 255, 255, 0.1)' : 'rgba(0, 0, 0, 0.06)' }]}>
          {icon}
        </View>
        <Text style={[styles.categoryTitle, { color: isDark ? '#FFFFFF' : '#1A1A2E' }]}>{title}</Text>
      </View>
      <View style={[styles.categoryContent, { borderColor: isDark ? 'rgba(255, 255, 255, 0.1)' : 'rgba(0, 0, 0, 0.08)', backgroundColor: isDark ? 'rgba(255, 255, 255, 0.05)' : 'rgba(255, 255, 255, 0.85)' }]}>
        {children}
      </View>
    </View>
  );
}

function TaskCheckItem({
  task,
  onToggle,
  iconSource,
  onDelete,
  colors,
  isDark
}: {
  task: TaskChecklistItem;
  onToggle: (id: string) => void;
  iconSource: any;
  onDelete?: () => void;
  colors: any;
  isDark: boolean;
}) {
  return (
    <TouchableOpacity
      style={[
        styles.taskItem,
        { borderBottomColor: isDark ? 'rgba(255, 255, 255, 0.08)' : 'rgba(0, 0, 0, 0.06)' },
        task.checked && styles.taskItemChecked
      ]}
      onPress={() => onToggle(task.id)}
      activeOpacity={0.7}
    >
      <LinearGradient
        colors={task.checked
          ? ['rgba(88, 204, 2, 0.15)', 'rgba(88, 204, 2, 0.05)']
          : isDark
            ? ['rgba(255, 255, 255, 0.08)', 'rgba(255, 255, 255, 0.03)']
            : ['rgba(0, 0, 0, 0.02)', 'rgba(0, 0, 0, 0.01)']
        }
        style={styles.taskItemGradient}
      />
      <ExpoImage source={iconSource} style={styles.taskIcon} />
      <Text style={[styles.taskTitle, { color: isDark ? '#FFFFFF' : '#1A1A2E' }, task.checked && styles.taskTitleChecked]}>
        {task.title}
      </Text>
      {task.isCustom && onDelete && (
        <TouchableOpacity
          style={styles.deleteButton}
          onPress={(e) => {
            e.stopPropagation();
            onDelete();
          }}
        >
          <TrashIcon size={20} color="#FF4B4B" />
        </TouchableOpacity>
      )}
      <View style={[
        styles.checkbox,
        { borderColor: isDark ? 'rgba(255, 255, 255, 0.3)' : 'rgba(0, 0, 0, 0.2)', backgroundColor: isDark ? 'rgba(255, 255, 255, 0.05)' : 'rgba(0, 0, 0, 0.03)' },
        task.checked && styles.checkboxChecked
      ]}>
        {task.checked && <CheckIcon size={18} color="#fff" />}
      </View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  scrollView: {
    flex: 1,
  },
  category: {
    marginBottom: 24,
  },
  categoryTitleContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
    gap: 10,
  },
  categoryIconWrapper: {
    width: 36,
    height: 36,
    borderRadius: 18,
    justifyContent: 'center',
    alignItems: 'center',
  },
  categoryTitle: {
    fontSize: 20,
    fontWeight: '700',
  },
  categoryContent: {
    borderRadius: 16,
    overflow: 'hidden',
    borderWidth: 1,
  },
  taskItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 14,
    paddingHorizontal: 14,
    borderBottomWidth: 1,
    minHeight: 76,
    overflow: 'hidden',
  },
  taskItemGradient: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
  },
  taskItemChecked: {
    borderBottomColor: 'rgba(88, 204, 2, 0.3)',
  },
  taskIcon: {
    width: 52,
    height: 52,
    marginRight: 14,
  },
  taskTitle: {
    flex: 1,
    fontSize: 17,
    fontWeight: '500',
    lineHeight: 22,
  },
  taskTitleChecked: {
    color: '#58CC02',
    fontWeight: '600',
  },
  checkbox: {
    width: 28,
    height: 28,
    borderRadius: 14,
    borderWidth: 2,
    justifyContent: 'center',
    alignItems: 'center',
  },
  checkboxChecked: {
    backgroundColor: '#58CC02',
    borderColor: '#58CC02',
    shadowColor: '#58CC02',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.5,
    shadowRadius: 6,
    elevation: 4,
  },
  deleteButton: {
    padding: 8,
    marginRight: 8,
  },
  footer: {
    paddingHorizontal: 0,
    paddingTop: 16,
    paddingBottom: 8,
    position: 'relative',
  },
  footerGradient: {
    position: 'absolute',
    top: -40,
    left: 0,
    right: 0,
    height: 40,
  },
  selectedCount: {
    textAlign: 'center',
    fontSize: 14,
    marginBottom: 12,
    fontWeight: '500',
  },
});
