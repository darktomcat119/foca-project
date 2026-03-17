/**
 * Settings & Preferences Screen
 * Notification timing, quiet hours, theme, sound, and account settings
 */

import { Image as ExpoImage } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import React, { useCallback, useEffect, useState } from 'react';
import {
  Alert,
  Platform,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { GlassCard } from '../components/ui/GlassCard';
import { ThemeToggleIcon } from '../components/ui/ThemeToggle';
import { BellIcon, CloseIcon, SparkleIcon } from '../components/icons';
import { HelpIcon } from '../components/icons/HelpIcon';
import { auth } from '../firebaseConfig';
import { useTheme } from '../hooks/useTheme';
import {
  saveReminderPreference,
  saveQuietHours,
  getQuietHours,
  QuietHoursConfig,
  setupAllNotifications,
} from '../services/notificationService';
import { getData, setData } from '../dataManager';
import { refreshSoundPreference } from '../services/soundService';
import firestore from '@react-native-firebase/firestore';
import logger from '../utils/logger';
import { safeGoBack } from '../utils/navigation';

// ============================================================================
// TIME PICKER HELPERS
// ============================================================================

const HOURS = Array.from({ length: 24 }, (_, i) => i);

function formatTime(hour: number, minute: number = 0): string {
  return `${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}`;
}

// ============================================================================
// MAIN SCREEN
// ============================================================================

export default function SettingsScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { colors, gradients, isDark, mode, setTheme, setSystemTheme, isUsingSystemTheme } = useTheme();

  // Notification state
  const [reminderHour, setReminderHour] = useState(20);
  const [reminderMinute, setReminderMinute] = useState(0);
  const [quietHours, setQuietHours] = useState<QuietHoursConfig>({
    enabled: true,
    startHour: 23,
    endHour: 7,
  });

  // Sound state
  const [soundEnabled, setSoundEnabled] = useState(true);

  // Loading
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    loadSettings();
  }, []);

  const loadSettings = async () => {
    try {
      const user = auth().currentUser;
      if (!user) return;

      // Load from Firestore
      const doc = await firestore().collection('users').doc(user.uid).get();
      const data = doc.data();

      if (data?.reminderHour !== undefined) setReminderHour(data.reminderHour);
      if (data?.reminderMinute !== undefined) setReminderMinute(data.reminderMinute);

      // Load quiet hours
      const qh = await getQuietHours(user.uid);
      setQuietHours(qh);

      // Load sound preference from local storage
      const soundPref = await getData('soundEnabled');
      if (soundPref !== null) setSoundEnabled(soundPref);
    } catch (error) {
      logger.error('Error loading settings:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleReminderHourChange = async (hour: number) => {
    setReminderHour(hour);
    const user = auth().currentUser;
    if (user) {
      await saveReminderPreference(user.uid, hour, reminderMinute);
    }
  };

  const handleQuietHoursToggle = async (enabled: boolean) => {
    const newConfig = { ...quietHours, enabled };
    setQuietHours(newConfig);
    const user = auth().currentUser;
    if (user) {
      await saveQuietHours(user.uid, newConfig);
    }
  };

  const handleQuietStartChange = async (hour: number) => {
    const newConfig = { ...quietHours, startHour: hour };
    setQuietHours(newConfig);
    const user = auth().currentUser;
    if (user) {
      await saveQuietHours(user.uid, newConfig);
    }
  };

  const handleQuietEndChange = async (hour: number) => {
    const newConfig = { ...quietHours, endHour: hour };
    setQuietHours(newConfig);
    const user = auth().currentUser;
    if (user) {
      await saveQuietHours(user.uid, newConfig);
    }
  };

  const handleSoundToggle = async (enabled: boolean) => {
    setSoundEnabled(enabled);
    await setData('soundEnabled', enabled);
    await refreshSoundPreference();
  };

  const handleRefreshNotifications = async () => {
    const user = auth().currentUser;
    if (!user) return;
    await setupAllNotifications(reminderHour, reminderMinute, user.uid);
    Alert.alert('Pronto!', 'Notificacoes atualizadas com sucesso.');
  };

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
          <Text style={[styles.title, { color: colors.text }]}>Configuracoes</Text>
          <ThemeToggleIcon />
        </View>

        {/* ============================================================ */}
        {/* NOTIFICATIONS SECTION */}
        {/* ============================================================ */}
        <Animated.View entering={FadeInDown.delay(100).springify()}>
        <GlassCard intensity="light" style={styles.section}>
          <View style={styles.sectionHeader}>
            <BellIcon size={20} color={colors.primary} />
            <Text style={[styles.sectionTitle, { color: colors.text }]}>Notificacoes</Text>
            <ExpoImage source={require('@/assets/images/notificacao.png')} style={{ width: 28, height: 28, marginLeft: 'auto' }} contentFit="contain" />
          </View>

          {/* Daily Reminder Time */}
          <Text style={[styles.label, { color: colors.textSecondary }]}>
            Horario do lembrete diario
          </Text>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.hourPicker}
          >
            {HOURS.map((h) => {
              const selected = h === reminderHour;
              return (
                <TouchableOpacity
                  key={h}
                  onPress={() => handleReminderHourChange(h)}
                  activeOpacity={0.7}
                >
                  {selected ? (
                    <LinearGradient
                      colors={gradients.primary.colors as [string, string]}
                      style={styles.hourChip}
                    >
                      <Text style={styles.hourChipTextSelected}>{formatTime(h)}</Text>
                    </LinearGradient>
                  ) : (
                    <View style={[styles.hourChip, { backgroundColor: colors.glass.background }]}>
                      <Text style={[styles.hourChipText, { color: colors.textSecondary }]}>
                        {formatTime(h)}
                      </Text>
                    </View>
                  )}
                </TouchableOpacity>
              );
            })}
          </ScrollView>

          {/* Quiet Hours */}
          <View style={styles.settingRow}>
            <View style={styles.settingInfo}>
              <Text style={[styles.settingLabel, { color: colors.text }]}>Horario silencioso</Text>
              <Text style={[styles.settingDesc, { color: colors.textSecondary }]}>
                Sem notificacoes nesse periodo
              </Text>
            </View>
            <Switch
              value={quietHours.enabled}
              onValueChange={handleQuietHoursToggle}
              trackColor={{ false: colors.border, true: colors.primary + '60' }}
              thumbColor={quietHours.enabled ? colors.primary : colors.textMuted}
            />
          </View>

          {quietHours.enabled && (
            <View style={styles.quietHoursRow}>
              <View style={styles.quietTimeColumn}>
                <Text style={[styles.quietLabel, { color: colors.textSecondary }]}>Inicio</Text>
                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  contentContainerStyle={styles.miniHourPicker}
                >
                  {HOURS.map((h) => {
                    const selected = h === quietHours.startHour;
                    return (
                      <TouchableOpacity
                        key={h}
                        onPress={() => handleQuietStartChange(h)}
                        activeOpacity={0.7}
                      >
                        {selected ? (
                          <LinearGradient
                            colors={gradients.achievement.colors as [string, string]}
                            style={styles.miniHourChip}
                          >
                            <Text style={styles.miniHourTextSelected}>{formatTime(h)}</Text>
                          </LinearGradient>
                        ) : (
                          <View style={[styles.miniHourChip, { backgroundColor: colors.glass.background }]}>
                            <Text style={[styles.miniHourText, { color: colors.textMuted }]}>
                              {String(h).padStart(2, '0')}
                            </Text>
                          </View>
                        )}
                      </TouchableOpacity>
                    );
                  })}
                </ScrollView>
              </View>
              <View style={styles.quietTimeColumn}>
                <Text style={[styles.quietLabel, { color: colors.textSecondary }]}>Fim</Text>
                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  contentContainerStyle={styles.miniHourPicker}
                >
                  {HOURS.map((h) => {
                    const selected = h === quietHours.endHour;
                    return (
                      <TouchableOpacity
                        key={h}
                        onPress={() => handleQuietEndChange(h)}
                        activeOpacity={0.7}
                      >
                        {selected ? (
                          <LinearGradient
                            colors={gradients.achievement.colors as [string, string]}
                            style={styles.miniHourChip}
                          >
                            <Text style={styles.miniHourTextSelected}>{formatTime(h)}</Text>
                          </LinearGradient>
                        ) : (
                          <View style={[styles.miniHourChip, { backgroundColor: colors.glass.background }]}>
                            <Text style={[styles.miniHourText, { color: colors.textMuted }]}>
                              {String(h).padStart(2, '0')}
                            </Text>
                          </View>
                        )}
                      </TouchableOpacity>
                    );
                  })}
                </ScrollView>
              </View>
            </View>
          )}

          {/* Refresh notifications button */}
          <TouchableOpacity
            onPress={handleRefreshNotifications}
            style={[styles.refreshButton, { borderColor: colors.primary + '30' }]}
            activeOpacity={0.7}
          >
            <Text style={[styles.refreshButtonText, { color: colors.primary }]}>
              Atualizar notificacoes
            </Text>
          </TouchableOpacity>
        </GlassCard>
        </Animated.View>

        {/* ============================================================ */}
        {/* APPEARANCE SECTION */}
        {/* ============================================================ */}
        <Animated.View entering={FadeInDown.delay(200).springify()}>
        <GlassCard intensity="light" style={styles.section}>
          <View style={styles.sectionHeader}>
            <SparkleIcon size={20} />
            <Text style={[styles.sectionTitle, { color: colors.text }]}>Aparencia</Text>
          </View>

          {/* Theme Selection */}
          <Text style={[styles.label, { color: colors.textSecondary }]}>Tema</Text>
          <View style={styles.themeRow}>
            {([
              { key: 'light' as const, label: 'Claro', emoji: '☀️' },
              { key: 'dark' as const, label: 'Escuro', emoji: '🌙' },
              { key: 'system' as const, label: 'Sistema', emoji: '📱' },
            ] as const).map((opt) => {
              const isSelected =
                opt.key === 'system' ? isUsingSystemTheme : (!isUsingSystemTheme && mode === opt.key);
              return (
                <TouchableOpacity
                  key={opt.key}
                  onPress={() => {
                    if (opt.key === 'system') {
                      setSystemTheme();
                    } else {
                      setTheme(opt.key);
                    }
                  }}
                  activeOpacity={0.7}
                  style={styles.themeOptionWrapper}
                >
                  {isSelected ? (
                    <LinearGradient
                      colors={gradients.primary.colors as [string, string]}
                      style={styles.themeOption}
                    >
                      <Text style={styles.themeEmoji}>{opt.emoji}</Text>
                      <Text style={styles.themeOptionTextSelected}>{opt.label}</Text>
                    </LinearGradient>
                  ) : (
                    <View style={[styles.themeOption, { backgroundColor: colors.glass.background }]}>
                      <Text style={styles.themeEmoji}>{opt.emoji}</Text>
                      <Text style={[styles.themeOptionText, { color: colors.textSecondary }]}>
                        {opt.label}
                      </Text>
                    </View>
                  )}
                </TouchableOpacity>
              );
            })}
          </View>

          {/* Sound Toggle */}
          <View style={styles.settingRow}>
            <View style={styles.settingInfo}>
              <Text style={[styles.settingLabel, { color: colors.text }]}>Sons</Text>
              <Text style={[styles.settingDesc, { color: colors.textSecondary }]}>
                Efeitos sonoros de moedas, XP e conquistas
              </Text>
            </View>
            <Switch
              value={soundEnabled}
              onValueChange={handleSoundToggle}
              trackColor={{ false: colors.border, true: colors.primary + '60' }}
              thumbColor={soundEnabled ? colors.primary : colors.textMuted}
            />
          </View>
        </GlassCard>
        </Animated.View>

        {/* ============================================================ */}
        {/* ABOUT SECTION */}
        {/* ============================================================ */}
        <Animated.View entering={FadeInDown.delay(300).springify()}>
        <GlassCard intensity="light" style={styles.section}>
          <View style={styles.sectionHeader}>
            <HelpIcon size={20} color={colors.primary} />
            <Text style={[styles.sectionTitle, { color: colors.text }]}>Sobre</Text>
          </View>

          <TouchableOpacity
            onPress={() => router.push('/(tabs)/help' as any)}
            style={[styles.aboutItem, { backgroundColor: colors.glass.background }]}
            activeOpacity={0.7}
          >
            <Text style={[styles.aboutItemText, { color: colors.text }]}>Ajuda & FAQ</Text>
            <Text style={[styles.aboutItemArrow, { color: colors.textMuted }]}>→</Text>
          </TouchableOpacity>

          <View style={styles.versionRow}>
            <Text style={[styles.versionText, { color: colors.textMuted }]}>
              Focae v1.0.0
            </Text>
          </View>
        </GlassCard>
        </Animated.View>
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

  // Section
  section: { marginBottom: 20 },
  sectionHeader: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 16 },
  sectionTitle: { fontSize: 18, fontWeight: '700' },

  // Labels
  label: { fontSize: 13, fontWeight: '600', marginBottom: 10, textTransform: 'uppercase', letterSpacing: 0.5 },

  // Hour picker
  hourPicker: { gap: 8, paddingBottom: 4, marginBottom: 20 },
  hourChip: {
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 12,
    minWidth: 56,
    alignItems: 'center',
  },
  hourChipText: { fontSize: 14, fontWeight: '600' },
  hourChipTextSelected: { fontSize: 14, fontWeight: '700', color: '#fff' },

  // Setting rows
  settingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 14,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: 'rgba(128,128,128,0.15)',
  },
  settingInfo: { flex: 1, marginRight: 12 },
  settingLabel: { fontSize: 16, fontWeight: '600', marginBottom: 2 },
  settingDesc: { fontSize: 12 },

  // Quiet hours
  quietHoursRow: { marginTop: 8, marginBottom: 12, gap: 12 },
  quietTimeColumn: { marginBottom: 4 },
  quietLabel: { fontSize: 12, fontWeight: '600', marginBottom: 6, textTransform: 'uppercase', letterSpacing: 0.5 },
  miniHourPicker: { gap: 6 },
  miniHourChip: {
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderRadius: 10,
    minWidth: 40,
    alignItems: 'center',
  },
  miniHourText: { fontSize: 12, fontWeight: '600' },
  miniHourTextSelected: { fontSize: 12, fontWeight: '700', color: '#fff' },

  // Refresh button
  refreshButton: {
    marginTop: 12,
    paddingVertical: 12,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
  },
  refreshButtonText: { fontSize: 14, fontWeight: '600' },

  // Theme selection
  themeRow: { flexDirection: 'row', gap: 10, marginBottom: 16 },
  themeOptionWrapper: { flex: 1 },
  themeOption: {
    paddingVertical: 14,
    borderRadius: 14,
    alignItems: 'center',
    gap: 4,
  },
  themeEmoji: { fontSize: 24 },
  themeOptionText: { fontSize: 12, fontWeight: '600' },
  themeOptionTextSelected: { fontSize: 12, fontWeight: '700', color: '#fff' },

  // About
  aboutItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderRadius: 12,
    marginBottom: 8,
  },
  aboutItemText: { fontSize: 15, fontWeight: '600' },
  aboutItemArrow: { fontSize: 18 },
  versionRow: { alignItems: 'center', marginTop: 8 },
  versionText: { fontSize: 12 },
});
