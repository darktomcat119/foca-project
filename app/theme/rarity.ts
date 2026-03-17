// Centralized rarity configuration used across skins, inventory, and achievements

export const RARITY_COLORS: Record<string, [string, string]> = {
  common:    ['#6B7280', '#9CA3AF'],
  rare:      ['#3B82F6', '#60A5FA'],
  epic:      ['#8B5CF6', '#A78BFA'],
  legendary: ['#F59E0B', '#FBBF24'],
};

export const RARITY_LABELS: Record<string, string> = {
  common: 'Comum',
  rare: 'Raro',
  epic: 'Epico',
  legendary: 'Lendario',
};

export const RARITY_EMOJIS: Record<string, string> = {
  common: '📦',
  rare: '🎁',
  epic: '💎',
  legendary: '👑',
};
