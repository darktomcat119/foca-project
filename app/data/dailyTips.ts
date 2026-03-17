// Daily motivational tips and ADHD-friendly productivity facts
// Shown as a surprise card on the home screen, rotating daily

export interface DailyTip {
  emoji: string;
  title: string;
  text: string;
  category: 'motivation' | 'adhd' | 'productivity' | 'wellness' | 'fun';
}

export const dailyTips: DailyTip[] = [
  // Motivation
  { emoji: '🚀', title: 'Dica do dia', text: 'Progresso, nao perfeicao. Cada pequeno passo conta!', category: 'motivation' },
  { emoji: '💪', title: 'Voce sabia?', text: 'Pessoas que fazem check-in diario tem 42% mais chance de atingir metas.', category: 'motivation' },
  { emoji: '🌟', title: 'Motivacao', text: 'O segredo do sucesso e comecar antes de estar pronto.', category: 'motivation' },
  { emoji: '🎯', title: 'Foco!', text: 'Defina uma unica prioridade por dia. O resto e bonus!', category: 'motivation' },
  { emoji: '🏆', title: 'Campeao!', text: 'Voce ja esta aqui. Isso ja e uma vitoria!', category: 'motivation' },

  // ADHD Tips
  { emoji: '🧠', title: 'Dica TDAH', text: 'Tarefas de 2 minutos? Faca agora! Evite acumular coisas simples.', category: 'adhd' },
  { emoji: '⏰', title: 'Dica TDAH', text: 'Use timers curtos (15-25 min). Pausas sao parte do processo!', category: 'adhd' },
  { emoji: '📝', title: 'Dica TDAH', text: 'Escreva tudo. Sua memoria de trabalho agradece!', category: 'adhd' },
  { emoji: '🎧', title: 'Dica TDAH', text: 'Musica sem letra pode ajudar na concentracao. Tente!', category: 'adhd' },
  { emoji: '🔄', title: 'Dica TDAH', text: 'Dias ruins acontecem. Resete sem culpa e siga em frente!', category: 'adhd' },

  // Productivity
  { emoji: '📋', title: 'Produtividade', text: 'Comece pelo mais dificil quando sua energia esta alta.', category: 'productivity' },
  { emoji: '🎉', title: 'Produtividade', text: 'Celebre cada tarefa concluida. Seu cerebro ama recompensas!', category: 'productivity' },
  { emoji: '📱', title: 'Produtividade', text: 'Silencie notificacoes por 30 min. Foco total!', category: 'productivity' },
  { emoji: '✅', title: 'Produtividade', text: 'Tarefas menores = mais dopamina. Divida tarefas grandes!', category: 'productivity' },
  { emoji: '🗓️', title: 'Produtividade', text: 'Rotina e liberdade disfarçada. Confia no processo!', category: 'productivity' },

  // Wellness
  { emoji: '💧', title: 'Bem-estar', text: 'Ja bebeu agua hoje? Hidratacao melhora o foco em 20%!', category: 'wellness' },
  { emoji: '🌿', title: 'Bem-estar', text: '5 minutos de ar fresco podem resetar seu cerebro.', category: 'wellness' },
  { emoji: '😴', title: 'Bem-estar', text: 'Dormir bem e o hack de produtividade mais subestimado.', category: 'wellness' },
  { emoji: '🧘', title: 'Bem-estar', text: 'Respiracao 4-7-8: inspire 4s, segure 7s, expire 8s. Calma!', category: 'wellness' },
  { emoji: '☀️', title: 'Bem-estar', text: 'Luz natural pela manha ajuda a regular seu ritmo circadiano.', category: 'wellness' },

  // Fun facts
  { emoji: '🦭', title: 'Curiosidade', text: 'Focas podem dormir com metade do cerebro acordado!', category: 'fun' },
  { emoji: '🌊', title: 'Curiosidade', text: 'Focas podem mergulhar ate 500m de profundidade!', category: 'fun' },
  { emoji: '❄️', title: 'Curiosidade', text: 'Filhotes de foca dobram de peso em apenas 2 semanas!', category: 'fun' },
  { emoji: '🎮', title: 'Fun fact', text: 'Gamificacao ativa as mesmas areas do cerebro que jogos!', category: 'fun' },
  { emoji: '🔥', title: 'Fun fact', text: 'Streaks funcionam porque seu cerebro odeia perder progresso!', category: 'fun' },
];

/**
 * Get the daily tip based on current date.
 * Uses day-of-year as seed so everyone sees the same tip on the same day,
 * but it rotates through all tips over time.
 */
export const getDailyTip = (): DailyTip => {
  const now = new Date();
  const start = new Date(now.getFullYear(), 0, 0);
  const diff = now.getTime() - start.getTime();
  const dayOfYear = Math.floor(diff / (1000 * 60 * 60 * 24));
  return dailyTips[dayOfYear % dailyTips.length];
};
