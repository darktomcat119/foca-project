// Sistema de Mensagens para Check-in Diário

export interface CheckInMessageSet {
  greetings: string[];
  positiveResponses: string[];
  encouragementResponses: string[];
  completionMessages: {
    perfect: string[];      // 100%
    great: string[];        // 70-99%
    good: string[];         // 40-69%
    needsWork: string[];    // 0-39%
  };
  streakMessages: {
    newStreak: string[];
    maintaining: string[];
    milestone: Record<number, string[]>; // 3, 7, 14, 30 dias
  };
}

export const checkInMessages: CheckInMessageSet = {
  greetings: [
    'Oi, {name}! Tudo bem?\nVim fazer o check das atividades!',
    'E aí, {name}!\nPronto pra me contar como foi seu dia?',
    'Olá, {name}!\nVamos ver o que você conseguiu fazer hoje?',
    'Opa, {name}!\nHora do nosso check-in diário!',
    'Hey, {name}!\nBora ver suas conquistas de hoje?',
  ],

  positiveResponses: [
    'Isso aí!',
    'Mandou bem!',
    'Arrasou!',
    'Top demais!',
    'Isso mesmo!',
    'Perfeito!',
    'Show de bola!',
    'Excelente!',
    'Boa!',
    'Demais!',
  ],

  encouragementResponses: [
    'Tudo bem! Amanhã você consegue!',
    'Não tem problema! O importante é continuar tentando!',
    'Relaxa! Tem {hours}h até o fim do dia ainda!',
    'Sem stress! Cada dia é uma nova chance!',
    'Tranquilo! O progresso não precisa ser perfeito!',
    'Tá valendo! Amanhã é um novo dia!',
    'Beleza! O importante é não desistir!',
    'De boa! Todo mundo tem dias assim!',
  ],

  completionMessages: {
    perfect: [
      'PERFEITO!\nVocê completou TODAS as {total} tarefas!\nVocê é INCRÍVEL!',
      'UAU!\n100% completo!\nVocê é uma máquina!',
      'SENSACIONAL!\nTodas as {total} tarefas feitas!\nParabéns, campeão(ã)!',
      'QUE SHOW!\nMandou 100% hoje!\nIsso sim é dedicação!',
      'LENDÁRIO!\n{total} de {total}!\nNinguém te para!',
      'IMPECÁVEL!\nZero tarefas pendentes!\nVocê é inspiração!',
    ],
    great: [
      'Muito bem!\nVocê completou {completed} de {total} tarefas!\nIsso é {percentage}% de sucesso!',
      'Boa demais!\n{completed}/{total} tarefas concluídas!\nContinua assim!',
      'Arrasou!\n{percentage}% completo!\nVocê tá no caminho certo!',
      'Top!\n{completed} tarefas feitas!\nMais um dia produtivo!',
      'Quase perfeito!\n{percentage}% hoje!\nAmanhã fecha 100%!',
      'Mandou ver!\n{completed} tarefas no bolso!\nTá voando!',
    ],
    good: [
      'Boa!\nVocê fez {completed} de {total} tarefas.\n{percentage}% é progresso!',
      'Legal!\n{completed} tarefas concluídas!\nTodo dia conta!',
      'Beleza!\n{percentage}% completo!\nVamos continuar assim!',
      'Valeu!\nFez {completed} tarefas hoje!\nO importante é manter o ritmo!',
      'Firme!\n{completed} tarefas feitas!\nJá é uma vitória!',
      'Progresso!\n{percentage}% do dia concluído!\nCada passo importa!',
    ],
    needsWork: [
      'Tudo bem!\nVocê completou {completed} de {total} tarefas.\nAmanhã vai ser melhor!',
      'Sem problema!\nDias difíceis acontecem.\nO importante é não desistir!',
      'Relaxa!\n{completed} tarefas feitas.\nCada pequeno passo conta!',
      'Tranquilo!\nAmanhã é uma nova oportunidade!\nVocê consegue!',
      'De boa!\nHoje foi assim.\nAmanhã você volta com tudo!',
      'Tá valendo!\nVocê apareceu e isso já conta.\nForça!',
    ],
  },

  streakMessages: {
    newStreak: [
      'Primeiro dia de streak!\nVamos ver quantos dias você aguenta!',
      'Streak iniciado!\nContinue assim amanhã!',
    ],
    maintaining: [
      '{days} dias de streak!\nContinue firme!',
      'Streak de {days} dias!\nVocê tá voando!',
      '{days} dias seguidos!\nImparável!',
    ],
    milestone: {
      3: [
        '3 DIAS DE STREAK!\nVocê está criando um hábito!',
        'TERCEIRO DIA!\nA consistência tá vindo!',
      ],
      7: [
        '1 SEMANA DE STREAK!\nVocê é INCRÍVEL!',
        '7 DIAS SEGUIDOS!\nIsso é dedicação!',
      ],
      14: [
        '2 SEMANAS!\nVocê é uma LENDA!',
        '14 DIAS!\nStreak de diamante!',
      ],
      30: [
        '1 MÊS DE STREAK!\nVocê é IMBATÍVEL!',
        '30 DIAS!\nStreak épico!',
      ],
    },
  },
};

// 🔥 Combo messages - shown during consecutive SIMs
export const comboMessages: Record<number, string[]> = {
  2: ['2 seguidos! 🔥', 'Dupla! 🎯', 'Combo x2! 💪'],
  3: ['TRIPLO! 🔥🔥', '3 de 3! Tá voando!', 'Hat-trick! ⚽'],
  4: ['QUADRA! 🔥🔥🔥', 'Imparável!', '4 seguidos! 🚀'],
  5: ['PENTA! 🔥🔥🔥🔥', 'MONSTRO!', 'Perfeição pura! ⭐'],
};

// 🎯 Context-aware task reactions (by category)
export const taskReactions: Record<string, string[]> = {
  gym: ['Corpo em forma! 💪', 'Treino feito! 🏋️', 'Saude em dia!'],
  health: ['Cuidando de voce! 🩺', 'Saude primeiro! ❤️', 'Bem-estar! 🌿'],
  reading: ['Boa leitura! 📚', 'Mente afiada! 🧠', 'Conhecimento! 📖'],
  study: ['Estudos em dia! ✏️', 'Mente brilhante! 💡', 'Aprendendo! 🎓'],
  work: ['Produtivo! 💼', 'Trabalho feito! ✅', 'Mandou bem! 🖥️'],
  social: ['Conexoes importam! 👥', 'Tempo com pessoas! 🤝', 'Social! 💬'],
  supermarket: ['Despensa cheia! 🛒', 'Compras feitas! ✅', 'Organizado! 📋'],
  custom: ['Arrasou! ⭐', 'Feito! ✅', 'Mandou bem! 🎯'],
};

export const getComboMessage = (combo: number): string | null => {
  const messages = comboMessages[Math.min(combo, 5)];
  if (!messages) return null;
  return messages[Math.floor(Math.random() * messages.length)];
};

export const getTaskReaction = (category: string): string => {
  const messages = taskReactions[category] || taskReactions.custom;
  return messages[Math.floor(Math.random() * messages.length)];
};

// Funções helper para obter mensagens aleatórias
export const getRandomMessage = (messages: string[], context?: Record<string, any>): string => {
  const randomIndex = Math.floor(Math.random() * messages.length);
  let message = messages[randomIndex];

  // Substituir placeholders
  if (context) {
    Object.keys(context).forEach(key => {
      message = message.replace(new RegExp(`\\{${key}\\}`, 'g'), String(context[key]));
    });
  }

  return message;
};

export const getGreeting = (userName: string): string => {
  return getRandomMessage(checkInMessages.greetings, { name: userName });
};

export const getPositiveResponse = (): string => {
  return getRandomMessage(checkInMessages.positiveResponses);
};

export const getEncouragementResponse = (hoursLeft: number): string => {
  return getRandomMessage(checkInMessages.encouragementResponses, { hours: hoursLeft });
};

export const getCompletionMessage = (completed: number, total: number): string => {
  const percentage = Math.round((completed / total) * 100);

  let messageArray: string[];
  if (percentage === 100) {
    messageArray = checkInMessages.completionMessages.perfect;
  } else if (percentage >= 70) {
    messageArray = checkInMessages.completionMessages.great;
  } else if (percentage >= 40) {
    messageArray = checkInMessages.completionMessages.good;
  } else {
    messageArray = checkInMessages.completionMessages.needsWork;
  }

  return getRandomMessage(messageArray, { completed, total, percentage });
};

export const getStreakMessage = (days: number): string | null => {
  if (days === 1) {
    return getRandomMessage(checkInMessages.streakMessages.newStreak);
  }

  // Milestone messages
  const milestones = [30, 14, 7, 3]; // Check in descending order
  for (const milestone of milestones) {
    if (days === milestone) {
      return getRandomMessage(checkInMessages.streakMessages.milestone[milestone]);
    }
  }

  // Regular maintaining message
  if (days > 1) {
    return getRandomMessage(checkInMessages.streakMessages.maintaining, { days });
  }

  return null;
};
