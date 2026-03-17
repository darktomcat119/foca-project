/**
 * Tipos relacionados ao sistema de Check-in Diário
 */

export interface DailyTask {
  id: string;
  title: string;
  category: 'gym' | 'supermarket' | 'reading' | 'work' | 'study' | 'health' | 'social' | 'custom';
  icon?: string;
  isCustom: boolean;
  createdAt?: Date;
}

export interface TaskStreak {
  taskId: string;
  currentStreak: number;
  longestStreak: number;
  lastCompletedDate: string; // YYYY-MM-DD
  totalCompletions: number;
}

export interface TaskChecklistItem extends DailyTask {
  checked: boolean;
  streak?: number; // Streak atual desta tarefa específica
}

export interface CheckInResponse {
  taskId: string;
  completed: boolean;
  timestamp: Date;
}

export interface DailyCheckIn {
  date: string; // formato: YYYY-MM-DD
  tasks: Record<string, boolean>; // taskId -> completed
  totalTasks: number;
  completedTasks: number;
  xpEarned: number;
  timestamp: Date;
  duration?: number; // tempo em segundos
}

export interface CheckInStats {
  currentStreak: number;
  longestStreak: number;
  totalCheckIns: number;
  lastCheckInDate?: string;
  completionRate: number; // 0-100
}

export interface CoachMessage {
  type: 'greeting' | 'question' | 'positive' | 'negative' | 'finished';
  text: string;
  taskName?: string;
  xpGained?: number;
  hoursLeft?: number;
}

export interface CheckInSession {
  id: string;
  userId: string;
  tasks: DailyTask[];
  responses: CheckInResponse[];
  currentIndex: number;
  startedAt: Date;
  completedAt?: Date;
  isActive: boolean;
}
