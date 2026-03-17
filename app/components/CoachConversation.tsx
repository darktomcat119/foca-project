import firestore from '@react-native-firebase/firestore';
import { Image as ExpoImage } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import React, { useEffect, useRef, useState } from 'react';
import { Alert, Animated as RNAnimated, Dimensions, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { getCompletionMessage, getComboMessage, getEncouragementResponse, getGreeting, getPositiveResponse, getStreakMessage, getTaskReaction } from '../data/checkInMessages';
import { getData, setData } from '../dataManager';
import { auth } from '../firebaseConfig';
import { useCoachSkins } from '../hooks/useCoachSkins';
import { useTheme } from '../hooks/useTheme';
import { CheckInResponse, CoachMessage, DailyTask } from '../types/checkin';
import { awardCoins, calculateCheckInCoins, calculateLevel, calculateStreakBonusXP, checkAchievements, checkDailyLoginReward } from '../services/gamificationService';
import { consumeDoubleXP } from '../services/powerUpService';
import { checkMysteryBoxMilestones } from '../services/mysteryBoxService';
import { updateMissionProgress } from '../services/missionService';
import { onCheckInComplete as notifyCheckInComplete } from '../services/notificationService';
import { gamificationSounds } from '../services/soundService';
import { addWeeklyXP } from '../services/leagueService';
import { postActivity } from '../services/friendsService';
import { getEventXPMultiplier, getEventCoinMultiplier } from '../services/eventService';
import { updateChallengeProgress } from '../services/challengeService';
import { taskIconMap } from '../utils/taskIconMap';
import RewardSummary from './RewardSummary';
import MysteryBoxModal from './MysteryBoxModal';
import { CoinReward, MysteryBox } from '../types/gamification';
import { CheckIcon, CloseIcon, FlameIcon, PartyIcon, SparkleIcon, StarIcon } from '@/app/components/icons';
import { GlassCard } from './ui/GlassCard';
import gamificationHaptics from '../utils/hapticFeedback';
import logger from '../utils/logger';
import { enqueue } from '../services/offlineQueueService';

const { width } = Dimensions.get('window');

interface CoachConversationProps {
  tasks: DailyTask[];
  userName: string;
  onComplete: () => void;
}

export default function CoachConversation({ tasks, userName, onComplete }: CoachConversationProps) {
  const insets = useSafeAreaInsets();
  const { currentSkin } = useCoachSkins();
  const { colors, gradients } = useTheme();
  const [currentIndex, setCurrentIndex] = useState(-1); // -1 = saudação inicial
  const [responses, setResponses] = useState<CheckInResponse[]>([]);
  const [finalResponses, setFinalResponses] = useState<CheckInResponse[]>([]); // Para garantir que temos as respostas finais
  const [fadeAnim] = useState(new RNAnimated.Value(0));
  const [isFinished, setIsFinished] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false); // Prevenir cliques rápidos
  const [feedbackMessage, setFeedbackMessage] = useState<string>(''); // Mensagem de feedback
  const [showFeedback, setShowFeedback] = useState(false); // Controlar exibição do feedback
  const [encouragementMessage, setEncouragementMessage] = useState<string>(''); // Mensagem de encorajamento quando clicar Não
  const [showEncouragement, setShowEncouragement] = useState(false); // Controlar exibição do encorajamento

  // 🔥 Combo counter
  const [comboCount, setComboCount] = useState(0);
  const [comboMessage, setComboMessage] = useState<string | null>(null);
  const [showCombo, setShowCombo] = useState(false);
  
  // 🔥 Estado de streak
  const [currentStreak, setCurrentStreak] = useState<number>(0);
  const [streakMessage, setStreakMessage] = useState<string | null>(null);
  const [taskStreaks, setTaskStreaks] = useState<Record<string, number>>({}); // taskId -> streak atual
  
  // 🎨 Estado emocional da foca para trocar GIFs
  const [coachMood, setCoachMood] = useState<'idle' | 'happy' | 'sad' | 'celebration'>('idle');

  // 🎁 NOVO: Estado para reward summary
  const [showRewardSummary, setShowRewardSummary] = useState(false);
  const [rewardData, setRewardData] = useState<{
    xpEarned: number;
    coinRewards: CoinReward[];
    newAchievements: string[];
    leveledUp: boolean;
    newLevel?: number;
    streakReached?: number;
  }>({
    xpEarned: 0,
    coinRewards: [],
    newAchievements: [],
    leveledUp: false,
  });

  // 📦 Mystery box state
  const [earnedBox, setEarnedBox] = useState<MysteryBox | null>(null);
  const [showMysteryBox, setShowMysteryBox] = useState(false);

  // ⏱️ ADHD safeguard: 5-minute time limit warning
  const [showTimeWarning, setShowTimeWarning] = useState(false);
  const [elapsedMinutes, setElapsedMinutes] = useState(0);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const startTimeRef = useRef<number | null>(null);

  // 🎮 Button press animations (must be at top level for Hermes)
  const startButtonScale = useSharedValue(1);
  const yesButtonScale = useSharedValue(1);
  const noButtonScale = useSharedValue(1);
  const finishButtonScale = useSharedValue(1);

  const startButtonAnimStyle = useAnimatedStyle(() => ({
    transform: [{ scale: startButtonScale.value }],
  }));
  const yesButtonAnimStyle = useAnimatedStyle(() => ({
    transform: [{ scale: yesButtonScale.value }],
  }));
  const noButtonAnimStyle = useAnimatedStyle(() => ({
    transform: [{ scale: noButtonScale.value }],
  }));
  const finishButtonAnimStyle = useAnimatedStyle(() => ({
    transform: [{ scale: finishButtonScale.value }],
  }));

  // Log para debug
  useEffect(() => {
    logger.log('🎯 CoachConversation iniciado com:');
    logger.log('  - Total de tarefas:', tasks.length);
    logger.log('  - IDs das tarefas:', tasks.map(t => t.id));
    logger.log('  - Títulos das tarefas:', tasks.map(t => t.title));
    
    // Carregar streaks das tarefas
    loadTaskStreaks();
  }, []);

  // 🔥 Carregar streaks das tarefas do Firestore
  const loadTaskStreaks = async () => {
    try {
      const user = auth().currentUser;
      if (!user) return;

      const userDoc = await firestore()
        .collection('users')
        .doc(user.uid)
        .get();
      
      const data = userDoc.data();
      const savedStreaks = data?.taskStreaks || {};
      
      logger.log('🔥 Streaks carregados:', savedStreaks);
      setTaskStreaks(savedStreaks);
    } catch (error) {
      logger.error('❌ Erro ao carregar streaks:', error);
    }
  };

  // 🔥 Função para calcular streak por tarefa individual
  const calculateTaskStreak = async (taskId: string): Promise<number> => {
    try {
      const user = auth().currentUser;
      if (!user) return 0;

      const today = new Date();
      
      // Buscar check-ins dos últimos 60 dias
      const sixtyDaysAgo = new Date(today);
      sixtyDaysAgo.setDate(sixtyDaysAgo.getDate() - 60);
      
      const checkInsSnapshot = await firestore()
        .collection('users')
        .doc(user.uid)
        .collection('checkIns')
        .where('date', '>=', sixtyDaysAgo.toISOString().split('T')[0])
        .orderBy('date', 'desc')
        .get();

      if (checkInsSnapshot.empty) {
        logger.log(`🔥 [${taskId}] Nenhum check-in anterior - streak = 1`);
        return 1; // Primeira vez completando esta tarefa
      }

      const checkIns = checkInsSnapshot.docs.map(doc => ({
        date: doc.data().date,
        tasks: doc.data().tasks || {},
        isPartial: doc.data().isPartial || false,
      }));

      // Filtrar apenas check-ins completos onde a tarefa foi completada
      const taskCompletions = checkIns
        .filter(c => !c.isPartial && c.tasks[taskId] === true)
        .map(c => c.date);
      
      logger.log(`📊 [${taskId}] Completada em ${taskCompletions.length} dias:`, taskCompletions);

      if (taskCompletions.length === 0) {
        logger.log(`🔥 [${taskId}] Primeira vez completando - streak = 1`);
        return 1; // Primeira vez completando hoje
      }

      let streak = 1; // Começa em 1 pelo check-in de hoje
      let currentDate = new Date(today);
      currentDate.setDate(currentDate.getDate() - 1); // Começar verificando ontem

      // Contar dias consecutivos para trás
      for (let i = 0; i < 60; i++) {
        const dateStr = currentDate.toISOString().split('T')[0];
        const completedOnDate = taskCompletions.includes(dateStr);
        
        if (completedOnDate) {
          streak++;
          logger.log(`✅ [${taskId}] ${dateStr} - Streak: ${streak}`);
        } else {
          logger.log(`❌ [${taskId}] ${dateStr} - Sem completar, streak quebrado`);
          break; // Streak quebrado
        }
        
        currentDate.setDate(currentDate.getDate() - 1);
      }

      logger.log(`🔥 [${taskId}] Streak calculado: ${streak} dias`);
      return streak;
    } catch (error) {
      logger.error(`❌ [${taskId}] Erro ao calcular streak:`, error);
      return 1;
    }
  };

  // 🔥 Função para calcular streak geral
  const calculateStreak = async (): Promise<number> => {
    try {
      const user = auth().currentUser;
      if (!user) return 0;

      const today = new Date();
      const todayStr = today.toISOString().split('T')[0];
      
      // Buscar check-ins dos últimos 60 dias
      const sixtyDaysAgo = new Date(today);
      sixtyDaysAgo.setDate(sixtyDaysAgo.getDate() - 60);
      
      const checkInsSnapshot = await firestore()
        .collection('users')
        .doc(user.uid)
        .collection('checkIns')
        .where('date', '>=', sixtyDaysAgo.toISOString().split('T')[0])
        .orderBy('date', 'desc')
        .get();

      if (checkInsSnapshot.empty) {
        logger.log('🔥 Nenhum check-in anterior - streak = 1');
        return 1; // Primeiro check-in
      }

      const checkIns = checkInsSnapshot.docs.map(doc => ({
        date: doc.data().date,
        isPartial: doc.data().isPartial || false,
      }));

      // Filtrar apenas check-ins completos
      const completeCheckIns = checkIns.filter(c => !c.isPartial);
      
      logger.log('📊 Check-ins completos encontrados:', completeCheckIns.length);
      logger.log('📅 Datas:', completeCheckIns.map(c => c.date));

      let streak = 1; // Começa em 1 pelo check-in de hoje
      let currentDate = new Date(today);
      currentDate.setDate(currentDate.getDate() - 1); // Começar verificando ontem

      // Contar dias consecutivos para trás
      for (let i = 0; i < 60; i++) {
        const dateStr = currentDate.toISOString().split('T')[0];
        const hasCheckIn = completeCheckIns.some(c => c.date === dateStr);
        
        if (hasCheckIn) {
          streak++;
          logger.log(`✅ ${dateStr} - Streak: ${streak}`);
        } else {
          logger.log(`❌ ${dateStr} - Sem check-in, streak quebrado`);
          break; // Streak quebrado
        }
        
        currentDate.setDate(currentDate.getDate() - 1);
      }

      logger.log(`🔥 Streak calculado: ${streak} dias`);
      return streak;
    } catch (error) {
      logger.error('❌ Erro ao calcular streak:', error);
      return 1;
    }
  };

  // 🎨 Função para obter a imagem correta baseada no estado emocional e tarefa atual
  const getCoachImage = () => {
    // Se está mostrando happy, mostrar GIF contextual baseado na tarefa atual
    if (coachMood === 'happy') {
      if (currentIndex >= 0 && currentIndex < tasks.length) {
        const task = tasks[currentIndex];
        const happyGifMap: Record<string, any> = {
          // Food & Kitchen
          'refeicao': require('@/assets/images/coach/foca-refeicao.gif'),
          'horaDeComer': require('@/assets/images/coach/foca-hora-da-refeição.gif'),
          'receitas': require('@/assets/images/coach/foca-receitas.gif'),
          'talheres': require('@/assets/images/coach/foca-talheres-na-mesa.gif'),
          'verdura': require('@/assets/images/coach/foca-receitas.gif'),
          'compras': require('@/assets/images/coach/foca-geladeira.gif'),
          'geladeira': require('@/assets/images/coach/foca-geladeira.gif'),
          'cozinha': require('@/assets/images/coach/foca-cozinha-cheia.gif'),
          // Home & Clothes
          'cesto': require('@/assets/images/coach/foca-cesto-de-roupas.gif'),
          'roupas': require('@/assets/images/coach/foca-cesto-de-roupas.gif'),
          'arrumandoArmario': require('@/assets/images/coach/foca-casa.gif'),
          'cama': require('@/assets/images/coach/foca-casa.gif'),
          // Health
          'banho': require('@/assets/images/coach/foca-banho-praia.gif'),
          'medico': require('@/assets/images/coach/foca-kit-medico.gif'),
          'escova': require('@/assets/images/coach/foca-kit-medico.gif'),
          'suplementos': require('@/assets/images/coach/foca-vitamina-tracking-app.gif'),
          // Work & Study
          'tarefas': require('@/assets/images/coach/foca-lista-tarefas.gif'),
          'agenda': require('@/assets/images/coach/foca-lista-tarefas.gif'),
          'calendario': require('@/assets/images/coach/foca-lista-tarefas.gif'),
          // Social
          'comunidade': require('@/assets/images/coach/foca-social-sala-tablet.gif'),
          'familia': require('@/assets/images/coach/foca-social-sala-tablet.gif'),
          'mensagem': require('@/assets/images/coach/foca-social-sala-tablet.gif'),
          'eventos': require('@/assets/images/coach/foca-social-sala-tablet.gif'),
          // Relax
          'descansando': require('@/assets/images/coach/foca-descansar-praia.gif'),
          'meditacao': require('@/assets/images/coach/foca-ondas.gif'),
        };
        if (task?.icon && happyGifMap[task.icon]) {
          return happyGifMap[task.icon];
        }
      }
      return require('@/assets/images/tasks/feliz.png');
    }
    
    // Se está mostrando sad, variar a imagem triste baseada no indice
    if (coachMood === 'sad') {
      const sadImages = [
        require('@/assets/images/tasks/papelada.png'),
        require('@/assets/images/tasks/raiva.png'),
        require('@/assets/images/tasks/nao.png'),
      ];
      return sadImages[currentIndex % sadImages.length];
    }
    
    // Durante a pergunta (idle), mostrar ícone da tarefa atual
    if (coachMood === 'idle' && currentIndex >= 0 && currentIndex < tasks.length) {
      const currentTask = tasks[currentIndex];
      if (currentTask?.icon) {
        try {
          return taskIconMap[currentTask.icon] || currentSkin.source;
        } catch (error) {
          logger.log('⚠️ Erro ao carregar ícone da tarefa:', currentTask.icon);
          return currentSkin.source;
        }
      }
    }
    
    // Estado celebration: escolher GIF baseado no desempenho
    if (coachMood === 'celebration') {
      const responsesToUse = finalResponses.length > 0 ? finalResponses : responses;
      const completedCount = responsesToUse.filter(r => r.completed).length;
      const total = tasks.length;
      const percentage = total > 0 ? Math.round((completedCount / total) * 100) : 0;
      
      logger.log('🎯 Escolhendo GIF de celebration:', { completedCount, total, percentage });
      
      // Escolher GIF baseado no desempenho
      if (percentage === 100) {
        // 100% - Perfeito! Fireworks de comemoração
        return require('@/assets/images/coach/foca-fireworks.gif');
      } else if (percentage >= 70) {
        // 70-99% - Ótimo! Descansando na praia
        return require('@/assets/images/coach/foca-descansar-praia.gif');
      } else if (percentage >= 40) {
        // 40-69% - Bom! Nas ondas
        return require('@/assets/images/coach/foca-ondas.gif');
      } else if (percentage > 0) {
        // 1-39% - Precisa melhorar... em casa descansando
        return require('@/assets/images/coach/foca-casa.gif');
      } else {
        // 0% - Nenhuma tarefa completada... triste em casa
        return require('@/assets/images/coach/foca-cesto-de-roupas.gif');
      }
    }
    
    // Estado idle padrão
    return currentSkin.source; // Usa a skin atual do usuário
  };

  // ⏱️ Start timer when questions begin, clear on finish
  useEffect(() => {
    if (currentIndex === 0 && !startTimeRef.current) {
      startTimeRef.current = Date.now();
      timerRef.current = setInterval(() => {
        if (startTimeRef.current) {
          const mins = Math.floor((Date.now() - startTimeRef.current) / 60000);
          setElapsedMinutes(mins);
          if (mins >= 5 && !showTimeWarning) {
            setShowTimeWarning(true);
          }
        }
      }, 30000); // Check every 30 seconds
    }
    if (isFinished && timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
    return () => {
      if (timerRef.current) {
        clearInterval(timerRef.current);
      }
    };
  }, [currentIndex, isFinished]);

  useEffect(() => {
    // Animação de entrada
    RNAnimated.timing(fadeAnim, {
      toValue: 1,
      duration: 500,
      useNativeDriver: true,
    }).start();
  }, [currentIndex]);

  const getCurrentMessage = (): CoachMessage => {
    if (currentIndex === -1) {
      return {
        type: 'greeting',
        text: getGreeting(userName),
      };
    }

    // Se está mostrando feedback positivo (após clicar Sim)
    if (showFeedback && feedbackMessage) {
      return {
        type: 'positive',
        text: feedbackMessage,
      };
    }

    // Se está mostrando mensagem de encorajamento (após clicar Não)
    if (showEncouragement && encouragementMessage) {
      return {
        type: 'negative',
        text: encouragementMessage,
      };
    }

    if (isFinished) {
      // Usar finalResponses se disponível, senão usar responses
      const responsesToUse = finalResponses.length > 0 ? finalResponses : responses;
      const completedCount = responsesToUse.filter(r => r.completed).length;
      const total = tasks.length;
      const percentage = Math.round((completedCount / total) * 100);
      
      logger.log('📊 RESULTADO FINAL:');
      logger.log('  - Total de tarefas:', total);
      logger.log('  - Respostas registradas:', responsesToUse.length);
      logger.log('  - Tarefas completadas:', completedCount);
      logger.log('  - Percentual:', percentage + '%');
      logger.log('  - Detalhes das respostas:', responsesToUse.map(r => ({ 
        taskId: r.taskId, 
        completed: r.completed 
      })));
      
      return {
        type: 'finished',
        text: getCompletionMessage(completedCount, total),
        xpGained: completedCount * 10,
      };
    }

    // Proteção: verificar se o index é válido
    if (currentIndex >= tasks.length) {
      logger.error('❌ ERRO: currentIndex fora do limite!', { currentIndex, tasksLength: tasks.length });
      // Forçar finalização
      return {
        type: 'finished',
        text: `Check-in concluído!`,
        xpGained: responses.filter(r => r.completed).length * 10,
      };
    }

    const currentTask = tasks[currentIndex];
    if (!currentTask) {
      logger.error('❌ ERRO: currentTask é undefined!', { currentIndex, tasksLength: tasks.length });
      return {
        type: 'finished',
        text: `Check-in concluído!`,
        xpGained: responses.filter(r => r.completed).length * 10,
      };
    }

    // Obter streak atual da tarefa
    const taskStreak = taskStreaks[currentTask.id] || 0;
    const streakText = taskStreak > 0 ? `\n\n${taskStreak} ${taskStreak === 1 ? 'dia' : 'dias'} de streak!` : '';

    return {
      type: 'question',
      text: `Você fez:\n${currentTask.title}?${streakText}`,
      taskName: currentTask.title,
    };
  };

  const handleYes = async () => {
    // Prevenir cliques múltiplos
    if (isProcessing) {
      logger.log('⏸️ Aguarde... processando resposta anterior');
      return;
    }

    if (currentIndex === -1) {
      // Começar perguntas
      gamificationHaptics.buttonPress();
      setCurrentIndex(0);
      return;
    }

    // Proteção contra cliques rápidos
    if (currentIndex >= tasks.length) {
      logger.error('❌ ERRO: Tentativa de responder além do limite!');
      return;
    }

    const currentTask = tasks[currentIndex];
    if (!currentTask) {
      logger.error('❌ ERRO: currentTask é undefined no handleYes!');
      return;
    }

    setIsProcessing(true);
    
    // Registrar resposta
    const response: CheckInResponse = {
      taskId: currentTask.id,
      completed: true,
      timestamp: new Date(),
    };
    const newResponses = [...responses, response];
    logger.log(`✅ SIM - Tarefa: ${currentTask.title} (ID: ${currentTask.id})`);
    logger.log('  Total de respostas até agora:', newResponses.length);
    logger.log('  Respostas SIM:', newResponses.filter(r => r.completed).length);
    logger.log('  Respostas NÃO:', newResponses.filter(r => !r.completed).length);
    setResponses(newResponses);

    // 🎨 Mostrar GIF happy
    setCoachMood('happy');

    // 🔊 Sound + haptic feedback
    gamificationSounds.checkInYes();
    gamificationHaptics.success();

    // 🔥 Combo counter
    const newCombo = comboCount + 1;
    setComboCount(newCombo);

    // Mostrar feedback: context-aware reaction OR combo message OR generic positive
    const combo = getComboMessage(newCombo);
    if (combo && newCombo >= 2) {
      // Show combo badge
      setComboMessage(combo);
      setShowCombo(true);
      // Also show task-specific reaction as feedback
      setFeedbackMessage(getTaskReaction(currentTask.category));
      setShowFeedback(true);
    } else {
      // Show task-aware reaction instead of generic "Mandou bem!"
      setFeedbackMessage(getTaskReaction(currentTask.category));
      setShowFeedback(true);
    }

    // Salvar parcialmente no Firestore imediatamente
    await savePartialCheckIn(newResponses);

    // Aguardar 1.5 segundos mostrando foca feliz + feedback
    await new Promise(resolve => setTimeout(resolve, 1500));
    
    // Esconder feedback + combo
    setShowFeedback(false);
    setShowCombo(false);

    // Pequena animação
    RNAnimated.sequence([
      RNAnimated.timing(fadeAnim, {
        toValue: 0,
        duration: 200,
        useNativeDriver: true,
      }),
      RNAnimated.timing(fadeAnim, {
        toValue: 1,
        duration: 300,
        useNativeDriver: true,
      }),
    ]).start();

    // Próxima tarefa ou finalizar
    if (currentIndex < tasks.length - 1) {
      setTimeout(() => {
        setCurrentIndex(prev => prev + 1);
        setCoachMood('idle'); // Voltar ao estado idle
        setIsProcessing(false);
      }, 300);
    } else {
      setTimeout(() => {
        finishCheckIn(newResponses);
        setIsProcessing(false);
      }, 300);
    }
  };

  const handleNo = async () => {
    // Prevenir cliques múltiplos
    if (isProcessing) {
      logger.log('⏸️ Aguarde... processando resposta anterior');
      return;
    }

    if (currentIndex === -1) return;

    // Proteção contra cliques rápidos
    if (currentIndex >= tasks.length) {
      logger.error('❌ ERRO: Tentativa de responder além do limite!');
      return;
    }

    const currentTask = tasks[currentIndex];
    if (!currentTask) {
      logger.error('❌ ERRO: currentTask é undefined no handleNo!');
      return;
    }

    setIsProcessing(true);

    // 🔥 Reset combo on No
    setComboCount(0);
    setShowCombo(false);

    // Registrar resposta
    const response: CheckInResponse = {
      taskId: currentTask.id,
      completed: false,
      timestamp: new Date(),
    };
    const newResponses = [...responses, response];
    logger.log(`❌ NÃO - Tarefa: ${currentTask.title} (ID: ${currentTask.id})`);
    logger.log('  Total de respostas até agora:', newResponses.length);
    logger.log('  Respostas SIM:', newResponses.filter(r => r.completed).length);
    logger.log('  Respostas NÃO:', newResponses.filter(r => !r.completed).length);
    setResponses(newResponses);

    // 😢 Mostrar GIF sad
    setCoachMood('sad');

    // 🔊 Sound + haptic feedback
    gamificationSounds.checkInNo();
    gamificationHaptics.warning();

    // Salvar parcialmente no Firestore imediatamente
    await savePartialCheckIn(newResponses);

    // Aguardar 0.2 segundos antes de mostrar mensagem
    await new Promise(resolve => setTimeout(resolve, 200));

    // 💬 Mostrar mensagem de encorajamento
    const now = new Date();
    const endOfDay = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59);
    const hoursLeft = Math.ceil((endOfDay.getTime() - now.getTime()) / (1000 * 60 * 60));
    
    const encouragement = getEncouragementResponse(hoursLeft);
    setEncouragementMessage(encouragement);
    setShowEncouragement(true);
    logger.log(`💬 Mensagem de encorajamento: ${encouragement}`);

    // Aguardar 2 segundos para mostrar a mensagem
    await new Promise(resolve => setTimeout(resolve, 2000));

    // Esconder mensagem de encorajamento
    setShowEncouragement(false);

    // Animação
    RNAnimated.sequence([
      RNAnimated.timing(fadeAnim, {
        toValue: 0,
        duration: 200,
        useNativeDriver: true,
      }),
      RNAnimated.timing(fadeAnim, {
        toValue: 1,
        duration: 300,
        useNativeDriver: true,
      }),
    ]).start();

    // Próxima tarefa ou finalizar
    if (currentIndex < tasks.length - 1) {
      setTimeout(() => {
        setCurrentIndex(prev => prev + 1);
        setCoachMood('idle'); // Voltar ao estado idle
        setIsProcessing(false);
      }, 300);
    } else {
      setTimeout(() => {
        finishCheckIn(newResponses);
        setIsProcessing(false);
      }, 300);
    }
  };

  const savePartialCheckIn = async (currentResponses: CheckInResponse[]) => {
    try {
      const user = auth().currentUser;
      if (!user) return;

      const today = new Date().toISOString().split('T')[0];
      
      // IMPORTANTE: Buscar o check-in existente primeiro para preservar respostas anteriores
      const existingCheckIn = await firestore()
        .collection('users')
        .doc(user.uid)
        .collection('checkIns')
        .doc(today)
        .get();
      
      const existingTasks = existingCheckIn.data()?.tasks || {};
      
      // Criar objeto de tarefas MESCLANDO com as existentes
      const tasksRecord = currentResponses.reduce((acc, r) => {
        // Verificar se a tarefa ainda está na lista de tarefas do usuário
        const taskExists = tasks.find(t => t.id === r.taskId);
        if (taskExists) {
          acc[r.taskId] = r.completed;
        }
        return acc;
      }, { ...existingTasks } as Record<string, boolean>); // Começa com as tarefas existentes!
      
      // Contar apenas tarefas completadas (true)
      const completedTasks = Object.values(tasksRecord).filter(completed => completed === true).length;

      // Salvar histórico de check-in parcial
      const checkInData = {
        date: today,
        tasks: tasksRecord,
        totalTasks: tasks.length,
        completedTasks,
        isPartial: true, // Marca como parcial
        timestamp: new Date(),
      };

      await firestore()
        .collection('users')
        .doc(user.uid)
        .collection('checkIns')
        .doc(today)
        .set(checkInData, { merge: true }); // Merge para não sobrescrever outros campos

      logger.log('📋 Check-in parcial salvo:', checkInData);
      logger.log('  📝 Tarefas anteriores preservadas:', Object.keys(existingTasks).length);
      logger.log('  ➕ Novas respostas adicionadas:', currentResponses.length);
    } catch (error) {
      logger.error('❌ Erro ao salvar check-in parcial:', error);
    }
  };

  const finishCheckIn = async (allResponses: CheckInResponse[]) => {
    logger.log('🏁 FINALIZANDO CHECK-IN');
    logger.log('  Respostas recebidas:', allResponses.length);
    logger.log('  Detalhes:', allResponses.map(r => ({
      taskId: r.taskId,
      completed: r.completed
    })));
    
    // 🎉 Mostrar GIF celebration
    setCoachMood('celebration');
    
    // IMPORTANTE: Salvar as respostas finais em um state dedicado
    setFinalResponses(allResponses);
    setResponses(allResponses);
    setIsFinished(true);
    
    // Salvar check-in no Firestore
    try {
      const user = auth().currentUser;
      if (!user) return;

      const today = new Date().toISOString().split('T')[0];
      
      // IMPORTANTE: Buscar o check-in existente primeiro para preservar respostas anteriores
      const existingCheckIn = await firestore()
        .collection('users')
        .doc(user.uid)
        .collection('checkIns')
        .doc(today)
        .get();
      
      const existingTasks = existingCheckIn.data()?.tasks || {};

      // Criar objeto de tarefas MESCLANDO com as existentes
      const tasksRecord = allResponses.reduce((acc, r) => {
        // Verificar se a tarefa ainda está na lista de tarefas do usuário
        const taskExists = tasks.find(t => t.id === r.taskId);
        if (taskExists) {
          acc[r.taskId] = r.completed;
        }
        return acc;
      }, { ...existingTasks } as Record<string, boolean>); // Começa com as tarefas existentes!
      
      // Contar apenas tarefas completadas (true)
      const completedTasks = Object.values(tasksRecord).filter(completed => completed === true).length;

      // ⚡ Check for Double XP power-up + event multipliers
      const xpMultiplier = await consumeDoubleXP(user.uid);
      const eventXPMult = await getEventXPMultiplier();
      const totalXPMult = xpMultiplier * eventXPMult;
      const xpEarned = completedTasks * 10 * totalXPMult;
      if (totalXPMult > 1) {
        logger.log(`⚡ XP multiplied: ${completedTasks * 10} × ${totalXPMult} = ${xpEarned}`);
      }

      // Salvar histórico de check-in COMPLETO
      const checkInData = {
        date: today,
        tasks: tasksRecord,
        totalTasks: tasks.length,
        completedTasks,
        xpEarned,
        isPartial: false, // Marcar como completo
        timestamp: new Date(),
      };

      logger.log('💾 Salvando check-in COMPLETO:', checkInData);
      logger.log(`✅ Tarefas concluídas (SIM): ${completedTasks} de ${tasks.length}`);
      logger.log(`⭐ XP ganho: ${xpEarned}`);
      logger.log('  📝 Tarefas anteriores preservadas:', Object.keys(existingTasks).length);
      logger.log('  ➕ Novas respostas adicionadas:', allResponses.length);
      logger.log('  📊 Total de tarefas no check-in:', Object.keys(tasksRecord).length);

      // ⚠️ IMPORTANTE: Salvar check-in ANTES de calcular streaks
      await firestore()
        .collection('users')
        .doc(user.uid)
        .collection('checkIns')
        .doc(today)
        .set(checkInData);

      logger.log('✅ Check-in salvo no Firestore');

      // Atualizar XP do usuário
      const userData = await getData('user') || {};
      const currentXP = userData?.points || 0;
      const newXP = currentXP + xpEarned;
      
      userData.points = newXP;
      await setData('user', userData);

      // Atualizar Firestore com novo XP
      await firestore()
        .collection('users')
        .doc(user.uid)
        .update({
          points: newXP,
          lastCheckIn: new Date().toISOString(),
          totalCheckIns: firestore.FieldValue.increment(1),
        });

      // 🔥 Calcular e salvar streak geral (DEPOIS de salvar check-in)
      const streak = await calculateStreak();
      setCurrentStreak(streak);
      
      // Obter mensagem de streak
      const streakMsg = getStreakMessage(streak);
      setStreakMessage(streakMsg);
      
      logger.log(`🔥 Streak geral atualizado: ${streak} dias`);
      if (streakMsg) {
        logger.log(`💬 Mensagem de streak: ${streakMsg}`);
      }

      // ⭐ Award bonus XP for streak milestones (per plan spec)
      const streakBonusXP = calculateStreakBonusXP(streak);
      if (streakBonusXP > 0) {
        const bonusNewXP = newXP + streakBonusXP;
        userData.points = bonusNewXP;
        await setData('user', userData);
        await firestore().collection('users').doc(user.uid).update({ points: bonusNewXP });
        logger.log(`⭐ Streak bonus XP: +${streakBonusXP} (streak: ${streak})`);
      }

      // 💰 NOVO: Award coins for check-in (with event multiplier)
      const eventCoinMult = await getEventCoinMultiplier();
      const coinRewards = calculateCheckInCoins(completedTasks, tasks.length, streak);
      let totalCoinsEarned = 0;

      for (const reward of coinRewards) {
        const multipliedAmount = Math.round(reward.amount * eventCoinMult);
        await awardCoins(user.uid, multipliedAmount, reward.type, reward.reason);
        totalCoinsEarned += multipliedAmount;
        if (eventCoinMult > 1) {
          logger.log(`💰 ${reward.reason}: +${multipliedAmount} coins (${eventCoinMult}x event)`);
        } else {
          logger.log(`💰 ${reward.reason}: +${multipliedAmount} coins`);
        }
      }

      // Update perfect days count if 100% completion
      if (completedTasks === tasks.length && tasks.length > 0) {
        await firestore()
          .collection('users')
          .doc(user.uid)
          .update({
            perfectDays: firestore.FieldValue.increment(1),
          });
        logger.log(`💯 Perfect day recorded!`);
      }

      // 🏆 Check for new achievements
      const newAchievements = await checkAchievements(user.uid);
      if (newAchievements.length > 0) {
        logger.log(`🏆 Unlocked ${newAchievements.length} achievements!`);
      }

      // 🎊 Check if user leveled up (include streak bonus XP)
      const totalXPEarned = newXP + streakBonusXP;
      const oldLevel = calculateLevel(currentXP).level;
      const { level: newLevel } = calculateLevel(totalXPEarned);
      const leveledUp = newLevel > oldLevel;

      if (leveledUp) {
        logger.log(`🎊 LEVEL UP! ${oldLevel} → ${newLevel}`);
        gamificationSounds.levelUp();
        gamificationHaptics.levelUp();
      }

      // 📦 Check for mystery box milestones
      const userDocForStats = await firestore().collection('users').doc(user.uid).get();
      const totalCheckIns = userDocForStats.data()?.totalCheckIns || 0;
      const perfectDays = userDocForStats.data()?.perfectDays || 0;
      const mysteryBox = await checkMysteryBoxMilestones(user.uid, totalCheckIns, streak, perfectDays);
      if (mysteryBox) {
        logger.log(`📦 Mystery box earned: ${mysteryBox.rarity}`);
        setEarnedBox(mysteryBox);
      }

      // 📋 Update mission progress
      const missionAction = completedTasks === tasks.length ? 'perfect_checkin' : 'complete_checkin';
      const { completedMissions } = await updateMissionProgress(user.uid, missionAction as any);
      if (completedTasks === tasks.length) {
        await updateMissionProgress(user.uid, 'complete_all_tasks');
      }
      if (completedMissions.length > 0) {
        logger.log(`📋 Missions completed: ${completedMissions.map(m => m.title).join(', ')}`);
      }

      // ⚔️ Update challenge progress
      updateChallengeProgress(user.uid, 'check_ins', 1).catch(() => {});
      updateChallengeProgress(user.uid, 'xp_earned', xpEarned).catch(() => {});
      updateChallengeProgress(user.uid, 'streak', streak).catch(() => {});
      if (completedTasks === tasks.length) {
        updateChallengeProgress(user.uid, 'perfect_days', 1).catch(() => {});
      }

      // 🔔 Refresh notifications + learn check-in time pattern
      notifyCheckInComplete(user.uid).catch(err => logger.log('Notification refresh failed:', err));

      // 🏆 Update league weekly XP
      addWeeklyXP(user.uid, xpEarned).catch(err => logger.log('League XP update failed:', err));

      // 👥 Post activity for friends feed
      if (completedTasks === tasks.length) {
        postActivity(user.uid, 'perfect_day', 'completou todas as tarefas! 💯').catch(() => {});
      }
      if (streak >= 7 && streak % 7 === 0) {
        postActivity(user.uid, 'streak', `alcancou ${streak} dias de sequencia! 🔥`).catch(() => {});
      }
      if (leveledUp) {
        postActivity(user.uid, 'level_up', `subiu para o nivel ${newLevel}! ⭐`).catch(() => {});
      }

      // 🔊 Check-in complete sound + haptic
      gamificationSounds.checkInComplete();
      gamificationHaptics.checkInComplete();

      // 🔥 Calcular streaks individuais de cada tarefa (DEPOIS de salvar check-in)
      logger.log('📊 Calculando streaks individuais das tarefas...');
      const newTaskStreaks: Record<string, number> = {};
      
      for (const response of allResponses) {
        if (response.completed) {
          // Calcular streak apenas para tarefas completadas (agora o check-in de hoje já está salvo)
          const taskStreak = await calculateTaskStreak(response.taskId);
          newTaskStreaks[response.taskId] = taskStreak;
          logger.log(`🔥 [${response.taskId}] Streak calculado: ${taskStreak} dias`);
        } else {
          // Se não completou hoje, streak é quebrado (0)
          newTaskStreaks[response.taskId] = 0;
          logger.log(`❌ [${response.taskId}] Streak quebrado (não completou hoje)`);
        }
      }
      
      logger.log('📊 Todos os streaks calculados:', newTaskStreaks);
      
      // Atualizar estado local
      setTaskStreaks(newTaskStreaks);
      
      // Salvar streak geral e streaks individuais no Firestore
      await firestore()
        .collection('users')
        .doc(user.uid)
        .update({
          currentStreak: streak,
          longestStreak: firestore.FieldValue.increment(0), // Inicializa se não existir
          taskStreaks: newTaskStreaks, // Salvar todos os streaks das tarefas
        });
      
      // Atualizar longest streak se necessário
      const userDoc = await firestore()
        .collection('users')
        .doc(user.uid)
        .get();
      
      const longestStreak = userDoc.data()?.longestStreak || 0;
      if (streak > longestStreak) {
        await firestore()
          .collection('users')
          .doc(user.uid)
          .update({
            longestStreak: streak,
          });
        logger.log(`🏆 Novo recorde de streak geral: ${streak} dias!`);
      }

      logger.log('✅ Todos os dados salvos com sucesso!');

      // 🎁 NOVO: Prepare and show reward summary (use multiplied coin values)
      const displayCoinRewards = eventCoinMult > 1
        ? coinRewards.map(r => ({ ...r, amount: Math.round(r.amount * eventCoinMult) }))
        : coinRewards;
      setRewardData({
        xpEarned,
        coinRewards: displayCoinRewards,
        newAchievements,
        leveledUp,
        newLevel: leveledUp ? newLevel : undefined,
        streakReached: streak >= 3 ? streak : undefined,
      });

      // Show reward summary modal
      setShowRewardSummary(true);
    } catch (error) {
      logger.error('❌ Erro ao salvar check-in:', error);

      // Try to queue critical data offline instead of discarding
      try {
        const user = auth().currentUser;
        if (user) {
          const today = new Date().toISOString().split('T')[0];
          const tasksRecord = allResponses.reduce((acc, r) => {
            acc[r.taskId] = r.completed;
            return acc;
          }, {} as Record<string, boolean>);
          const completedCount = Object.values(tasksRecord).filter(Boolean).length;

          await enqueue({
            collection: `users/${user.uid}/checkIns`,
            docId: today,
            type: 'set',
            data: {
              date: today,
              tasks: tasksRecord,
              totalTasks: tasks.length,
              completedTasks: completedCount,
              xpEarned: completedCount * 10,
              isPartial: false,
              timestamp: new Date().toISOString(),
            },
          });

          await enqueue({
            collection: 'users',
            docId: user.uid,
            type: 'update',
            data: {
              lastCheckIn: new Date().toISOString(),
              totalCheckIns: { _type: 'increment', _value: 1 },
            },
          });

          Alert.alert(
            'Salvo offline',
            'Seu check-in foi salvo localmente e será enviado quando a conexão voltar.',
            [{ text: 'OK' }]
          );
        }
      } catch {
        Alert.alert(
          'Erro ao salvar',
          'Não foi possível salvar seu check-in. Verifique sua conexão e tente novamente.',
          [{ text: 'OK' }]
        );
      }
    }
  };

  const handleFinish = () => {
    onComplete();
  };

  const handleRewardSummaryClose = () => {
    setShowRewardSummary(false);
    // If a mystery box was earned, show it before completing
    if (earnedBox) {
      setTimeout(() => setShowMysteryBox(true), 400);
    } else {
      setTimeout(() => onComplete(), 300);
    }
  };

  const handleMysteryBoxClose = () => {
    setShowMysteryBox(false);
    setEarnedBox(null);
    setTimeout(() => onComplete(), 300);
  };

  const message = getCurrentMessage();
  const progress = currentIndex >= 0 ? ((currentIndex + 1) / tasks.length) * 100 : 0;

  // Calcular horas restantes do dia
  const now = new Date();
  const endOfDay = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59);
  const hoursLeft = Math.ceil((endOfDay.getTime() - now.getTime()) / (1000 * 60 * 60));

  return (
    <View style={[styles.container, { paddingTop: insets.top, paddingBottom: insets.bottom }]}>
      {/* Gradient Background */}
      <LinearGradient
        colors={[colors.backgroundGradientStart, colors.backgroundGradientEnd]}
        style={StyleSheet.absoluteFill}
      />

      {/* Decorative background circles */}
      <View style={[styles.decoCircle1, { backgroundColor: colors.primary + '15' }]} />
      <View style={[styles.decoCircle2, { backgroundColor: colors.achievement + '10' }]} />

      {/* Barra de progresso */}
      {currentIndex >= 0 && !isFinished && (
        <View style={styles.progressBarContainer}>
          <View style={[styles.progressBarBg, { backgroundColor: colors.glass.background, borderColor: colors.glass.border }]}>
            <LinearGradient
              colors={gradients.primary.colors as [string, string]}
              start={gradients.primary.start}
              end={gradients.primary.end}
              style={[styles.progressBarFill, { width: `${progress}%` }]}
            />
          </View>
          <View style={styles.stepRow}>
            <SparkleIcon size={16} />
            <Text style={[styles.progressText, { color: colors.textSecondary }]}>
              Pergunta <Text style={{ fontWeight: '800', color: colors.primary }}>{currentIndex + 1}</Text> de {tasks.length}
            </Text>
          </View>
        </View>
      )}

      {/* Foca com GIFs animados */}
      <View style={styles.coachContainer}>
        <ExpoImage
          source={getCoachImage()}
          style={styles.coachImage}
          contentFit="contain"
        />

        {/* Feedback positivo flutuante */}
        {showFeedback && (
          <View style={[styles.feedbackBadge, { backgroundColor: colors.success }]}>
            <Text style={styles.feedbackText}>{feedbackMessage}</Text>
          </View>
        )}

        {/* 🔥 Combo badge */}
        {showCombo && comboMessage && (
          <View style={[styles.comboBadge, { backgroundColor: colors.streak }]}>
            <FlameIcon size={18} />
            <Text style={styles.comboText}>{comboMessage}</Text>
          </View>
        )}
      </View>

      {/* ⏱️ ADHD Time Warning */}
      {showTimeWarning && !isFinished && (
        <TouchableOpacity
          style={[styles.timeWarning, { backgroundColor: colors.streak + '20', borderColor: colors.streak + '50' }]}
          onPress={() => setShowTimeWarning(false)}
          activeOpacity={0.7}
        >
          <FlameIcon size={18} />
          <Text style={[styles.timeWarningText, { color: colors.streak }]}>
            {elapsedMinutes} min — Voce ta indo bem! Sem pressa.
          </Text>
          <CloseIcon size={16} color={colors.streak} />
        </TouchableOpacity>
      )}

      {/* Balão de fala */}
      <RNAnimated.View style={[styles.speechBubbleContainer, { opacity: fadeAnim }]}>
        <View style={[styles.speechBubble, { backgroundColor: colors.glass.backgroundStrong, borderColor: colors.primary + '30' }]}>
          {/* Split task question into styled parts */}
          {currentIndex >= 0 && !isFinished && tasks[currentIndex] ? (
            <View style={styles.questionTextContainer}>
              <Text style={[styles.questionLabel, { color: colors.textSecondary }]}>Voce fez:</Text>
              <Text style={[styles.taskNameText, { color: colors.primary }]}>{tasks[currentIndex].title}?</Text>
              {taskStreaks[tasks[currentIndex]?.id] > 0 && (
                <View style={styles.taskStreakRow}>
                  <FlameIcon size={16} />
                  <Text style={[styles.taskStreakText, { color: colors.streak }]}>
                    {taskStreaks[tasks[currentIndex].id]} dias seguidos!
                  </Text>
                </View>
              )}
            </View>
          ) : (
            <Text style={[styles.messageText, { color: colors.text }]}>{message?.text || ''}</Text>
          )}

          {message?.xpGained !== undefined && message.xpGained !== null && (
            <LinearGradient
              colors={gradients.primary.colors as [string, string]}
              start={gradients.primary.start}
              end={gradients.primary.end}
              style={styles.xpBadge}
            >
              <Text style={styles.xpText}>+{message.xpGained} XP</Text>
            </LinearGradient>
          )}

          {/* Mensagem de Streak */}
          {isFinished && streakMessage && (
            <LinearGradient
              colors={gradients.streak.colors as [string, string]}
              start={gradients.streak.start}
              end={gradients.streak.end}
              style={styles.streakBadge}
            >
              <FlameIcon size={24} />
              <Text style={styles.streakText}>{streakMessage}</Text>
            </LinearGradient>
          )}
        </View>
        <View style={[styles.speechTail, { borderTopColor: colors.glass.backgroundStrong }]} />
      </RNAnimated.View>

      {/* Botões - Glass Panel */}
      <GlassCard intensity="light" style={styles.buttonPanel} noPadding>
        <View style={styles.buttonPanelContent}>
          {isFinished ? (
            <Animated.View style={finishButtonAnimStyle}>
              <TouchableOpacity
                onPress={handleFinish}
                onPressIn={() => { finishButtonScale.value = withSpring(0.95, { damping: 15 }); }}
                onPressOut={() => { finishButtonScale.value = withSpring(1, { damping: 15 }); }}
                activeOpacity={0.9}
              >
                <LinearGradient
                  colors={gradients.premium.colors as [string, string]}
                  start={gradients.premium.start}
                  end={gradients.premium.end}
                  style={[styles.startButton, { shadowColor: colors.achievement, borderColor: colors.achievement + '40' }]}
                >
                  <View style={styles.buttonContent}>
                    <PartyIcon size={24} color="#FFFFFF" />
                    <Text style={styles.startButtonText}>Finalizar</Text>
                  </View>
                </LinearGradient>
              </TouchableOpacity>
            </Animated.View>
          ) : currentIndex === -1 ? (
            <Animated.View style={startButtonAnimStyle}>
              <TouchableOpacity
                onPress={handleYes}
                onPressIn={() => { startButtonScale.value = withSpring(0.95, { damping: 15 }); }}
                onPressOut={() => { startButtonScale.value = withSpring(1, { damping: 15 }); }}
                activeOpacity={0.9}
              >
                <LinearGradient
                  colors={gradients.primary.colors as [string, string]}
                  start={gradients.primary.start}
                  end={gradients.primary.end}
                  style={[styles.startButton, { shadowColor: colors.primary, borderColor: colors.primary + '40' }]}
                >
                  <View style={styles.buttonContent}>
                    <SparkleIcon size={24} />
                    <Text style={styles.startButtonText}>Vamos la!</Text>
                  </View>
                </LinearGradient>
              </TouchableOpacity>
            </Animated.View>
          ) : (
            <View style={styles.responseButtons}>
              <Animated.View style={[noButtonAnimStyle, { flex: 1 }]}>
                <TouchableOpacity
                  onPress={handleNo}
                  onPressIn={() => { noButtonScale.value = withSpring(0.95, { damping: 15 }); }}
                  onPressOut={() => { noButtonScale.value = withSpring(1, { damping: 15 }); }}
                  disabled={isProcessing}
                  activeOpacity={0.9}
                  style={[isProcessing && styles.buttonDisabled]}
                >
                  <LinearGradient
                    colors={gradients.error.colors as [string, string]}
                    start={gradients.error.start}
                    end={gradients.error.end}
                    style={[styles.noButton, { shadowColor: colors.error, borderColor: colors.error + '40' }]}
                  >
                    <View style={styles.buttonContent}>
                      <CloseIcon size={24} color="#fff" />
                      <Text style={styles.noButtonText}>Nao</Text>
                    </View>
                  </LinearGradient>
                </TouchableOpacity>
              </Animated.View>
              <Animated.View style={[yesButtonAnimStyle, { flex: 1 }]}>
                <TouchableOpacity
                  onPress={handleYes}
                  onPressIn={() => { yesButtonScale.value = withSpring(0.95, { damping: 15 }); }}
                  onPressOut={() => { yesButtonScale.value = withSpring(1, { damping: 15 }); }}
                  disabled={isProcessing}
                  activeOpacity={0.9}
                  style={[isProcessing && styles.buttonDisabled]}
                >
                  <LinearGradient
                    colors={gradients.success.colors as [string, string]}
                    start={gradients.success.start}
                    end={gradients.success.end}
                    style={[styles.yesButton, { shadowColor: colors.success, borderColor: colors.success + '40' }]}
                  >
                    <View style={styles.buttonContent}>
                      <CheckIcon size={28} color="#fff" />
                      <Text style={styles.yesButtonText}>Sim</Text>
                    </View>
                  </LinearGradient>
                </TouchableOpacity>
              </Animated.View>
            </View>
          )}
        </View>
      </GlassCard>

      {/* Mensagem de encorajamento variada */}
      {currentIndex >= 0 && !isFinished && (
        <Text style={[styles.encouragementText, { color: colors.textSecondary }]}>
          {getEncouragementResponse(hoursLeft)}
        </Text>
      )}

      {/* Reward Summary Modal */}
      <RewardSummary
        visible={showRewardSummary}
        onClose={handleRewardSummaryClose}
        xpEarned={rewardData.xpEarned}
        coinRewards={rewardData.coinRewards}
        newAchievements={rewardData.newAchievements}
        leveledUp={rewardData.leveledUp}
        newLevel={rewardData.newLevel}
        streakReached={rewardData.streakReached}
        currentStreak={currentStreak}
      />

      {/* Mystery Box Modal (shown after reward summary if box was earned) */}
      <MysteryBoxModal
        visible={showMysteryBox}
        box={earnedBox}
        userId={auth().currentUser?.uid || ''}
        onClose={handleMysteryBoxClose}
      />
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

  // Progress bar
  progressBarContainer: {
    paddingHorizontal: 20,
    paddingVertical: 16,
  },
  progressBarBg: {
    height: 14,
    borderRadius: 7,
    overflow: 'hidden',
    borderWidth: 1,
  },
  progressBarFill: {
    height: '100%',
    borderRadius: 7,
  },
  stepRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    marginTop: 10,
  },
  progressText: {
    fontSize: 14,
    fontWeight: '600',
  },

  // Coach
  coachContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 20,
  },
  coachImage: {
    width: width * 0.5,
    height: width * 0.5,
    maxWidth: 250,
    maxHeight: 250,
  },

  // Speech bubble
  speechBubbleContainer: {
    paddingHorizontal: 20,
    marginBottom: 20,
    alignItems: 'center',
  },
  speechBubble: {
    borderRadius: 24,
    padding: 24,
    minHeight: 100,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1.5,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 12,
    elevation: 6,
  },
  speechTail: {
    width: 0,
    height: 0,
    backgroundColor: 'transparent',
    borderStyle: 'solid',
    borderLeftWidth: 15,
    borderRightWidth: 15,
    borderTopWidth: 15,
    borderLeftColor: 'transparent',
    borderRightColor: 'transparent',
    marginTop: -1,
  },
  questionTextContainer: {
    alignItems: 'center',
    gap: 4,
  },
  questionLabel: {
    fontSize: 16,
    fontWeight: '500',
  },
  taskNameText: {
    fontSize: 22,
    fontWeight: '800',
    textAlign: 'center',
    lineHeight: 30,
  },
  taskStreakRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: 8,
  },
  taskStreakText: {
    fontSize: 14,
    fontWeight: '700',
  },
  messageText: {
    fontSize: 20,
    textAlign: 'center',
    fontWeight: '600',
    lineHeight: 28,
  },
  xpBadge: {
    marginTop: 12,
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 20,
  },
  xpText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '700',
  },
  streakBadge: {
    marginTop: 16,
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 25,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  streakText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '700',
    textAlign: 'center',
    flex: 1,
  },

  // Button panel
  buttonPanel: {
    marginHorizontal: 12,
    marginBottom: 8,
  },
  buttonPanelContent: {
    padding: 16,
  },

  // Buttons
  startButton: {
    borderRadius: 24,
    paddingVertical: 22,
    alignItems: 'center',
    borderWidth: 1.5,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.5,
    shadowRadius: 20,
    elevation: 8,
  },
  startButtonText: {
    color: '#fff',
    fontSize: 22,
    fontWeight: '800',
  },
  responseButtons: {
    flexDirection: 'row',
    gap: 12,
  },
  yesButton: {
    borderRadius: 20,
    paddingVertical: 20,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.4,
    shadowRadius: 16,
    elevation: 6,
  },
  buttonContent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  yesButtonText: {
    color: '#fff',
    fontSize: 22,
    fontWeight: '800',
  },
  noButton: {
    borderRadius: 20,
    paddingVertical: 20,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.4,
    shadowRadius: 16,
    elevation: 6,
  },
  noButtonText: {
    color: '#fff',
    fontSize: 22,
    fontWeight: '800',
  },
  encouragementText: {
    textAlign: 'center',
    fontSize: 14,
    paddingHorizontal: 20,
    paddingBottom: 12,
  },
  buttonDisabled: {
    opacity: 0.5,
  },
  timeWarning: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginHorizontal: 20,
    marginBottom: 10,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 16,
    borderWidth: 1,
  },
  timeWarningText: {
    flex: 1,
    fontSize: 13,
    fontWeight: '600',
  },
  feedbackBadge: {
    position: 'absolute',
    top: 20,
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 6,
  },
  feedbackText: {
    color: '#fff',
    fontSize: 18,
    fontWeight: '700',
  },
  comboBadge: {
    position: 'absolute',
    bottom: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 18,
    paddingVertical: 8,
    borderRadius: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.3,
    shadowRadius: 6,
    elevation: 5,
  },
  comboText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '800',
  },
});
