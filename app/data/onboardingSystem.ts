// Sistema de Onboarding Completo para o Focae
import { getData, setData } from '../dataManager';
import { TaskChecklistItem } from '../types/checkin';
import logger from '../utils/logger';

export interface OnboardingStep {
  id: string;
  type: 'welcome' | 'tutorial' | 'setup' | 'reward' | 'task_selection' | 'gamification';
  title: string;
  description: string;
  icon?: any;
  stepIcon?: 'seal' | 'user' | 'check' | 'bell' | 'party' | 'sparkle'; // SVG icon for the step title
  screen?: string; // Screen to navigate to
  action?: string; // Action to perform
  completed: boolean;
  skippable: boolean;
  xpReward?: number;
  tasks?: TaskChecklistItem[]; // Para o step de seleção de tarefas
}

export interface OnboardingState {
  isFirstTime: boolean;
  currentStep: number;
  completedSteps: string[];
  skippedSteps: string[];
  selectedTasks?: string[]; // IDs das tarefas selecionadas
  startedAt?: string;
  completedAt?: string;
  totalSteps: number;
}

// Tarefas disponíveis para o checklist de onboarding
export const availableTasks: TaskChecklistItem[] = [
  // Rotina & Saúde
  { id: 'gym', title: 'Ir à academia', category: 'gym', icon: 'alongamento', checked: false, isCustom: false },
  { id: 'morning_routine', title: 'Fazer rotina matinal', category: 'health', icon: 'sleepTime', checked: false, isCustom: false },
  { id: 'drink_water', title: 'Beber água', category: 'health', icon: 'agua', checked: false, isCustom: false },
  { id: 'exercise', title: 'Praticar exercícios', category: 'gym', icon: 'correndo', checked: false, isCustom: false },
  { id: 'meditation', title: 'Meditar', category: 'health', icon: 'meditacao', checked: false, isCustom: false },
  
  // Tarefas Domésticas
  { id: 'supermarket', title: 'Fazer compras', category: 'supermarket', icon: 'compras', checked: false, isCustom: false },
  { id: 'clean_house', title: 'Limpar a casa', category: 'health', icon: 'arrumandoArmario', checked: false, isCustom: false },
  { id: 'organize_room', title: 'Organizar o quarto', category: 'health', icon: 'cama', checked: false, isCustom: false },
  { id: 'cook', title: 'Cozinhar', category: 'health', icon: 'refeicao', checked: false, isCustom: false },
  
  // Trabalho & Estudo
  { id: 'work_tasks', title: 'Trabalhar nas tarefas', category: 'work', icon: 'mesaEstudo', checked: false, isCustom: false },
  { id: 'study', title: 'Estudar', category: 'study', icon: 'estudando', checked: false, isCustom: false },
  { id: 'reading', title: 'Ler', category: 'reading', icon: 'livro', checked: false, isCustom: false },
  { id: 'projects', title: 'Trabalhar em projetos', category: 'work', icon: 'notebook', checked: false, isCustom: false },
  
  // Lazer & Social
  { id: 'hobby', title: 'Praticar hobby', category: 'social', icon: 'serie', checked: false, isCustom: false },
  { id: 'socialize', title: 'Socializar com amigos', category: 'social', icon: 'comunidade', checked: false, isCustom: false },
  { id: 'family_time', title: 'Tempo com a família', category: 'social', icon: 'familia', checked: false, isCustom: false },
  
  // Desenvolvimento Pessoal
  { id: 'learn_new', title: 'Aprender algo novo', category: 'study', icon: 'brain', checked: false, isCustom: false },
  { id: 'journaling', title: 'Escrever no diário', category: 'health', icon: 'agenda', checked: false, isCustom: false },

  // === Novas tarefas ===

  // Saude & Bem-estar
  { id: 'shower', title: 'Tomar banho', category: 'health', icon: 'banho', checked: false, isCustom: false },
  { id: 'brush_teeth', title: 'Escovar os dentes', category: 'health', icon: 'escova', checked: false, isCustom: false },
  { id: 'supplements', title: 'Tomar suplementos', category: 'health', icon: 'suplementos', checked: false, isCustom: false },
  { id: 'doctor', title: 'Ir ao medico', category: 'health', icon: 'medico', checked: false, isCustom: false },
  { id: 'rest', title: 'Descansar', category: 'health', icon: 'descansando', checked: false, isCustom: false },
  { id: 'sleep_early', title: 'Dormir cedo', category: 'health', icon: 'olhosFechados', checked: false, isCustom: false },
  { id: 'dancing', title: 'Dancar', category: 'gym', icon: 'dancando', checked: false, isCustom: false },

  // Casa & Compras
  { id: 'laundry', title: 'Lavar roupas', category: 'supermarket', icon: 'cesto', checked: false, isCustom: false },
  { id: 'trash', title: 'Tirar o lixo', category: 'supermarket', icon: 'lixo', checked: false, isCustom: false },
  { id: 'fridge', title: 'Organizar a geladeira', category: 'supermarket', icon: 'geladeira', checked: false, isCustom: false },
  { id: 'cook_meal', title: 'Preparar refeicao', category: 'supermarket', icon: 'horaDeComer', checked: false, isCustom: false },
  { id: 'vegetables', title: 'Comer verduras', category: 'supermarket', icon: 'verdura', checked: false, isCustom: false },
  { id: 'recipes', title: 'Testar receita nova', category: 'supermarket', icon: 'receitas', checked: false, isCustom: false },
  { id: 'set_table', title: 'Arrumar a mesa', category: 'supermarket', icon: 'talheres', checked: false, isCustom: false },
  { id: 'clothes', title: 'Organizar roupas', category: 'supermarket', icon: 'roupas', checked: false, isCustom: false },

  // Trabalho & Estudo
  { id: 'calendar_plan', title: 'Planejar o dia', category: 'work', icon: 'calendario', checked: false, isCustom: false },
  { id: 'backpack', title: 'Preparar a mochila', category: 'study', icon: 'mochila', checked: false, isCustom: false },
  { id: 'task_list', title: 'Fazer lista de tarefas', category: 'work', icon: 'tarefas', checked: false, isCustom: false },
  { id: 'pomodoro_timer', title: 'Usar o temporizador', category: 'work', icon: 'temporizador', checked: false, isCustom: false },
  { id: 'news', title: 'Ler noticias', category: 'reading', icon: 'noticia', checked: false, isCustom: false },

  // Social & Lazer
  { id: 'pets', title: 'Cuidar dos animais', category: 'social', icon: 'animais', checked: false, isCustom: false },
  { id: 'events', title: 'Ir a eventos', category: 'social', icon: 'eventos', checked: false, isCustom: false },
  { id: 'messages', title: 'Responder mensagens', category: 'social', icon: 'mensagem', checked: false, isCustom: false },
  { id: 'music', title: 'Ouvir musica', category: 'social', icon: 'musica', checked: false, isCustom: false },
  { id: 'painting', title: 'Fazer arte/pintura', category: 'social', icon: 'pintura', checked: false, isCustom: false },
];

// Definição completa do fluxo de onboarding NOVO
export const onboardingSteps: OnboardingStep[] = [
  // === ETAPA 1: BOAS-VINDAS ===
  {
    id: 'welcome_intro',
    type: 'welcome',
    title: 'Bem-vindo(a) ao FocaÊ!',
    description: 'Vou te ajudar a manter o foco nas suas tarefas diárias com conversas divertidas e muito incentivo!',
    icon: require('@/assets/images/foca.png'),
    stepIcon: 'seal',
    completed: false,
    skippable: false
  },
  {
    id: 'user_setup',
    type: 'setup',
    title: 'Como você se chama?',
    description: 'Quero te conhecer melhor! Como posso te chamar?',
    action: 'setup_profile',
    stepIcon: 'user',
    completed: false,
    skippable: false,
  },

  // === ETAPA 2: SELEÇÃO DE TAREFAS ===
  {
    id: 'task_selection',
    type: 'task_selection',
    title: 'Quais tarefas você costuma fazer?',
    description: 'Marque todas as atividades que fazem parte da sua rotina. Vou te perguntar sobre elas todos os dias!',
    action: 'select_tasks',
    stepIcon: 'check',
    completed: false,
    skippable: false,
    tasks: availableTasks
  },

  // === ETAPA 3: GAMIFICAÇÃO ===
  {
    id: 'gamification_intro',
    type: 'gamification',
    title: 'Seu sistema de recompensas!',
    description: 'Cada check-in te da moedas, XP e mantem sua sequencia. Complete todas as tarefas para ganhar bonus!',
    stepIcon: 'sparkle',
    completed: false,
    skippable: true,
    xpReward: 10,
  },

  // === ETAPA 3.5: TUTORIAL INTERATIVO ===
  {
    id: 'interactive_tutorial',
    type: 'tutorial',
    title: 'Vamos praticar!',
    description: 'Veja como funciona o check-in. Toque em Sim ou Nao para responder — simples assim!',
    stepIcon: 'seal',
    completed: false,
    skippable: true,
    xpReward: 10,
  },

  // === ETAPA 4: CONFIGURAÇÃO FINAL ===
  {
    id: 'notification_time',
    type: 'setup',
    title: 'Quando eu devo te lembrar?',
    description: 'Escolha o melhor horário para fazermos nosso check-in diário',
    screen: '/(tabs)/config-notificacoes',
    action: 'setup_notification_time',
    stepIcon: 'bell',
    completed: false,
    skippable: true,
  },
  
  {
    id: 'onboarding_complete',
    type: 'reward',
    title: 'Tudo pronto!',
    description: 'Agora é só clicar em Play todos os dias e vamos conversar sobre suas tarefas!',
    stepIcon: 'party',
    completed: false,
    skippable: false,
    xpReward: 50
  },
];

export class OnboardingManager {
  private static instance: OnboardingManager;
  private state: OnboardingState;
  private initialized: boolean = false;

  constructor() {
    this.state = {
      isFirstTime: true,
      currentStep: 0,
      completedSteps: [],
      skippedSteps: [],
      totalSteps: onboardingSteps.length
    };
  }

  static getInstance(): OnboardingManager {
    if (!OnboardingManager.instance) {
      OnboardingManager.instance = new OnboardingManager();
    }
    return OnboardingManager.instance;
  }

  async initializeOnboarding(): Promise<OnboardingState> {
    logger.log('🎓 OnboardingManager: Inicializando sistema...');
    
    // Se já foi inicializado, retornar estado atual
    if (this.initialized) {
      logger.log('🎓 OnboardingManager: Já inicializado, retornando estado:', this.state);
      return this.state;
    }

    // Carregar estado do onboarding do AsyncStorage
    try {
      logger.log('🎓 OnboardingManager: Carregando estado salvo...');
      const savedState = await getData('onboardingState');
      
      logger.log('🎓 OnboardingManager: Estado salvo encontrado:', savedState);
      
      if (savedState) {
        this.state = { ...this.state, ...savedState };
        logger.log('🎓 OnboardingManager: Estado carregado:', this.state);
      } else {
        logger.log('🎓 OnboardingManager: Primeiro acesso - inicializando novo estado');
        // Primeiro acesso - marcar como início do onboarding
        this.state.startedAt = new Date().toISOString();
        logger.log('🎓 OnboardingManager: Novo estado criado:', this.state);
        // Não salvar imediatamente para ser mais rápido
      }
      
      this.initialized = true;
    } catch (error) {
      logger.log('Error loading onboarding state:', error);
      this.initialized = true;
    }

    return this.state;
  }

  private saveTimeout: any = null;

  async saveState(): Promise<void> {
    // Debounce para evitar muitas salvadas consecutivas
    if (this.saveTimeout) {
      clearTimeout(this.saveTimeout);
    }
    
    this.saveTimeout = setTimeout(async () => {
      try {
        await setData('onboardingState', this.state);
      } catch (error) {
        logger.log('Error saving onboarding state:', error);
      }
    }, 500); // Aguardar 500ms antes de salvar
  }

  getCurrentStep(): OnboardingStep | null {
    logger.log('🎓 OnboardingManager: getCurrentStep chamado');
    logger.log('- currentStep:', this.state.currentStep);
    logger.log('- total steps:', onboardingSteps.length);
    
    if (this.state.currentStep >= onboardingSteps.length) {
      logger.log('🎓 OnboardingManager: Onboarding completo - retornando null');
      return null;
    }
    
    const step = onboardingSteps[this.state.currentStep];
    logger.log('🎓 OnboardingManager: Retornando step:', step);
    return step;
  }

  async completeStep(stepId: string): Promise<boolean> {
    const stepIndex = onboardingSteps.findIndex(step => step.id === stepId);
    if (stepIndex === -1) return false;

    const step = onboardingSteps[stepIndex];
    
    // Marcar como completo
    if (!this.state.completedSteps.includes(stepId)) {
      this.state.completedSteps.push(stepId);
      
      // Dar XP se houver recompensa
      if (step.xpReward) {
        await this.giveXPReward(step.xpReward);
      }
    }

    // Avançar para próximo passo
    if (stepIndex === this.state.currentStep) {
      this.state.currentStep++;
    }

    // Verificar se concluiu todo o onboarding
    if (this.state.currentStep >= onboardingSteps.length) {
      await this.completeOnboarding();
    }

    await this.saveState();
    return true;
  }

  async skipStep(stepId: string): Promise<boolean> {
    const step = onboardingSteps.find(s => s.id === stepId);
    if (!step || !step.skippable) return false;

    if (!this.state.skippedSteps.includes(stepId)) {
      this.state.skippedSteps.push(stepId);
    }

    // Avançar para próximo passo
    this.state.currentStep++;

    await this.saveState();
    return true;
  }

  private async giveXPReward(xp: number): Promise<void> {
    try {
      const { getData, setData } = await import('@/app/dataManager');
      const userData = await getData('user') || {};
      
      userData.points = (userData.points || 0) + xp;
      await setData('user', userData);

      // Disparar evento para atualizar UI
      if (typeof window !== 'undefined' && window.dispatchEvent) {
        window.dispatchEvent(new CustomEvent('xpGained', { detail: { xp } }));
      }
    } catch (error) {
      logger.log('Error giving XP reward:', error);
    }
  }

  private async completeOnboarding(): Promise<void> {
    this.state.isFirstTime = false;
    this.state.completedAt = new Date().toISOString();

    // Limpar cache para forçar nova verificação
    shouldShowCache = false;

    // Desbloquear conquista de onboarding
    // TODO: Implementar achievementManager futuramente
    // try {
    //   const { trackSpecialEvent } = await import('./achievementManager');
    //   await trackSpecialEvent('complete_onboarding');
    // } catch (error) {
    //   logger.log('Error tracking onboarding achievement:', error);
    // }

    // Disparar evento de conclusão
    if (typeof window !== 'undefined' && window.dispatchEvent) {
      window.dispatchEvent(new CustomEvent('onboardingCompleted'));
    }
  }

  getProgress(): number {
    return this.state.completedSteps.length / this.state.totalSteps;
  }

  getProgressPercentage(): number {
    return Math.round(this.getProgress() * 100);
  }

  isCompleted(): boolean {
    return !this.state.isFirstTime || this.state.currentStep >= onboardingSteps.length;
  }

  getState(): OnboardingState {
    return { ...this.state };
  }

  isStepCompleted(stepId: string): boolean {
    return this.state.completedSteps.includes(stepId);
  }

  reset(): void {
    this.state = {
      isFirstTime: true,
      currentStep: 0,
      completedSteps: [],
      skippedSteps: [],
      totalSteps: onboardingSteps.length
    };
  }

  // Métodos específicos para diferentes ações do onboarding
  async handleSetupProfile(displayName: string): Promise<void> {
    try {
      // Salvar nome no dataManager
      const { getData, setData } = await import('@/app/dataManager');
      const userData = await getData('user') || {};
      userData.displayName = displayName.trim();
      await setData('user', userData);

      // Atualizar auth do Firebase
      const { auth } = await import('@/app/firebaseConfig');
      if (auth().currentUser) {
        await auth().currentUser!.updateProfile({ displayName: displayName.trim() });
      }

      logger.log('Profile setup completed for:', displayName);
    } catch (error) {
      logger.error('Error in handleSetupProfile:', error);
    }
    
    // Marcar step como completo
    await this.completeStep('user_setup');
  }

  async handleFirstTaskCreation(): Promise<void> {
    // Lógica para primeira tarefa
    await this.completeStep('tasks_introduction');
  }

  // Novo: Método para salvar tarefas selecionadas no onboarding
  async handleTaskSelection(selectedTaskIds: string[]): Promise<void> {
    try {
      logger.log('🎓 OnboardingManager: Salvando tarefas selecionadas:', selectedTaskIds);
      
      // Salvar no estado do onboarding
      this.state.selectedTasks = selectedTaskIds;
      
      // Salvar no dataManager local
      const { setData, getData } = await import('@/app/dataManager');
      const userData = await getData('user') || {};
      userData.selectedTasks = selectedTaskIds;
      await setData('user', userData);

      // Salvar no Firestore
      const { auth } = await import('@/app/firebaseConfig');
      const firestore = (await import('@react-native-firebase/firestore')).default;
      const user = auth().currentUser;
      
      if (user) {
        await firestore()
          .collection('users')
          .doc(user.uid)
          .set({ 
            selectedTasks: selectedTaskIds,
            updatedAt: new Date()
          }, { merge: true });
        
        logger.log('🎓 OnboardingManager: Tarefas salvas no Firestore');
      }

      // Marcar step como completo
      await this.completeStep('task_selection');
      
      logger.log('🎓 OnboardingManager: Seleção de tarefas concluída');
    } catch (error) {
      logger.error('❌ Error in handleTaskSelection:', error);
      throw error;
    }
  }

  // Método para obter tarefas selecionadas
  getSelectedTasks(): string[] {
    return this.state.selectedTasks || [];
  }

  async handleFirstTaskCompletion(): Promise<void> {
    // Lógica para primeira conclusão
    await this.completeStep('complete_first_task');
  }

  async handleNotificationSetup(): Promise<void> {
    // Lógica para configuração de notificações
    await this.completeStep('setup_notifications');
  }

  async handleObjectiveSetup(): Promise<void> {
    // Completar step de objetivo - os dados já foram salvos na tela
    await this.completeStep('user_objective');
  }

  async handleReadingSetup(): Promise<void> {
    // Completar step de leitura - os dados já foram salvos na tela
    await this.completeStep('reading_habits');
  }

  async handleDailyGoalSetup(): Promise<void> {
    // Completar step de meta diária - os dados já foram salvos na tela
    await this.completeStep('daily_goal');
  }

  async handleGoalImport(): Promise<void> {
    // Completar step de importação - os dados já foram salvos na tela
    await this.completeStep('import_goals');
  }
}

// Funções helper para uso em componentes
export const getOnboardingManager = () => OnboardingManager.getInstance();

// Função para limpar cache quando onboarding é completado
export const clearOnboardingCache = () => {
  shouldShowCache = null;
};

export const checkOnboardingStep = async (stepId: string): Promise<boolean> => {
  const manager = getOnboardingManager();
  await manager.initializeOnboarding();
  return manager.isCompleted() || manager.isStepCompleted(stepId);
};

// Cache para evitar verificações repetidas
let shouldShowCache: boolean | null = null;

export const shouldShowOnboarding = async (): Promise<boolean> => {
  // Retornar do cache se disponível
  if (shouldShowCache !== null) {
    return shouldShowCache;
  }
  
  try {
    // Verificação rápida diretamente no storage
    const { getData } = await import('@/app/dataManager');
    const onboardingState = await getData('onboardingState');
    
    if (!onboardingState) {
      shouldShowCache = true;
      return true;
    }
    
    const needsOnboarding = onboardingState.isFirstTime === true;
    shouldShowCache = needsOnboarding;
    return needsOnboarding;
  } catch (error) {
    logger.log('Error checking onboarding status:', error);
    shouldShowCache = false;
    return false;
  }
};

// Cache para nome do usuário
let userNameCache: string | null = null;
let lastCacheTime: number = 0;
const CACHE_DURATION = 30000; // 30 segundos

// Funções helper para gerenciar nome do usuário
export const getUserDisplayName = async (): Promise<string> => {
  // Verificar cache primeiro
  const now = Date.now();
  if (userNameCache && (now - lastCacheTime) < CACHE_DURATION) {
    return userNameCache; // userNameCache nunca será null aqui devido à condição
  }

  try {
    // Tentar Firebase Auth primeiro (mais rápido)
    const { auth } = await import('@/app/firebaseConfig');
    if (auth().currentUser?.displayName) {
      userNameCache = auth().currentUser!.displayName!;
      lastCacheTime = now;
      return auth().currentUser!.displayName!;
    }

    // Se não encontrar, tentar buscar do dataManager
    const { getData } = await import('@/app/dataManager');
    const userData = await getData('user');
    
    if (userData?.displayName) {
      userNameCache = userData.displayName;
      lastCacheTime = now;
      return userData.displayName;
    }

    // Fallback para nome genérico
    userNameCache = 'Pessoa';
    lastCacheTime = now;
    return userNameCache;
  } catch (error) {
    logger.log('Error getting user display name:', error);
    // Retornar cache antigo se houver erro, senão fallback
    const fallbackName = userNameCache || 'Pessoa';
    userNameCache = fallbackName;
    lastCacheTime = now;
    return fallbackName;
  }
};

export const setUserDisplayName = async (displayName: string): Promise<boolean> => {
  try {
    const trimmedName = displayName.trim();
    if (!trimmedName) return false;

    // Salvar no dataManager
    const { getData, setData } = await import('@/app/dataManager');
    const userData = await getData('user') || {};
    userData.displayName = trimmedName;
    await setData('user', userData);

    // Atualizar Firebase Auth
    const { auth } = await import('@/app/firebaseConfig');
    if (auth().currentUser) {
      await auth().currentUser!.updateProfile({ displayName: trimmedName });
    }

    // Atualizar cache
    userNameCache = trimmedName;
    lastCacheTime = Date.now();

    return true;
  } catch (error) {
    logger.error('Error setting user display name:', error);
    return false;
  }
};