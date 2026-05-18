import { useRouter } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Modal,
  PanResponder,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { DayColumn } from '../../src/components/schedule/DayColumn';
import { NextClassBanner } from '../../src/components/schedule/NextClassBanner';
import { ThemeColors, shadow, useThemeColors } from '../../src/components/ui/colors';
import { useSchedule } from '../../src/hooks/useSchedule';
import { getNoteKey, useNotesStore } from '../../src/store/notesStore';
import { useUserStore } from '../../src/store/userStore';
import { ScheduleEntry } from '../../src/types/schedule';
import { DAYS_PL, DAYS_SHORT, addDays, getWeekStart } from '../../src/utils/dateHelpers';
import { getEntriesForDay } from '../../src/utils/scheduleBuilder';

export default function ScheduleScreen() {
  const router = useRouter();
  const c = useThemeColors();
  const styles = useStyles(c);

  const { studentYearName, teacherName, roomName, mode } = useUserStore();
  const profileLabel = studentYearName ?? teacherName ?? roomName ?? '';

  const [selectedDay, setSelectedDay] = useState(() => {
    const d = new Date().getDay();
    return d === 0 ? 4 : d === 6 ? 4 : d - 1;
  });
  const [weekStart, setWeekStart] = useState(() => getWeekStart(new Date()));
  const [selectedEntry, setSelectedEntry] = useState<ScheduleEntry | null>(null);

  const { entries, isLoading, isError, refetch } = useSchedule(weekStart);

  function prevWeek() { setWeekStart((d) => addDays(d, -7)); }
  function nextWeek() { setWeekStart((d) => addDays(d, 7)); }
  function goToday() {
    setWeekStart(getWeekStart(new Date()));
    const d = new Date().getDay();
    setSelectedDay(d === 0 ? 4 : d === 6 ? 4 : d - 1);
  }

  function goNextDay() {
    if (selectedDay < 4) {
      setSelectedDay(selectedDay + 1);
    } else {
      setWeekStart((d) => addDays(d, 7));
      setSelectedDay(0);
    }
  }
  function goPrevDay() {
    if (selectedDay > 0) {
      setSelectedDay(selectedDay - 1);
    } else {
      setWeekStart((d) => addDays(d, -7));
      setSelectedDay(4);
    }
  }

  const panResponder = useMemo(
    () => PanResponder.create({
      onMoveShouldSetPanResponder: (_, gs) =>
        Math.abs(gs.dx) > Math.abs(gs.dy) * 2 && Math.abs(gs.dx) > 10,
      onPanResponderRelease: (_, gs) => {
        if (Math.abs(gs.dx) < 50 || Math.abs(gs.vx) < 0.2) return;
        if (gs.dx < 0) goNextDay();
        else goPrevDay();
      },
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [selectedDay, weekStart]
  );

  const weekLabel = (() => {
    const end = addDays(weekStart, 4);
    const fmt = (d: Date) =>
      `${d.getDate().toString().padStart(2, '0')}.${(d.getMonth() + 1).toString().padStart(2, '0')}`;
    return `${fmt(weekStart)} – ${fmt(end)}`;
  })();

  const dayEntries = getEntriesForDay(entries, selectedDay);

  const isCurrentWeek =
    weekStart.getTime() === getWeekStart(new Date()).getTime();

  function handleBannerPress(entry: ScheduleEntry) {
    setSelectedDay(entry.day);
    setSelectedEntry(entry);
  }

  // Notatki — ładujemy z store gdy modal się otwiera, zapisujemy przy zamknięciu
  const [noteText, setNoteText] = useState('');
  const { setNote, getNote } = useNotesStore();

  useEffect(() => {
    if (selectedEntry) {
      setNoteText(getNote(getNoteKey(selectedEntry)) ?? '');
    }
  }, [selectedEntry, getNote]);

  function closeModal() {
    if (selectedEntry) {
      setNote(getNoteKey(selectedEntry), noteText);
    }
    setSelectedEntry(null);
  }

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <View style={styles.header}>
        <View style={styles.headerTop}>
          <View style={styles.profileChip}>
            <Text style={styles.profileChipIcon}>
              {mode === 'teacher' ? '👤' : mode === 'room' ? '🚪' : '🎓'}
            </Text>
            <Text style={styles.profileLabel} numberOfLines={1}>{profileLabel}</Text>
          </View>
          <View style={styles.headerActions}>
            <Pressable style={styles.iconBtn} onPress={goToday}>
              <Text style={styles.iconBtnText}>Dziś</Text>
            </Pressable>
            <Pressable style={styles.iconBtn} onPress={() => router.push('/custom-event/new')}>
              <Text style={styles.iconBtnText}>＋</Text>
            </Pressable>
          </View>
        </View>

        <View style={styles.weekNav}>
          <Pressable onPress={prevWeek} hitSlop={8} style={styles.navArrow}>
            <Text style={styles.navArrowText}>‹</Text>
          </Pressable>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.daysScroll}>
            {DAYS_SHORT.map((day, i) => {
              const dayDate = addDays(weekStart, i);
              const isToday = dayDate.toDateString() === new Date().toDateString();
              const isSelected = selectedDay === i;
              const hasDot = getEntriesForDay(entries, i).length > 0;
              return (
                <Pressable
                  key={i}
                  style={[
                    styles.dayTab,
                    isSelected && styles.dayTabSelected,
                    isToday && !isSelected && styles.dayTabToday,
                  ]}
                  onPress={() => setSelectedDay(i)}
                >
                  <Text style={[styles.dayTabLabel, isSelected && styles.dayTabLabelSelected]}>
                    {day}
                  </Text>
                  <Text style={[styles.dayTabDate, isSelected && styles.dayTabLabelSelected]}>
                    {dayDate.getDate()}
                  </Text>
                  {hasDot && <View style={[styles.dot, isSelected && styles.dotSelected]} />}
                </Pressable>
              );
            })}
          </ScrollView>
          <Pressable onPress={nextWeek} hitSlop={8} style={styles.navArrow}>
            <Text style={styles.navArrowText}>›</Text>
          </Pressable>
        </View>
        <Text style={styles.weekLabel}>{weekLabel}</Text>
      </View>

      {isCurrentWeek && !isLoading && !isError && (
        <NextClassBanner entries={entries} onPress={handleBannerPress} />
      )}

      <View style={{ flex: 1 }} {...panResponder.panHandlers}>
        {isLoading ? (
          <View style={styles.centered}>
            <ActivityIndicator color={c.primary} size="large" />
            <Text style={styles.loadingText}>Pobieranie planu…</Text>
          </View>
        ) : isError ? (
          <View style={styles.centered}>
            <Text style={styles.errorIcon}>⚠️</Text>
            <Text style={styles.errorText}>Błąd pobierania planu</Text>
            <Pressable style={styles.retryBtn} onPress={() => refetch()}>
              <Text style={styles.retryBtnText}>Spróbuj ponownie</Text>
            </Pressable>
          </View>
        ) : (
          <View style={styles.content}>
            <Text style={styles.dayHeader}>{DAYS_PL[selectedDay]}</Text>
            {dayEntries.length === 0 ? (
              <View style={styles.emptyDay}>
                <Text style={styles.emptyIcon}>☀️</Text>
                <Text style={styles.emptyDayText}>Brak zajęć</Text>
              </View>
            ) : (
              <DayColumn entries={dayEntries} onPressEntry={setSelectedEntry} />
            )}
          </View>
        )}
      </View>

      <Modal
        visible={!!selectedEntry}
        transparent
        animationType="slide"
        onRequestClose={closeModal}
      >
        <Pressable style={styles.modalOverlay} onPress={closeModal}>
          <Pressable style={styles.modalCard} onPress={() => {}}>
            {selectedEntry && (
              <>
                <View style={styles.modalHandle} />
                <Text style={styles.modalSubject}>{selectedEntry.subject}</Text>
                <View style={styles.modalTypePill}>
                  <Text style={styles.modalTypeText}>{selectedEntry.type}</Text>
                </View>
                <View style={styles.modalMeta}>
                  <Text style={styles.modalMetaIcon}>🕐</Text>
                  <Text style={styles.modalMetaText}>
                    {DAYS_PL[selectedEntry.day]}, {selectedEntry.startTime}–{selectedEntry.endTime}
                  </Text>
                </View>
                {selectedEntry.room && (
                  <View style={styles.modalMeta}>
                    <Text style={styles.modalMetaIcon}>📍</Text>
                    <Text style={styles.modalMetaText}>{selectedEntry.room}</Text>
                  </View>
                )}
                {selectedEntry.teacher && (
                  <View style={styles.modalMeta}>
                    <Text style={styles.modalMetaIcon}>👤</Text>
                    <Text style={styles.modalMetaText}>{selectedEntry.teacher}</Text>
                  </View>
                )}
                {selectedEntry.note && (
                  <View style={styles.modalMeta}>
                    <Text style={styles.modalMetaIcon}>📌</Text>
                    <Text style={styles.modalMetaText}>{selectedEntry.note}</Text>
                  </View>
                )}

                <View style={styles.noteSection}>
                  <Text style={styles.noteLabel}>📝 Notatka</Text>
                  <TextInput
                    style={styles.noteInput}
                    placeholder="Dodaj notatkę (np. kolokwium 15.03, projekt na ten tydzień…)"
                    placeholderTextColor={c.textMuted}
                    value={noteText}
                    onChangeText={setNoteText}
                    multiline
                  />
                </View>

                <Pressable style={styles.modalClose} onPress={closeModal}>
                  <Text style={styles.modalCloseText}>Zapisz i zamknij</Text>
                </Pressable>
              </>
            )}
          </Pressable>
        </Pressable>
      </Modal>
    </SafeAreaView>
  );
}

function useStyles(c: ThemeColors) {
  return useMemo(() => StyleSheet.create({
    container: { flex: 1, backgroundColor: c.background },
    header: {
      backgroundColor: c.surface,
      borderBottomWidth: 1, borderBottomColor: c.border,
      ...shadow.sm,
    },
    headerTop: {
      flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
      paddingHorizontal: 16, paddingTop: 12, paddingBottom: 10,
    },
    profileChip: {
      flexDirection: 'row', alignItems: 'center',
      backgroundColor: c.primaryMuted, borderRadius: 20,
      paddingHorizontal: 10, paddingVertical: 5, maxWidth: 220, gap: 6,
    },
    profileChipIcon: { fontSize: 13 },
    profileLabel: { fontSize: 13, fontWeight: '700', color: c.primary, flexShrink: 1 },
    headerActions: { flexDirection: 'row', gap: 8 },
    iconBtn: {
      paddingHorizontal: 12, paddingVertical: 7,
      borderRadius: 10, borderWidth: 1, borderColor: c.border,
      backgroundColor: c.background,
      alignItems: 'center', justifyContent: 'center', minWidth: 40,
    },
    iconBtnText: { fontSize: 14, fontWeight: '600', color: c.primary },
    weekNav: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 4 },
    navArrow: { padding: 8 },
    navArrowText: { fontSize: 24, color: c.primary, fontWeight: '400', lineHeight: 28 },
    daysScroll: { flex: 1 },
    dayTab: {
      alignItems: 'center', paddingHorizontal: 10, paddingVertical: 8,
      borderRadius: 12, marginHorizontal: 2, minWidth: 46,
    },
    dayTabSelected: { backgroundColor: c.primary },
    dayTabToday: { backgroundColor: c.primaryMuted },
    dayTabLabel: { fontSize: 10, fontWeight: '700', color: c.textMuted, letterSpacing: 0.3 },
    dayTabDate: { fontSize: 16, fontWeight: '800', color: c.textPrimary },
    dayTabLabelSelected: { color: c.isDark ? c.background : '#fff' },
    dot: { width: 4, height: 4, borderRadius: 2, backgroundColor: c.accent, marginTop: 3 },
    dotSelected: { backgroundColor: c.isDark ? c.background : 'rgba(255,255,255,0.85)' },
    weekLabel: {
      fontSize: 11, fontWeight: '500', color: c.textMuted,
      textAlign: 'center', paddingVertical: 6,
    },
    content: { flex: 1, paddingTop: 4 },
    dayHeader: {
      fontSize: 13, fontWeight: '700', color: c.textSecondary,
      paddingHorizontal: 16, paddingBottom: 4,
      textTransform: 'uppercase', letterSpacing: 0.5,
    },
    centered: { flex: 1, justifyContent: 'center', alignItems: 'center', gap: 12 },
    loadingText: { color: c.textSecondary, fontSize: 14 },
    errorIcon: { fontSize: 40 },
    errorText: { color: c.textSecondary, fontSize: 15, fontWeight: '600' },
    retryBtn: {
      paddingHorizontal: 24, paddingVertical: 11,
      backgroundColor: c.primary, borderRadius: 12,
    },
    retryBtnText: { color: c.isDark ? c.background : '#fff', fontWeight: '700' },
    emptyDay: { flex: 1, justifyContent: 'center', alignItems: 'center', gap: 8 },
    emptyIcon: { fontSize: 40 },
    emptyDayText: { color: c.textMuted, fontSize: 15, fontWeight: '500' },
    modalOverlay: { flex: 1, backgroundColor: c.overlay, justifyContent: 'flex-end' },
    modalCard: {
      backgroundColor: c.surface,
      borderTopLeftRadius: 24, borderTopRightRadius: 24,
      padding: 24, paddingBottom: 40,
    },
    modalHandle: {
      width: 36, height: 4, borderRadius: 2,
      backgroundColor: c.border, alignSelf: 'center', marginBottom: 20,
    },
    modalSubject: { fontSize: 20, fontWeight: '800', color: c.textPrimary, marginBottom: 8 },
    modalTypePill: {
      alignSelf: 'flex-start', backgroundColor: c.primaryMuted,
      borderRadius: 8, paddingHorizontal: 10, paddingVertical: 4, marginBottom: 16,
    },
    modalTypeText: { fontSize: 12, fontWeight: '700', color: c.primary },
    modalMeta: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 10 },
    modalMetaIcon: { fontSize: 15, width: 20 },
    modalMetaText: { fontSize: 14, color: c.textSecondary, flex: 1 },

    noteSection: { marginTop: 12 },
    noteLabel: {
      fontSize: 12, fontWeight: '700', color: c.textMuted,
      textTransform: 'uppercase', letterSpacing: 0.5, marginBottom: 6,
    },
    noteInput: {
      backgroundColor: c.background,
      borderRadius: 10,
      borderWidth: 1, borderColor: c.border,
      paddingHorizontal: 12, paddingVertical: 10,
      fontSize: 14, color: c.textPrimary,
      minHeight: 60, textAlignVertical: 'top',
    },

    modalClose: {
      marginTop: 20, backgroundColor: c.primary,
      borderRadius: 14, paddingVertical: 15, alignItems: 'center',
    },
    modalCloseText: { color: c.isDark ? c.background : '#fff', fontWeight: '700', fontSize: 16 },
  }), [c]);
}
