import { useMemo } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { ScheduleEntry } from '../../types/schedule';
import { ThemeColors, useThemeColors } from '../ui/colors';
import { ActivityCard, DAY_START_HOUR, SLOT_HEIGHT } from './ActivityCard';

const DAY_END_HOUR = 21;
const TOTAL_HOURS = DAY_END_HOUR - DAY_START_HOUR;
const TIME_LABEL_WIDTH = 40;

type Props = {
  entries: ScheduleEntry[];
  onPressEntry?: (entry: ScheduleEntry) => void;
};

export function DayColumn({ entries, onPressEntry }: Props) {
  const c = useThemeColors();
  const styles = useStyles(c);
  const hours = Array.from({ length: TOTAL_HOURS + 1 }, (_, i) => DAY_START_HOUR + i);

  return (
    <ScrollView style={styles.scroll} showsVerticalScrollIndicator={false}>
      <View style={styles.container}>
        <View style={styles.timeLabels}>
          {hours.map((h) => (
            <View key={h} style={[styles.timeSlot, { height: SLOT_HEIGHT }]}>
              <Text style={styles.timeLabel}>{String(h).padStart(2, '0')}:00</Text>
            </View>
          ))}
        </View>

        <View style={styles.gridArea}>
          {hours.map((h) => (
            <View key={h} style={[styles.gridLine, { top: (h - DAY_START_HOUR) * SLOT_HEIGHT }]} />
          ))}
          {entries.map((entry) => (
            <ActivityCard key={entry.id} entry={entry} onPress={onPressEntry} />
          ))}
        </View>
      </View>
    </ScrollView>
  );
}

function useStyles(c: ThemeColors) {
  return useMemo(() => StyleSheet.create({
    scroll: { flex: 1 },
    container: {
      flexDirection: 'row',
      height: TOTAL_HOURS * SLOT_HEIGHT + SLOT_HEIGHT,
    },
    timeLabels: { width: TIME_LABEL_WIDTH },
    timeSlot: { justifyContent: 'flex-start', paddingTop: 2 },
    timeLabel: { fontSize: 10, color: c.textMuted, textAlign: 'right', paddingRight: 6 },
    gridArea: {
      flex: 1,
      position: 'relative',
      borderLeftWidth: 1,
      borderLeftColor: c.border,
    },
    gridLine: {
      position: 'absolute',
      left: 0, right: 0,
      height: 1,
      backgroundColor: c.borderLight,
    },
  }), [c]);
}
