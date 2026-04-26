import { useRouter } from 'expo-router';
import { useState } from 'react';
import {
  ActivityIndicator,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Colors } from '../../src/components/ui/colors';
import { DayColumn } from '../../src/components/schedule/DayColumn';
import { useSchedule } from '../../src/hooks/useSchedule';
import { useUserStore } from '../../src/store/userStore';
import { ScheduleEntry } from '../../src/types/schedule';
import { DAYS_PL, DAYS_SHORT, addDays, getWeekStart } from '../../src/utils/dateHelpers';
import { getEntriesForDay } from '../../src/utils/scheduleBuilder';

export default function ScheduleScreen() {
  const router = useRouter();
  const { studentYearName, teacherName, roomName, mode } = useUserStore();
  const profileLabel = studentYearName ?? teacherName ?? roomName ?? '';

  const [selectedDay, setSelectedDay] = useState(() => {
    const d = new Date().getDay();
    return d === 0 ? 4 : d === 6 ? 4 : d - 1; // Mon=0..Fri=4, clamp to weekdays
  });
  const [weekStart, setWeekStart] = useState(() => getWeekStart(new Date()));
  const [viewMode, setViewMode] = useState<'day' | 'week'>('day');
  const [selectedEntry, setSelectedEntry] = useState<ScheduleEntry | null>(null);

  const { entries, isLoading, isError, refetch } = useSchedule(weekStart);

  function prevWeek() {
    setWeekStart((d) => addDays(d, -7));
  }
  function nextWeek() {
    setWeekStart((d) => addDays(d, 7));
  }
  function goToday() {
    setWeekStart(getWeekStart(new Date()));
    const d = new Date().getDay();
    setSelectedDay(d === 0 ? 4 : d === 6 ? 4 : d - 1);
  }

  const weekLabel = (() => {
    const end = addDays(weekStart, 4);
    const fmt = (d: Date) =>
      `${d.getDate().toString().padStart(2, '0')}.${(d.getMonth() + 1).toString().padStart(2, '0')}`;
    return `${fmt(weekStart)} – ${fmt(end)} ${weekStart.getFullYear()}`;
  })();

  const dayEntries = getEntriesForDay(entries, selectedDay);

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      {/* Header */}
      <View style={styles.header}>
        <View style={styles.headerTop}>
          <View>
            <Text style={styles.profileLabel} numberOfLines={1}>{profileLabel}</Text>
            <Text style={styles.weekLabel}>{weekLabel}</Text>
          </View>
          <View style={styles.headerActions}>
            <Pressable style={styles.iconBtn} onPress={goToday}>
              <Text style={styles.iconBtnText}>Dziś</Text>
            </Pressable>
            <Pressable
              style={styles.iconBtn}
              onPress={() => router.push('/custom-event/new')}
            >
              <Text style={styles.iconBtnText}>+ Kafel</Text>
            </Pressable>
          </View>
        </View>

        {/* Week navigation */}
        <View style={styles.weekNav}>
          <Pressable style={styles.navArrow} onPress={prevWeek}>
            <Text style={styles.navArrowText}>‹</Text>
          </Pressable>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.daysScroll}>
            {DAYS_SHORT.map((day, i) => {
              const dayDate = addDays(weekStart, i);
              const isToday =
                dayDate.toDateString() === new Date().toDateString();
              const isSelected = selectedDay === i;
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
                  <Text
                    style={[
                      styles.dayTabLabel,
                      isSelected && styles.dayTabLabelSelected,
                    ]}
                  >
                    {day}
                  </Text>
                  <Text
                    style={[
                      styles.dayTabDate,
                      isSelected && styles.dayTabLabelSelected,
                    ]}
                  >
                    {dayDate.getDate()}
                  </Text>
                  {getEntriesForDay(entries, i).length > 0 && (
                    <View
                      style={[styles.dot, isSelected && styles.dotSelected]}
                    />
                  )}
                </Pressable>
              );
            })}
          </ScrollView>
          <Pressable style={styles.navArrow} onPress={nextWeek}>
            <Text style={styles.navArrowText}>›</Text>
          </Pressable>
        </View>
      </View>

      {/* Content */}
      {isLoading ? (
        <View style={styles.centered}>
          <ActivityIndicator color={Colors.primary} size="large" />
          <Text style={styles.loadingText}>Pobieranie planu...</Text>
        </View>
      ) : isError ? (
        <View style={styles.centered}>
          <Text style={styles.errorText}>Błąd pobierania planu.</Text>
          <Pressable style={styles.retryBtn} onPress={() => refetch()}>
            <Text style={styles.retryBtnText}>Spróbuj ponownie</Text>
          </Pressable>
        </View>
      ) : (
        <View style={styles.content}>
          <Text style={styles.dayHeader}>{DAYS_PL[selectedDay]}</Text>
          {dayEntries.length === 0 ? (
            <View style={styles.emptyDay}>
              <Text style={styles.emptyDayText}>Brak zajęć</Text>
            </View>
          ) : (
            <DayColumn entries={dayEntries} onPressEntry={setSelectedEntry} />
          )}
        </View>
      )}

      {/* Entry detail modal */}
      <Modal
        visible={!!selectedEntry}
        transparent
        animationType="slide"
        onRequestClose={() => setSelectedEntry(null)}
      >
        <Pressable style={styles.modalOverlay} onPress={() => setSelectedEntry(null)}>
          <View style={styles.modalCard}>
            {selectedEntry && (
              <>
                <Text style={styles.modalSubject}>{selectedEntry.subject}</Text>
                <Text style={styles.modalType}>{selectedEntry.type}</Text>
                <Text style={styles.modalTime}>
                  {DAYS_PL[selectedEntry.day]}, {selectedEntry.startTime}–{selectedEntry.endTime}
                </Text>
                {selectedEntry.room && (
                  <Text style={styles.modalDetail}>📍 {selectedEntry.room}</Text>
                )}
                {selectedEntry.teacher && (
                  <Text style={styles.modalDetail}>👤 {selectedEntry.teacher}</Text>
                )}
                {selectedEntry.note && (
                  <Text style={styles.modalDetail}>📝 {selectedEntry.note}</Text>
                )}
                <Pressable
                  style={styles.modalClose}
                  onPress={() => setSelectedEntry(null)}
                >
                  <Text style={styles.modalCloseText}>Zamknij</Text>
                </Pressable>
              </>
            )}
          </View>
        </Pressable>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  header: {
    backgroundColor: Colors.surface,
    paddingHorizontal: 16,
    paddingBottom: 8,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  headerTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    paddingTop: 12,
    paddingBottom: 8,
  },
  profileLabel: { fontSize: 16, fontWeight: '700', color: Colors.primary, maxWidth: 200 },
  weekLabel: { fontSize: 12, color: Colors.textSecondary, marginTop: 2 },
  headerActions: { flexDirection: 'row', gap: 8 },
  iconBtn: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: Colors.border,
    backgroundColor: Colors.background,
  },
  iconBtnText: { fontSize: 13, fontWeight: '600', color: Colors.primary },
  weekNav: { flexDirection: 'row', alignItems: 'center' },
  navArrow: { padding: 8 },
  navArrowText: { fontSize: 22, color: Colors.primary, fontWeight: '600' },
  daysScroll: { flex: 1 },
  dayTab: {
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 10,
    marginHorizontal: 2,
    minWidth: 44,
  },
  dayTabSelected: { backgroundColor: Colors.primary },
  dayTabToday: { backgroundColor: '#EBF4FF' },
  dayTabLabel: { fontSize: 11, fontWeight: '600', color: Colors.textSecondary },
  dayTabDate: { fontSize: 15, fontWeight: '700', color: Colors.textPrimary },
  dayTabLabelSelected: { color: '#fff' },
  dot: {
    width: 4,
    height: 4,
    borderRadius: 2,
    backgroundColor: Colors.accent,
    marginTop: 2,
  },
  dotSelected: { backgroundColor: '#fff' },
  content: { flex: 1, paddingTop: 8 },
  dayHeader: {
    fontSize: 14,
    fontWeight: '700',
    color: Colors.textSecondary,
    paddingHorizontal: 16,
    paddingBottom: 4,
  },
  centered: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  loadingText: { marginTop: 12, color: Colors.textSecondary },
  errorText: { color: Colors.error, marginBottom: 16 },
  retryBtn: {
    paddingHorizontal: 24,
    paddingVertical: 10,
    backgroundColor: Colors.primary,
    borderRadius: 10,
  },
  retryBtnText: { color: '#fff', fontWeight: '700' },
  emptyDay: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  emptyDayText: { color: Colors.textMuted, fontSize: 16 },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.4)',
    justifyContent: 'flex-end',
  },
  modalCard: {
    backgroundColor: Colors.surface,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    padding: 24,
    paddingBottom: 40,
  },
  modalSubject: { fontSize: 20, fontWeight: '800', color: Colors.textPrimary },
  modalType: {
    fontSize: 13,
    color: Colors.textSecondary,
    marginTop: 4,
    marginBottom: 12,
  },
  modalTime: { fontSize: 15, fontWeight: '600', color: Colors.primary, marginBottom: 8 },
  modalDetail: { fontSize: 14, color: Colors.textSecondary, marginTop: 6 },
  modalClose: {
    marginTop: 24,
    backgroundColor: Colors.primary,
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: 'center',
  },
  modalCloseText: { color: '#fff', fontWeight: '700', fontSize: 16 },
});
