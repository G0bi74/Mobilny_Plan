import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Colors, getActivityColor } from '../ui/colors';
import { ScheduleEntry } from '../../types/schedule';
import { timeToMinutes } from '../../utils/dateHelpers';

const SLOT_HEIGHT = 64; // px per hour
const DAY_START_HOUR = 7;

type Props = {
  entry: ScheduleEntry;
  onPress?: (entry: ScheduleEntry) => void;
};

export function ActivityCard({ entry, onPress }: Props) {
  const color = entry.color ?? getActivityColor(entry.type);
  const startMin = timeToMinutes(entry.startTime) - DAY_START_HOUR * 60;
  const endMin = timeToMinutes(entry.endTime) - DAY_START_HOUR * 60;
  const top = (startMin / 60) * SLOT_HEIGHT;
  const height = Math.max(((endMin - startMin) / 60) * SLOT_HEIGHT, 32);

  return (
    <Pressable
      style={[styles.card, { top, height, borderLeftColor: color }]}
      onPress={() => onPress?.(entry)}
    >
      <Text style={styles.timeText} numberOfLines={1}>
        {entry.startTime}–{entry.endTime}
      </Text>
      <Text style={styles.subjectText} numberOfLines={2}>
        {entry.subject}
      </Text>
      {height > 52 && entry.room ? (
        <Text style={styles.roomText} numberOfLines={1}>{entry.room}</Text>
      ) : null}
      {height > 68 && entry.teacher ? (
        <Text style={styles.teacherText} numberOfLines={1}>{entry.teacher}</Text>
      ) : null}
    </Pressable>
  );
}

export { SLOT_HEIGHT, DAY_START_HOUR };

const styles = StyleSheet.create({
  card: {
    position: 'absolute',
    left: 2,
    right: 2,
    borderRadius: 6,
    backgroundColor: '#F0F6FF',
    borderLeftWidth: 4,
    paddingHorizontal: 6,
    paddingVertical: 4,
    overflow: 'hidden',
  },
  timeText: { fontSize: 10, color: Colors.textMuted, fontWeight: '500' },
  subjectText: { fontSize: 12, fontWeight: '700', color: Colors.textPrimary, marginTop: 1 },
  roomText: { fontSize: 11, color: Colors.textSecondary, marginTop: 1 },
  teacherText: { fontSize: 10, color: Colors.textMuted, marginTop: 1 },
});
