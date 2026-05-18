import { useQuery } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import { useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { scrapeStudentPlan } from '../../src/api/htmlScraper';
import { getActivityColorsFor, ThemeColors, useThemeColors } from '../../src/components/ui/colors';
import { useEventVisibilityStore } from '../../src/store/eventVisibilityStore';
import { useUserStore } from '../../src/store/userStore';
import { ScrapedEvent } from '../../src/types/schedule';

const DAYS = ['Pon', 'Wt', 'Śr', 'Czw', 'Pt'];

export default function GroupPickerScreen() {
  const router = useRouter();
  const c = useThemeColors();
  const styles = useStyles(c);

  const { studentYearId, studentYearName, setGroupPickerDone } = useUserStore();
  const { hiddenEventIds, toggleEvent } = useEventVisibilityStore();
  const [activeDay, setActiveDay] = useState(0);

  const { data: events = [], isLoading, isError } = useQuery({
    queryKey: ['activities', 'student', studentYearId],
    queryFn: () => scrapeStudentPlan(studentYearId!),
    enabled: Boolean(studentYearId),
    staleTime: 1000 * 60 * 30,
    gcTime: 1000 * 60 * 60 * 24,
  });

  const dayEvents = events
    .filter((e) => e.day === activeDay)
    .sort((a, b) => a.startTime.localeCompare(b.startTime));

  const hiddenSet = new Set(hiddenEventIds);
  const visibleCount = events.filter((e) => !hiddenSet.has(e.id)).length;

  function handleConfirm() {
    setGroupPickerDone();
    router.replace('/(tabs)');
  }

  if (isLoading) {
    return (
      <SafeAreaView style={[styles.container, styles.centered]}>
        <ActivityIndicator color={c.primary} size="large" />
        <Text style={styles.loadingText}>Pobieranie planu dla {studentYearName}...</Text>
      </SafeAreaView>
    );
  }

  if (isError) {
    return (
      <SafeAreaView style={[styles.container, styles.centered]}>
        <Text style={styles.errorText}>Błąd połączenia z serwerem UMCS.</Text>
        <Pressable style={styles.primaryBtn} onPress={handleConfirm}>
          <Text style={styles.primaryBtnText}>Przejdź dalej</Text>
        </Pressable>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Wybierz swoje zajęcia</Text>
        <Text style={styles.subtitle}>{studentYearName}</Text>
        <Text style={styles.hint}>Dotknij kafelek, żeby ukryć zajęcia z planu</Text>
      </View>

      <View style={styles.dayTabs}>
        {DAYS.map((label, idx) => {
          const count = events.filter((e) => e.day === idx).length;
          return (
            <Pressable
              key={idx}
              style={[styles.dayTab, activeDay === idx && styles.dayTabActive]}
              onPress={() => setActiveDay(idx)}
            >
              <Text style={[styles.dayTabText, activeDay === idx && styles.dayTabTextActive]}>
                {label}
              </Text>
              {count > 0 && (
                <View style={[styles.dayBadge, activeDay === idx && styles.dayBadgeActive]}>
                  <Text style={[styles.dayBadgeText, activeDay === idx && styles.dayBadgeTextActive]}>
                    {count}
                  </Text>
                </View>
              )}
            </Pressable>
          );
        })}
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent}>
        {dayEvents.length === 0 ? (
          <Text style={styles.emptyText}>Brak zajęć w ten dzień</Text>
        ) : (
          dayEvents.map((event) => (
            <EventTile
              key={event.id}
              event={event}
              hidden={hiddenSet.has(event.id)}
              onPress={() => toggleEvent(event.id)}
            />
          ))
        )}
      </ScrollView>

      <View style={styles.footer}>
        <Text style={styles.footerCount}>
          {visibleCount} z {events.length} zajęć widocznych
        </Text>
        <Pressable style={styles.primaryBtn} onPress={handleConfirm}>
          <Text style={styles.primaryBtnText}>Gotowe</Text>
        </Pressable>
      </View>
    </SafeAreaView>
  );
}

function EventTile({
  event, hidden, onPress,
}: {
  event: ScrapedEvent;
  hidden: boolean;
  onPress: () => void;
}) {
  const c = useThemeColors();
  const styles = useStyles(c);
  const { ink } = getActivityColorsFor(event.typeName, c);
  return (
    <TouchableOpacity
      style={[styles.tile, hidden && styles.tileHidden]}
      onPress={onPress}
      activeOpacity={0.7}
    >
      <View style={[styles.tileAccent, { backgroundColor: hidden ? c.textMuted : ink }]} />
      <View style={styles.tileBody}>
        <View style={styles.tileRow}>
          <Text style={[styles.tileTime, hidden && styles.textDimmed]}>
            {event.startTime}–{event.endTime}
          </Text>
          <View style={[styles.typeBadge, { backgroundColor: hidden ? c.textMuted : ink }]}>
            <Text style={styles.typeBadgeText}>{event.typeName}</Text>
          </View>
          {event.totalGroups > 1 && (
            <Text style={[styles.groupLabel, hidden && styles.textDimmed]}>
              gr. {event.group}/{event.totalGroups}
            </Text>
          )}
        </View>
        <Text style={[styles.tileSubject, hidden && styles.textDimmed]} numberOfLines={2}>
          {event.subject}
        </Text>
        {event.teacher ? (
          <Text style={[styles.tileMeta, hidden && styles.textDimmed]}>{event.teacher}</Text>
        ) : null}
        {event.room ? (
          <Text style={[styles.tileMeta, hidden && styles.textDimmed]}>Sala: {event.room}</Text>
        ) : null}
      </View>
      <Text style={[styles.tileIcon, hidden && styles.tileIconHidden]}>
        {hidden ? '✕' : '✓'}
      </Text>
    </TouchableOpacity>
  );
}

function useStyles(c: ThemeColors) {
  return useMemo(() => StyleSheet.create({
    container: { flex: 1, backgroundColor: c.background },
    centered: { justifyContent: 'center', alignItems: 'center' },

    header: { paddingHorizontal: 20, paddingTop: 20, paddingBottom: 8 },
    title: { fontSize: 22, fontWeight: '800', color: c.primary },
    subtitle: { fontSize: 13, color: c.textSecondary, marginTop: 2 },
    hint: { fontSize: 12, color: c.textMuted, marginTop: 4 },

    dayTabs: {
      flexDirection: 'row',
      paddingHorizontal: 12, paddingVertical: 8, gap: 6,
      borderBottomWidth: 1, borderBottomColor: c.border,
    },
    dayTab: { flex: 1, alignItems: 'center', paddingVertical: 8, borderRadius: 8, gap: 4 },
    dayTabActive: { backgroundColor: c.primary },
    dayTabText: { fontSize: 12, fontWeight: '700', color: c.textSecondary },
    dayTabTextActive: { color: c.isDark ? c.background : '#fff' },
    dayBadge: {
      backgroundColor: c.border, borderRadius: 10,
      paddingHorizontal: 5, paddingVertical: 1,
      minWidth: 18, alignItems: 'center',
    },
    dayBadgeActive: { backgroundColor: 'rgba(255,255,255,0.3)' },
    dayBadgeText: { fontSize: 10, fontWeight: '700', color: c.textSecondary },
    dayBadgeTextActive: { color: c.isDark ? c.background : '#fff' },

    scrollContent: { padding: 12, paddingBottom: 100, gap: 8 },
    emptyText: { textAlign: 'center', color: c.textMuted, marginTop: 40 },

    tile: {
      flexDirection: 'row', alignItems: 'stretch',
      backgroundColor: c.surface, borderRadius: 10,
      borderWidth: 1, borderColor: c.border, overflow: 'hidden',
    },
    tileHidden: { opacity: 0.35 },
    tileAccent: { width: 4 },
    tileBody: { flex: 1, padding: 10, gap: 3 },
    tileRow: { flexDirection: 'row', alignItems: 'center', gap: 6, flexWrap: 'wrap' },
    tileTime: { fontSize: 13, fontWeight: '700', color: c.textPrimary },
    tileSubject: { fontSize: 14, fontWeight: '600', color: c.textPrimary },
    tileMeta: { fontSize: 12, color: c.textSecondary },
    textDimmed: { color: c.textMuted },
    groupLabel: { fontSize: 11, color: c.textSecondary },
    typeBadge: { borderRadius: 4, paddingHorizontal: 6, paddingVertical: 2 },
    typeBadgeText: { color: '#fff', fontSize: 10, fontWeight: '700' },
    tileIcon: {
      width: 36, paddingRight: 4, fontSize: 16,
      color: c.success,
      textAlignVertical: 'center', textAlign: 'center',
      alignSelf: 'center',
    },
    tileIconHidden: { color: c.error },

    footer: {
      position: 'absolute', bottom: 0, left: 0, right: 0,
      flexDirection: 'row', alignItems: 'center',
      padding: 16, paddingBottom: 32,
      backgroundColor: c.surface,
      borderTopWidth: 1, borderTopColor: c.border,
      gap: 12,
    },
    footerCount: { flex: 1, fontSize: 13, color: c.textSecondary },
    primaryBtn: {
      backgroundColor: c.primary, paddingHorizontal: 24, paddingVertical: 13,
      borderRadius: 12, alignItems: 'center',
    },
    primaryBtnText: { color: c.isDark ? c.background : '#fff', fontWeight: '700', fontSize: 15 },

    loadingText: { marginTop: 16, color: c.textSecondary },
    errorText: { color: c.error, marginBottom: 20, textAlign: 'center', paddingHorizontal: 24 },
  }), [c]);
}
