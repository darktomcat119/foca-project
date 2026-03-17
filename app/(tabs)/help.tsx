/**
 * Help & FAQ Screen
 * Provides information about app features, ADHD tips, and FAQ
 */

import { Image as ExpoImage } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import React, { useState } from 'react';
import {
  Dimensions,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useTheme } from '../hooks/useTheme';
import { ThemeToggleIcon } from '../components/ui/ThemeToggle';
import { GlassCard } from '../components/ui/GlassCard';
import {
  FlameIcon,
  StarIcon,
  CoinIcon,
  TrophyIcon,
  SparkleIcon,
  CheckIcon,
  TargetIcon,
} from '../components/icons';
import { HelpIcon } from '../components/icons/HelpIcon';
import { safeGoBack } from '../utils/navigation';

const { width } = Dimensions.get('window');

// ============================================================================
// FAQ DATA
// ============================================================================

interface FAQItem {
  question: string;
  answer: string;
  category: 'geral' | 'gamificacao' | 'dicas';
}

const FAQ_DATA: FAQItem[] = [
  // Geral
  {
    category: 'geral',
    question: 'Como funciona o check-in diario?',
    answer: 'Todo dia voce marca quais tarefas conseguiu completar. O check-in leva apenas 2-3 minutos! Voce responde "Sim" ou "Nao" para cada tarefa selecionada no seu modo.',
  },
  {
    category: 'geral',
    question: 'Posso mudar minhas tarefas depois?',
    answer: 'Sim! Va no menu do perfil (icone de usuario) e toque em "Gerenciar Tarefas" para adicionar, remover ou editar suas tarefas a qualquer momento.',
  },
  {
    category: 'geral',
    question: 'O que acontece se eu esquecer de fazer o check-in?',
    answer: 'Sua sequencia reseta, mas nao se preocupe! Voce pode usar um "Escudo de Sequencia" da loja para proteger sua sequencia. Alem disso, recebera um bonus de retorno se ficar ausente.',
  },
  {
    category: 'geral',
    question: 'Posso fazer o check-in mais de uma vez por dia?',
    answer: 'O check-in diario e unico — voce faz uma vez por dia. Mas pode refaze-lo no mesmo dia se quiser atualizar suas respostas antes da meia-noite.',
  },
  {
    category: 'geral',
    question: 'Como funcionam os modos (Facil, Normal, Focado)?',
    answer: 'Cada modo seleciona um numero diferente de tarefas: Facil (3 tarefas), Normal (5 tarefas), Focado (todas as tarefas). Escolha o que funciona melhor para voce naquele momento!',
  },

  // Gamificação
  {
    category: 'gamificacao',
    question: 'Como ganho XP e moedas?',
    answer: 'Voce ganha XP e moedas ao completar check-ins! Completar mais tarefas = mais recompensas. Bonus de sequencia, dia perfeito e eventos especiais multiplicam suas recompensas.',
  },
  {
    category: 'gamificacao',
    question: 'Para que servem as moedas?',
    answer: 'Use moedas na Loja para comprar power-ups como Dobrador de XP, Escudo de Sequencia e Ima de Moedas. Cada power-up tem um efeito unico que potencializa seu progresso!',
  },
  {
    category: 'gamificacao',
    question: 'Como funciona o sistema de nivel?',
    answer: 'Conforme acumula XP, voce sobe de nivel. Cada nivel precisa de mais XP que o anterior. Subir de nivel desbloqueia conquistas especiais e te da recompensas extras!',
  },
  {
    category: 'gamificacao',
    question: 'O que e a sequencia (streak)?',
    answer: 'Sua sequencia conta quantos dias consecutivos voce fez check-in. Quanto maior a sequencia, maiores os bonus de moedas e XP! Sequencias de 7, 14, 30 dias desbloqueiam conquistas.',
  },
  {
    category: 'gamificacao',
    question: 'Como funcionam as ligas?',
    answer: 'As ligas sao competicoes semanais onde voce compete por XP com outros usuarios. Fique entre os primeiros para subir de liga! As ligas resetam toda segunda-feira.',
  },
  {
    category: 'gamificacao',
    question: 'O que sao missoes?',
    answer: 'Missoes sao desafios diarios e semanais que dao recompensas extras. Elas renovam automaticamente — complete-as para ganhar bonus de XP e moedas!',
  },

  // Dicas TDAH
  {
    category: 'dicas',
    question: 'Tenho TDAH e esqueco de fazer o check-in. Dicas?',
    answer: 'Ative as notificacoes! O app te lembra no horario ideal. Tambem ajuda vincular o check-in a um habito existente (ex: "depois do cafe"). Use o timer Pomodoro para criar rotina.',
  },
  {
    category: 'dicas',
    question: 'Estou me sentindo sobrecarregado com muitas tarefas.',
    answer: 'Use o Modo Facil! Ele seleciona apenas 3 tarefas. Lembre-se: fazer um pouco e melhor que nao fazer nada. O app detecta quando voce esta com dificuldade e sugere ajustes.',
  },
  {
    category: 'dicas',
    question: 'Como manter a consistencia?',
    answer: 'Comece pequeno! Foque em manter a sequencia, mesmo nos dias dificeis. A gamificacao foi feita para te motivar sem pressao. Celebre cada dia que voce faz check-in!',
  },
  {
    category: 'dicas',
    question: 'O Pomodoro me ajuda a focar?',
    answer: 'Sim! O timer Pomodoro divide o trabalho em blocos de 25 minutos com pausas de 5 minutos. E otimo para TDAH porque cria urgencia sem ser esmagador. Tente!',
  },
];

// ============================================================================
// FEATURE CARDS
// ============================================================================

interface FeatureInfo {
  icon: React.ReactNode;
  title: string;
  description: string;
  color: string;
}

// ============================================================================
// COMPONENTS
// ============================================================================

function FAQCard({
  item,
  index,
  colors,
}: {
  item: FAQItem;
  index: number;
  colors: any;
}) {
  const [expanded, setExpanded] = useState(false);

  return (
    <Animated.View entering={FadeInDown.delay(index * 40).springify()}>
      <TouchableOpacity
        onPress={() => setExpanded(!expanded)}
        activeOpacity={0.8}
        style={[
          styles.faqCard,
          {
            backgroundColor: colors.glass.background,
            borderColor: expanded ? colors.primary + '40' : colors.glass.border,
          },
        ]}
      >
        <View style={styles.faqHeader}>
          <Text
            style={[
              styles.faqQuestion,
              { color: expanded ? colors.primary : colors.text },
            ]}
          >
            {item.question}
          </Text>
          <Text style={[styles.faqArrow, { color: colors.textSecondary }]}>
            {expanded ? '▲' : '▼'}
          </Text>
        </View>
        {expanded && (
          <Text style={[styles.faqAnswer, { color: colors.textSecondary }]}>
            {item.answer}
          </Text>
        )}
      </TouchableOpacity>
    </Animated.View>
  );
}

// ============================================================================
// MAIN SCREEN
// ============================================================================

export default function HelpScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { colors, gradients, isDark } = useTheme();
  const [activeTab, setActiveTab] = useState<'geral' | 'gamificacao' | 'dicas'>('geral');

  const filteredFAQ = FAQ_DATA.filter((item) => item.category === activeTab);

  const features: FeatureInfo[] = [
    {
      icon: <CheckIcon size={20} color={colors.success} />,
      title: 'Check-in Diario',
      description: 'Marque suas tarefas todo dia',
      color: colors.success,
    },
    {
      icon: <StarIcon size={20} />,
      title: 'XP & Niveis',
      description: 'Suba de nivel com XP',
      color: colors.xp,
    },
    {
      icon: <CoinIcon size={20} />,
      title: 'Moedas & Loja',
      description: 'Compre power-ups',
      color: colors.coins,
    },
    {
      icon: <FlameIcon size={20} />,
      title: 'Sequencia',
      description: 'Mantenha a consistencia',
      color: colors.streak,
    },
    {
      icon: <TrophyIcon size={20} color={colors.achievement} />,
      title: 'Conquistas',
      description: 'Desbloqueie marcos',
      color: colors.achievement,
    },
    {
      icon: <TargetIcon size={20} color={colors.streak} />,
      title: 'Missoes',
      description: 'Desafios diarios e semanais',
      color: colors.streak,
    },
  ];

  const tabs = [
    { key: 'geral' as const, label: 'Geral' },
    { key: 'gamificacao' as const, label: 'Gamificacao' },
    { key: 'dicas' as const, label: 'Dicas TDAH' },
  ];

  return (
    <View style={styles.container}>
      <LinearGradient
        colors={[colors.backgroundGradientStart, colors.backgroundGradientEnd]}
        style={StyleSheet.absoluteFill}
      />

      {/* Decorative */}
      <View style={[styles.circle1, { backgroundColor: colors.primary + '12' }]} />
      <View style={[styles.circle2, { backgroundColor: colors.achievement + '10' }]} />

      <ScrollView
        contentContainerStyle={[
          styles.scrollContent,
          { paddingTop: insets.top + 10, paddingBottom: insets.bottom + 30 },
        ]}
        showsVerticalScrollIndicator={false}
      >
        {/* Header */}
        <View style={styles.headerRow}>
          <TouchableOpacity onPress={() => safeGoBack(router)} style={styles.backButton}>
            <Text style={[styles.backText, { color: colors.text }]}>←</Text>
          </TouchableOpacity>
          <Text style={[styles.title, { color: colors.text }]}>Ajuda</Text>
          <ThemeToggleIcon />
        </View>

        {/* Quick Features Overview */}
        <GlassCard intensity="light" style={styles.featuresCard}>
          <View style={styles.featuresHeader}>
            <SparkleIcon size={20} />
            <Text style={[styles.sectionTitle, { color: colors.text }]}>
              Funcionalidades
            </Text>
          </View>
          <View style={styles.featuresGrid}>
            {features.map((feature, i) => (
              <View key={i} style={styles.featureItem}>
                <View style={[styles.featureIconCircle, { backgroundColor: feature.color + '20' }]}>
                  {feature.icon}
                </View>
                <Text style={[styles.featureTitle, { color: colors.text }]}>{feature.title}</Text>
                <Text style={[styles.featureDesc, { color: colors.textSecondary }]}>{feature.description}</Text>
              </View>
            ))}
          </View>
        </GlassCard>

        {/* FAQ Section */}
        <View style={styles.faqSection}>
          <View style={styles.faqTitleRow}>
            <HelpIcon size={22} color={colors.primary} />
            <Text style={[styles.sectionTitle, { color: colors.text }]}>
              Perguntas Frequentes
            </Text>
          </View>

          {/* Category Tabs */}
          <View style={styles.tabRow}>
            {tabs.map((tab) => (
              <TouchableOpacity
                key={tab.key}
                onPress={() => setActiveTab(tab.key)}
                activeOpacity={0.8}
              >
                {activeTab === tab.key ? (
                  <LinearGradient
                    colors={gradients.primary.colors as [string, string]}
                    style={styles.tabButton}
                  >
                    <Text style={styles.tabTextActive}>{tab.label}</Text>
                  </LinearGradient>
                ) : (
                  <View style={[styles.tabButton, { backgroundColor: colors.glass.background }]}>
                    <Text style={[styles.tabText, { color: colors.textSecondary }]}>{tab.label}</Text>
                  </View>
                )}
              </TouchableOpacity>
            ))}
          </View>

          {/* Tab illustration */}
          {activeTab === 'dicas' && (
            <View style={styles.tabIllustration}>
              <ExpoImage source={require('@/assets/images/burnout.png')} style={styles.tabIllustrationImage} contentFit="contain" />
            </View>
          )}
          {activeTab === 'geral' && (
            <View style={styles.tabIllustration}>
              <ExpoImage source={require('@/assets/images/diversao.png')} style={styles.tabIllustrationImage} contentFit="contain" />
            </View>
          )}
          {activeTab === 'gamificacao' && (
            <View style={styles.tabIllustration}>
              <ExpoImage source={require('@/assets/images/explore-desafios.png')} style={styles.tabIllustrationImage} contentFit="contain" />
            </View>
          )}

          {/* FAQ Items */}
          {filteredFAQ.map((item, index) => (
            <FAQCard key={index} item={item} index={index} colors={colors} />
          ))}
        </View>

        {/* ADHD Encouragement */}
        <GlassCard intensity="light" style={styles.encouragementCard}>
          <LinearGradient
            colors={gradients.primary.colors as [string, string]}
            start={gradients.primary.start}
            end={gradients.primary.end}
            style={styles.encouragementGradient}
          >
            <ExpoImage source={require('@/assets/images/explore-telecoaching.png')} style={styles.encouragementImage} contentFit="contain" />
            <Text style={styles.encouragementTitle}>Voce esta indo muito bem!</Text>
            <Text style={styles.encouragementText}>
              O Focae foi feito para ser gentil e flexivel. Nao se preocupe com perfeicao
              — cada dia que voce faz check-in e uma vitoria!
            </Text>
          </LinearGradient>
        </GlassCard>

        {/* App Version */}
        <Text style={[styles.versionText, { color: colors.textMuted }]}>
          Focae v1.0.0
        </Text>
      </ScrollView>
    </View>
  );
}

// ============================================================================
// STYLES
// ============================================================================

const styles = StyleSheet.create({
  container: { flex: 1 },
  scrollContent: { paddingHorizontal: 20 },

  // Decorative
  circle1: { position: 'absolute', width: 250, height: 250, borderRadius: 125, top: -80, right: -80 },
  circle2: { position: 'absolute', width: 180, height: 180, borderRadius: 90, bottom: 200, left: -60 },

  // Header
  headerRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 24 },
  backButton: { width: 44, height: 44, borderRadius: 22, justifyContent: 'center', alignItems: 'center' },
  backText: { fontSize: 28, fontWeight: '600' },
  title: { fontSize: 28, fontWeight: '800' },

  // Features
  featuresCard: { marginBottom: 24 },
  featuresHeader: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 16 },
  sectionTitle: { fontSize: 18, fontWeight: '700' },
  featuresGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12, justifyContent: 'space-between' },
  featureItem: {
    width: (width - 40 - 32 - 12) / 3,
    alignItems: 'center',
    gap: 4,
  },
  featureIconCircle: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
  featureTitle: { fontSize: 12, fontWeight: '700', textAlign: 'center' },
  featureDesc: { fontSize: 10, textAlign: 'center', lineHeight: 14 },

  // FAQ Section
  faqSection: { marginBottom: 24 },
  faqTitleRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 16 },

  // Tabs
  tabRow: { flexDirection: 'row', gap: 8, marginBottom: 16 },
  tabButton: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 20,
  },
  tabText: { fontSize: 13, fontWeight: '600' },
  tabTextActive: { fontSize: 13, fontWeight: '700', color: '#fff' },

  // FAQ Cards
  faqCard: {
    borderRadius: 16,
    borderWidth: 1,
    padding: 16,
    marginBottom: 10,
  },
  faqHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  faqQuestion: {
    fontSize: 15,
    fontWeight: '600',
    flex: 1,
    marginRight: 12,
  },
  faqArrow: { fontSize: 12 },
  faqAnswer: {
    fontSize: 14,
    lineHeight: 22,
    marginTop: 12,
  },

  // Encouragement
  encouragementCard: { marginBottom: 24, overflow: 'hidden' },
  encouragementGradient: {
    padding: 24,
    alignItems: 'center',
    borderRadius: 16,
  },
  encouragementImage: { width: 120, height: 120, marginBottom: 12 },
  tabIllustration: { alignItems: 'center' as const, marginVertical: 12 },
  tabIllustrationImage: { width: 140, height: 140 },
  encouragementTitle: { fontSize: 20, fontWeight: '800', color: '#fff', marginBottom: 8, textAlign: 'center' },
  encouragementText: { fontSize: 14, color: 'rgba(255,255,255,0.9)', textAlign: 'center', lineHeight: 22 },

  // Version
  versionText: { textAlign: 'center', fontSize: 12, marginTop: 8 },
});
