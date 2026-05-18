import { useEffect, useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { ScheduleEntry } from '../../types/schedule';
import {
  formatTimeUntil,
  getNowMinutes,
  getTodayWeekday,
  timeToMinutes,
} from '../../utils/dateHelpers';
import { getActivityColorsFor, ThemeColors, useThemeColors } from '../ui/colors';

type Props = {
  entries: ScheduleEntry[];
  onPress?: (entry: ScheduleEntry) => void;
};

type Status =
  | { kind: 'current'; entry: ScheduleEntry; endsInMin: number }
  | { kind: 'upcoming'; entry: ScheduleEntry; startsInMin: number };

function computeStatus(entries: ScheduleEntry[]): Status | null {
  const today = getTodayWeekday();
  if (today > 4) return null; // weekend

  const nowMin = getNowMinutes();

  const todayEntries = entries
    .filter((e) => e.day === today)
    .sort((a, b) => a.startTime.localeCompare(b.startTime));

  for (const entry of todayEntries) {
    const start = timeToMinutes(entry.startTime);
    const end = timeToMinutes(entry.endTime);
    if (nowMin >= start && nowMin < end) {
      return { kind: 'current', entry, endsInMin: end - nowMin };
    }
    if (start > nowMin) {
      return { kind: 'upcoming', entry, startsInMin: start - nowMin };
    }
  }
  return null;
}

export function NextClassBanner({ entries, onPress }: Props) {
  const c = useThemeColors();
  const styles = useStyles(c);

  // Re-render co minutę żeby timer się aktualizował
  const [, setTick] = useState(0);
  useEffect(() => {
    const id = setInterval(() => setTick((t) => t + 1), 60_000);
    return () => clearInterval(id);
  }, []);

  const status = computeStatus(entries);
  if (!status) return null;

  const { entry } = status;
  const { ink, bg } = getActivityColorsFor(entry.type, c);

  const isCurrent = status.kind === 'current';
  const labelText = isCurrent ? 'Teraz' : 'Następnie';
  const timeText = isCurrent
    ? `kończy się ${formatTimeUntil(status.endsInMin)}`
    : formatTimeUntil(status.startsInMin);

  return (
    <Pressable
      style={({ pressed }) => [
        styles.banner,
        { backgroundColor: bg, borderLeftColor: ink },
        pressed && styles.bannerPressed,
      ]}
      onPress={() => onPress?.(entry)}
    >
      <View style={styles.row}>
        <Text style={[styles.label, { color: ink }]}>{labelText}</Text>
        <Text style={[styles.time, { color: ink }]}>· {timeText}</Text>
      </View>
      <Text style={styles.subject} numberOfLines={1}>{entry.subject}</Text>
      <View style={styles.metaRow}>
        <Text style={styles.meta} numberOfLines={1}>
          {entry.startTime}–{entry.endTime}
          {entry.room ? `  ·  ${entry.room}` : ''}
        </Text>
      </View>
    </Pressable>
  );
}

function useStyles(c: ThemeColors) {
  return useMemo(() => StyleSheet.create({
    banner: {
      marginHorizontal: 16,
      marginTop: 8,
      marginBottom: 4,
      paddingVertical: 10,
      paddingHorizontal: 14,
      borderRadius: 12,
      borderLeftWidth: 3,
    },
    bannerPressed: { opacity: 0.75 },
    row: { flexDirection: 'row', alignItems: 'center', gap: 6 },
    label: { fontSize: 11, fontWeight: '800', textTransform: 'uppercase', letterSpacing: 0.6 },
    time: { fontSize: 11, fontWeight: '600' },
    subject: {
      fontSize: 15,
      fontWeight: '800',
      color: c.textPrimary,
      marginTop: 3,
    },
    metaRow: { marginTop: 2 },
    meta: { fontSize: 12, color: c.textSecondary },
  }), [c]);
}
