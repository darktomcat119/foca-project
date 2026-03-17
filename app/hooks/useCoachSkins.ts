import { useEffect, useState } from 'react';
import { getData, setData } from '../dataManager';
import logger from '../utils/logger';

export interface CoachSkin {
  id: string;
  name: string;
  description: string;
  source: any;
  unlocked: boolean;
  requiredLevel?: number;
  price?: number; // Coin price to buy
  category: 'base' | 'mood' | 'achievement' | 'seasonal' | 'special';
  rarity: 'common' | 'rare' | 'epic' | 'legendary';
}

const defaultSkins: CoachSkin[] = [
  // BASE SKINS (unlocked by level)
  {
    id: 'default',
    name: 'Foca Padrao',
    description: 'A foca classica que te acompanha desde o inicio.',
    source: require('@/assets/images/foca.png'),
    unlocked: true,
    category: 'base',
    rarity: 'common',
  },
  {
    id: 'confident',
    name: 'Foca Confiante',
    description: 'Desbloqueada no nivel 5. Determinada e focada!',
    source: require('@/assets/images/confiante.png'),
    unlocked: false,
    requiredLevel: 5,
    category: 'base',
    rarity: 'common',
  },
  {
    id: 'running',
    name: 'Foca Correndo',
    description: 'Desbloqueada no nivel 10. Sempre em movimento!',
    source: require('@/assets/images/foca-correndo.png'),
    unlocked: false,
    requiredLevel: 10,
    category: 'base',
    rarity: 'rare',
  },
  {
    id: 'reading',
    name: 'Foca Lendo',
    description: 'Desbloqueada no nivel 15. Intelectual e curiosa!',
    source: require('@/assets/images/foca-livro.png'),
    unlocked: false,
    requiredLevel: 15,
    category: 'base',
    rarity: 'rare',
  },
  // MOOD SKINS (purchasable)
  {
    id: 'happy',
    name: 'Foca Feliz',
    description: 'Compre na loja de skins. Sempre sorridente!',
    source: require('@/assets/images/skins/skin-happy.gif'),
    unlocked: false,
    price: 30,
    category: 'mood',
    rarity: 'common',
  },
  {
    id: 'zen',
    name: 'Foca Zen',
    description: 'Paz interior e meditacao. Namaste!',
    source: require('@/assets/images/skins/skin-zen.gif'),
    unlocked: false,
    price: 50,
    category: 'mood',
    rarity: 'rare',
  },
  // ACHIEVEMENT SKINS (earned through milestones)
  {
    id: 'streak-30',
    name: 'Foca Flamejante',
    description: 'Alcance 30 dias de sequencia para desbloquear!',
    source: require('@/assets/images/skins/skin-flaming.gif'),
    unlocked: false,
    category: 'achievement',
    rarity: 'epic',
  },
  {
    id: 'streak-100',
    name: 'Foca Lendaria',
    description: 'Alcance 100 dias de sequencia. Voce e uma lenda!',
    source: require('@/assets/images/skins/skin-legendary.gif'),
    unlocked: false,
    category: 'achievement',
    rarity: 'legendary',
  },
  // SPECIAL SKINS
  {
    id: 'diamond-league',
    name: 'Foca Diamante',
    description: 'Chegue a Liga Diamante para desbloquear!',
    source: require('@/assets/images/skins/skin-diamond.gif'),
    unlocked: false,
    category: 'special',
    rarity: 'legendary',
  },
  {
    id: 'golden',
    name: 'Foca Dourada',
    description: 'Skin exclusiva. Brilha como ouro!',
    source: require('@/assets/images/skins/skin-golden.gif'),
    unlocked: false,
    price: 200,
    category: 'special',
    rarity: 'legendary',
  },
];

export function useCoachSkins() {
  const [currentSkin, setCurrentSkin] = useState<CoachSkin>(defaultSkins[0]);
  const [availableSkins, setAvailableSkins] = useState<CoachSkin[]>(defaultSkins);

  useEffect(() => {
    loadSkins();
  }, []);

  const loadSkins = async () => {
    try {
      const savedSkinId = await getData('currentSkinId');
      const userData = await getData('user');
      const userLevel = userData?.level || 1;
      const purchasedSkins: string[] = (await getData('purchasedSkins')) || [];

      // Unlock skins based on level + purchases
      const updatedSkins = defaultSkins.map(skin => ({
        ...skin,
        unlocked: skin.unlocked
          || (skin.requiredLevel ? userLevel >= skin.requiredLevel : false)
          || purchasedSkins.includes(skin.id),
      }));

      setAvailableSkins(updatedSkins);

      // Carregar skin atual
      if (savedSkinId) {
        const skin = updatedSkins.find(s => s.id === savedSkinId && s.unlocked);
        if (skin) {
          setCurrentSkin(skin);
        }
      }
    } catch (error) {
      logger.error('Error loading skins:', error);
    }
  };

  const changeSkin = async (skinId: string) => {
    const skin = availableSkins.find(s => s.id === skinId && s.unlocked);
    if (skin) {
      setCurrentSkin(skin);
      await setData('currentSkinId', skinId);
    }
  };

  const unlockSkin = async (skinId: string) => {
    const purchasedSkins: string[] = (await getData('purchasedSkins')) || [];
    if (!purchasedSkins.includes(skinId)) {
      purchasedSkins.push(skinId);
      await setData('purchasedSkins', purchasedSkins);
    }
    await loadSkins();
  };

  const checkAchievementSkins = async (streak: number, leagueType?: string) => {
    const achievementUnlocks: string[] = [];
    if (streak >= 30) achievementUnlocks.push('streak-30');
    if (streak >= 100) achievementUnlocks.push('streak-100');
    if (leagueType === 'diamond') achievementUnlocks.push('diamond-league');

    const purchasedSkins: string[] = (await getData('purchasedSkins')) || [];
    let changed = false;
    for (const id of achievementUnlocks) {
      if (!purchasedSkins.includes(id)) {
        purchasedSkins.push(id);
        changed = true;
      }
    }
    if (changed) {
      await setData('purchasedSkins', purchasedSkins);
      await loadSkins();
    }
  };

  return {
    currentSkin,
    availableSkins,
    changeSkin,
    unlockSkin,
    checkAchievementSkins,
    reloadSkins: loadSkins,
  };
}
