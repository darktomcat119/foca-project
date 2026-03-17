// Centralized task icon map — single source of truth for all task icon lookups.
// Used by: TaskChecklistOnboarding, CoachConversation, task-streaks,
//          pomodoro-task-selection, pomodoro-timer

export const taskIconMap: Record<string, any> = {
  // === Original 18 tasks ===
  alongamento: require('@/assets/images/tasks/alongamento.png'),
  sleepTime: require('@/assets/images/tasks/sleepTime.png'),
  agua: require('@/assets/images/tasks/agua.png'),
  correndo: require('@/assets/images/tasks/correndo.png'),
  meditacao: require('@/assets/images/tasks/meditacao.png'),
  compras: require('@/assets/images/tasks/compras.png'),
  arrumandoArmario: require('@/assets/images/tasks/arrumandoArmario.png'),
  cama: require('@/assets/images/tasks/cama.png'),
  refeicao: require('@/assets/images/tasks/refeicao.png'),
  mesaEstudo: require('@/assets/images/tasks/mesaEstudo.png'),
  estudando: require('@/assets/images/tasks/estudando.png'),
  livro: require('@/assets/images/tasks/livro.png'),
  notebook: require('@/assets/images/tasks/notebook.png'),
  serie: require('@/assets/images/tasks/serie.png'),
  comunidade: require('@/assets/images/tasks/comunidade.png'),
  familia: require('@/assets/images/tasks/familia.png'),
  brain: require('@/assets/images/brain.png'),
  agenda: require('@/assets/images/tasks/agenda.png'),

  // === New: Saude & Bem-estar ===
  banho: require('@/assets/images/tasks/banho.png'),
  escova: require('@/assets/images/tasks/escova.png'),
  suplementos: require('@/assets/images/tasks/suplementos.png'),
  medico: require('@/assets/images/tasks/medico.png'),
  descansando: require('@/assets/images/tasks/descansando.png'),
  olhosFechados: require('@/assets/images/tasks/olhosFechados.png'),
  dancando: require('@/assets/images/tasks/dancando.png'),

  // === New: Casa & Compras ===
  cesto: require('@/assets/images/tasks/cesto.png'),
  lixo: require('@/assets/images/tasks/lixo.png'),
  geladeira: require('@/assets/images/tasks/geladeira.png'),
  horaDeComer: require('@/assets/images/tasks/horaDeComer.png'),
  verdura: require('@/assets/images/tasks/verdura.png'),
  receitas: require('@/assets/images/tasks/receitas.png'),
  talheres: require('@/assets/images/tasks/talheres.png'),
  roupas: require('@/assets/images/tasks/roupas.png'),

  // === New: Trabalho & Estudo ===
  calendario: require('@/assets/images/tasks/calendario.png'),
  mochila: require('@/assets/images/tasks/mochila.png'),
  tarefas: require('@/assets/images/tasks/tarefas.png'),
  temporizador: require('@/assets/images/tasks/temporizador.png'),
  noticia: require('@/assets/images/tasks/noticia.png'),

  // === New: Social & Lazer ===
  animais: require('@/assets/images/tasks/animais.png'),
  eventos: require('@/assets/images/tasks/eventos.png'),
  mensagem: require('@/assets/images/tasks/mensagem.png'),
  musica: require('@/assets/images/tasks/musica.png'),
  pintura: require('@/assets/images/tasks/pintura.png'),
};

export const getTaskIconSource = (iconName: string, fallback?: any): any => {
  return taskIconMap[iconName] || fallback || require('@/assets/images/tasks/tarefas.png');
};
