import { useMemo } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { getNoteKey, useNotesStore } from '../../store/notesStore';
import { ScheduleEntry } from '../../types/schedule';
import { timeToMinutes } from '../../utils/dateHelpers';
import { getActivityColorsFor, shadow, ThemeColors, useThemeColors } from '../ui/colors';

export const SLOT_HEIGHT = 64;
export const DAY_START_HOUR = 7;

type Props = {
  entry: ScheduleEntry;
  onPress?: (entry: ScheduleEntry) => void;
};

export function ActivityCard({ entry, onPress }: Props) {
  const c = useThemeColors();
  const styles = useStyles(c);

  const userNote = useNotesStore((s) => s.notes[getNoteKey(entry)]);
  const hasNote = Boolean(userNote || entry.note);

  const { ink, bg } = entry.color
    ? { ink: entry.color, bg: faintBgFor(entry.color, c.isDark) }
    : getActivityColorsFor(entry.type, c);

  const startMin = timeToMinutes(entry.startTime) - DAY_START_HOUR * 60;
  const endMin   = timeToMinutes(entry.endTime)   - DAY_START_HOUR * 60;
  const top    = (startMin / 60) * SLOT_HEIGHT;
  const height = Math.max(((endMin - startMin) / 60) * SLOT_HEIGHT, 36);

  const isShort = height < 52;

  return (
    <Pressable
      style={[styles.card, shadow.sm, { top, height, borderLeftColor: ink, backgroundColor: bg }]}
      onPress={() => onPress?.(entry)}
    >
      <View style={styles.headerRow}>
        <Text style={[styles.timeText, { color: ink }]} numberOfLines={1}>
          {entry.startTime}–{entry.endTime}
        </Text>
        {!isShort && (
          <View style={[styles.typeBadge, { backgroundColor: ink }]}>
            <Text style={styles.typeBadgeText} numberOfLines={1}>{entry.type}</Text>
          </View>
        )}
      </View>

      <Text
        style={[styles.subjectText, { color: c.textPrimary }]}
        numberOfLines={isShort ? 1 : 2}
      >
        {entry.subject}
      </Text>

      {!isShort && entry.room && (
        <Text style={styles.metaText} numberOfLines={1}>📍 {entry.room}</Text>
      )}
      {height > 80 && entry.teacher && (
        <Text style={styles.metaText} numberOfLines={1}>👤 {entry.teacher}</Text>
      )}

      {hasNote && (
        <View style={[styles.noteBadge, { backgroundColor: ink }]}>
          <Text style={styles.noteBadgeText}>📝</Text>
        </View>
      )}
    </Pressable>
  );
}

function faintBgFor(hex: string, isDark: boolean): string {
  if (isDark) {
    // For dark theme — translucent overlay of the ink color
    const rgb = hexToRgb(hex);
    if (rgb) return `rgba(${rgb.r}, ${rgb.g}, ${rgb.b}, 0.16)`;
    return 'rgba(148,163,184,0.16)';
  }
  // Light theme — predefined pale tints
  const map: Record<string, string> = {
    '#1D4ED8': '#EFF6FF', '#15803D': '#F0FDF4', '#7E22CE': '#FAF5FF',
    '#C2410C': '#FFF7ED', '#B45309': '#FFFBEB', '#0369A1': '#F0F9FF',
    '#065F46': '#ECFDF5', '#9D174D': '#FDF2F8', '#003B7A': '#EFF6FF',
    '#2D6A4F': '#F0FDF4', '#7B2D8B': '#FAF5FF', '#C05621': '#FFF7ED',
    '#2B6CB0': '#EFF6FF', '#4A5568': '#F8FAFC',
  };
  return map[hex] ?? '#F8FAFC';
}

function hexToRgb(hex: string): { r: number; g: number; b: number } | null {
  const m = hex.replace('#', '').match(/^([0-9a-f]{6})$/i);
  if (!m) return null;
  const n = parseInt(m[1], 16);
  return { r: (n >> 16) & 255, g: (n >> 8) & 255, b: n & 255 };
}

function useStyles(c: ThemeColors) {
  return useMemo(() => StyleSheet.create({
    card: {
      position: 'absolute',
      left: 3, right: 3,
      borderRadius: 8,
      borderLeftWidth: 3,
      paddingHorizontal: 8,
      paddingVertical: 5,
      overflow: 'hidden',
    },
    headerRow: {
      flexDirection: 'row', alignItems: 'center',
      justifyContent: 'space-between', marginBottom: 2,
    },
    timeText: { fontSize: 10, fontWeight: '600', flex: 1 },
    typeBadge: {
      borderRadius: 4, paddingHorizontal: 5, paddingVertical: 2,
      marginLeft: 4, maxWidth: 80,
    },
    typeBadgeText: {
      fontSize: 9, fontWeight: '700', color: '#fff',
      textTransform: 'uppercase', letterSpacing: 0.3,
    },
    subjectText: { fontSize: 12, fontWeight: '700', lineHeight: 16 },
    metaText: { fontSize: 10, color: c.textSecondary, marginTop: 2 },
    noteBadge: {
      position: 'absolute',
      bottom: 4,
      right: 4,
      width: 26,
      height: 26,
      borderRadius: 13,
      alignItems: 'center',
      justifyContent: 'center',
    },
    noteBadgeText: { fontSize: 14, lineHeight: 16 },
  }), [c]);
}
