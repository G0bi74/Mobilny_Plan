import { useRouter } from 'expo-router';
import { useMemo } from 'react';
import { ActivityIndicator, Alert, Pressable, ScrollView, StyleSheet, Switch, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ThemeColors, useThemeColors } from '../../src/components/ui/colors';
import { useCalendarExport } from '../../src/hooks/useCalendarExport';
import { requestNotificationsPermission } from '../../src/hooks/useNotificationsScheduler';
import { useCustomEventsStore } from '../../src/store/customEventsStore';
import { useEventVisibilityStore } from '../../src/store/eventVisibilityStore';
import { LEAD_OPTIONS, LeadMinutes, useNotificationsStore } from '../../src/store/notificationsStore';
import { ThemeMode, useThemeStore } from '../../src/store/themeStore';
import { useUserStore } from '../../src/store/userStore';

const THEME_OPTIONS: { key: ThemeMode; label: string; icon: string }[] = [
  { key: 'light',  label: 'Jasny',     icon: '☀️' },
  { key: 'dark',   label: 'Ciemny',    icon: '🌙' },
  { key: 'system', label: 'Systemowy', icon: '⚙️' },
];

export default function SettingsScreen() {
  const router = useRouter();
  const c = useThemeColors();
  const styles = useStyles(c);

  const { studentYearName, teacherName, mode, reset } = useUserStore();
  const { clear: clearGroups } = useEventVisibilityStore();
  const { events: customEvents } = useCustomEventsStore();
  const { mode: themeMode, setMode: setThemeMode } = useThemeStore();
  const {
    enabled: notificationsEnabled,
    leadMinutes,
    setEnabled: setNotificationsEnabled,
    setLeadMinutes,
  } = useNotificationsStore();

  const profileLabel = studentYearName ?? teacherName ?? '–';
  const { state: exportState, exportToCalendar, reset: resetExport } = useCalendarExport();
  const exportBusy = exportState.status === 'working';

  function handleExport() {
    Alert.alert(
      'Eksport do kalendarza',
      'Plan zostanie dodany do osobnego kalendarza „UMCS Plan" na 8 tygodni do przodu. Poprzedni eksport zostanie nadpisany. Czy kontynuować?',
      [
        { text: 'Anuluj', style: 'cancel' },
        {
          text: 'Eksportuj',
          onPress: () => { exportToCalendar(8).catch(() => {}); },
        },
      ]
    );
  }

  async function handleToggleNotifications(value: boolean) {
    if (value) {
      const granted = await requestNotificationsPermission();
      if (!granted) {
        Alert.alert(
          'Brak uprawnień',
          'Aby otrzymywać powiadomienia, zezwól na nie w ustawieniach systemowych telefonu.'
        );
        return;
      }
    }
    setNotificationsEnabled(value);
  }

  function handleChangeProfile() {
    Alert.alert(
      'Zmień profil',
      'Powrót do ekranu wyboru profilu. Twoje własne kafle zostaną zachowane.',
      [
        { text: 'Anuluj', style: 'cancel' },
        {
          text: 'Zmień',
          onPress: () => { clearGroups(); reset(); router.replace('/onboarding'); },
        },
      ]
    );
  }

  function handleResetGroups() {
    Alert.alert(
      'Zresetuj wybory grup',
      'Wróć do kreatora wyboru grup dla bieżącego rocznika.',
      [
        { text: 'Anuluj', style: 'cancel' },
        { text: 'Resetuj', onPress: () => { clearGroups(); router.replace('/group-picker'); } },
      ]
    );
  }

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <Text style={styles.title}>Ustawienia</Text>
      <ScrollView style={{ flex: 1 }} contentContainerStyle={{ paddingBottom: 32 }}>

      {/* Motyw */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>MOTYW</Text>
        <View style={styles.themeRow}>
          {THEME_OPTIONS.map((opt) => {
            const active = themeMode === opt.key;
            return (
              <Pressable
                key={opt.key}
                style={[styles.themeBtn, active && styles.themeBtnActive]}
                onPress={() => setThemeMode(opt.key)}
              >
                <Text style={styles.themeIcon}>{opt.icon}</Text>
                <Text style={[styles.themeLabel, active && styles.themeLabelActive]}>
                  {opt.label}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </View>

      {/* Powiadomienia */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>POWIADOMIENIA</Text>
        <View style={styles.card}>
          <View style={[styles.row, notificationsEnabled && styles.rowDivider]}>
            <View style={{ flex: 1 }}>
              <Text style={styles.rowLabel}>Włączone</Text>
              <Text style={styles.rowSub}>Przypomnij przed zajęciami</Text>
            </View>
            <Switch
              value={notificationsEnabled}
              onValueChange={handleToggleNotifications}
              trackColor={{ false: c.border, true: c.primary }}
              thumbColor={c.surface}
            />
          </View>
          {notificationsEnabled && (
            <View style={[styles.row, styles.rowLast, { flexDirection: 'column', alignItems: 'stretch', gap: 8 }]}>
              <Text style={styles.rowLabel}>Przypomnij</Text>
              <View style={styles.leadRow}>
                {LEAD_OPTIONS.map((opt: LeadMinutes) => {
                  const active = leadMinutes === opt;
                  return (
                    <Pressable
                      key={opt}
                      style={[styles.leadBtn, active && styles.leadBtnActive]}
                      onPress={() => setLeadMinutes(opt)}
                    >
                      <Text style={[styles.leadLabel, active && styles.leadLabelActive]}>
                        {opt} min przed
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>
          )}
        </View>
      </View>

      {/* Eksport do kalendarza */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>EKSPORT DO KALENDARZA</Text>
        <View style={styles.card}>
          <View style={[styles.row, styles.rowLast]}>
            <View style={{ flex: 1 }}>
              <Text style={styles.rowLabel}>Plan w kalendarzu telefonu</Text>
              <Text style={styles.rowSub}>
                {exportState.status === 'success'
                  ? `Zapisano ${exportState.count} wydarzeń`
                  : exportState.status === 'error'
                  ? exportState.message
                  : exportState.status === 'working'
                  ? `${exportState.phase}${exportState.total > 0 ? ` (${exportState.done}/${exportState.total})` : ''}`
                  : 'Zapisz plan na 8 tygodni jako osobny kalendarz'}
              </Text>
            </View>
          </View>
        </View>
        <Pressable
          style={[styles.btn, exportBusy && { opacity: 0.5 }]}
          onPress={handleExport}
          disabled={exportBusy}
        >
          {exportBusy ? (
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 }}>
              <ActivityIndicator size="small" color={c.primary} />
              <Text style={styles.btnText}>Eksportuję…</Text>
            </View>
          ) : (
            <Text style={styles.btnText}>
              {exportState.status === 'success' ? '↻ Eksportuj ponownie' : 'Eksportuj plan do kalendarza'}
            </Text>
          )}
        </Pressable>
        {exportState.status === 'success' && (
          <Pressable onPress={resetExport} hitSlop={8}>
            <Text style={styles.muteHint}>Ukryj komunikat</Text>
          </Pressable>
        )}
      </View>

      {/* Profil */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>PROFIL</Text>
        <View style={styles.card}>
          <View style={styles.row}>
            <Text style={styles.rowLabel}>Tryb</Text>
            <Text style={styles.rowValue}>{mode === 'student' ? 'Student' : 'Prowadzący'}</Text>
          </View>
          <View style={[styles.row, styles.rowLast]}>
            <Text style={styles.rowLabel}>Aktywny plan</Text>
            <Text style={styles.rowValue} numberOfLines={1}>{profileLabel}</Text>
          </View>
        </View>
        <Pressable style={styles.btn} onPress={handleChangeProfile}>
          <Text style={styles.btnText}>Zmień profil / rocznik</Text>
        </Pressable>
        {mode === 'student' && (
          <Pressable style={styles.btn} onPress={handleResetGroups}>
            <Text style={styles.btnText}>Zmień wybory grup</Text>
          </Pressable>
        )}
      </View>

      {/* Własne kafle */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>WŁASNE KAFLE</Text>
        <Pressable
          style={({ pressed }) => [styles.card, pressed && { opacity: 0.7 }]}
          onPress={() => router.push('/custom-event/list')}
        >
          <View style={[styles.row, styles.rowLast]}>
            <Text style={styles.rowLabel}>Zapisane kafle</Text>
            <View style={styles.rowRight}>
              <Text style={styles.rowValue}>{customEvents.length}</Text>
              <Text style={styles.rowArrow}>›</Text>
            </View>
          </View>
        </Pressable>
      </View>

      {/* O aplikacji */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>O APLIKACJI</Text>
        <View style={styles.card}>
          <View style={styles.row}>
            <Text style={styles.rowLabel}>Wersja</Text>
            <Text style={styles.rowValue}>1.0.0</Text>
          </View>
          <View style={[styles.row, styles.rowLast]}>
            <Text style={styles.rowLabel}>API</Text>
            <Text style={styles.rowValue}>moria.umcs.lublin.pl</Text>
          </View>
        </View>
      </View>

      </ScrollView>
    </SafeAreaView>
  );
}

function useStyles(c: ThemeColors) {
  return useMemo(() => StyleSheet.create({
    container: { flex: 1, backgroundColor: c.background },
    title: {
      fontSize: 24, fontWeight: '800', color: c.primary,
      padding: 20, paddingBottom: 12,
    },
    section: { marginBottom: 24, paddingHorizontal: 20 },
    sectionTitle: {
      fontSize: 12, fontWeight: '700', color: c.textMuted,
      marginBottom: 8, letterSpacing: 0.5,
    },

    themeRow: { flexDirection: 'row', gap: 8 },
    themeBtn: {
      flex: 1,
      backgroundColor: c.surface,
      borderRadius: 12,
      borderWidth: 1.5,
      borderColor: c.border,
      paddingVertical: 12,
      paddingHorizontal: 8,
      alignItems: 'center',
      gap: 4,
    },
    themeBtnActive: { borderColor: c.primary, backgroundColor: c.primaryMuted },
    themeIcon: { fontSize: 20 },
    themeLabel: { fontSize: 13, fontWeight: '600', color: c.textSecondary },
    themeLabelActive: { color: c.primary, fontWeight: '700' },

    card: {
      backgroundColor: c.surface, borderRadius: 12,
      borderWidth: 1, borderColor: c.border,
      marginBottom: 8, overflow: 'hidden',
    },
    row: {
      flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
      paddingHorizontal: 16, paddingVertical: 13,
      borderBottomWidth: 1, borderBottomColor: c.borderLight,
    },
    rowLast: { borderBottomWidth: 0 },
    rowDivider: { borderBottomWidth: 1, borderBottomColor: c.borderLight },
    rowLabel: { fontSize: 15, color: c.textPrimary },
    rowSub: { fontSize: 12, color: c.textMuted, marginTop: 2 },
    rowValue: { fontSize: 15, color: c.textSecondary, maxWidth: 180, textAlign: 'right' },
    rowRight: { flexDirection: 'row', alignItems: 'center', gap: 8 },
    rowArrow: { fontSize: 20, color: c.textMuted },

    leadRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
    leadBtn: {
      paddingHorizontal: 12, paddingVertical: 8,
      borderRadius: 10, borderWidth: 1.5, borderColor: c.border,
      backgroundColor: c.surface,
    },
    leadBtnActive: { borderColor: c.primary, backgroundColor: c.primaryMuted },
    leadLabel: { fontSize: 13, fontWeight: '600', color: c.textSecondary },
    leadLabelActive: { color: c.primary, fontWeight: '700' },
    btn: {
      backgroundColor: c.surface, borderRadius: 12,
      borderWidth: 1, borderColor: c.border,
      paddingVertical: 13, paddingHorizontal: 16, marginBottom: 8,
    },
    btnText: { fontSize: 15, color: c.primary, fontWeight: '600' },
    muteHint: { fontSize: 12, color: c.textMuted, textAlign: 'center', marginTop: 4 },
  }), [c]);
}
