import { useRouter } from 'expo-router';
import { useMemo } from 'react';
import { Alert, FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ThemeColors, useThemeColors } from '../../src/components/ui/colors';
import { useCustomEventsStore } from '../../src/store/customEventsStore';
import { CustomEvent } from '../../src/types/schedule';
import { DAYS_SHORT } from '../../src/utils/dateHelpers';

function formatRecurrence(event: CustomEvent): string {
  const r = event.recurrence;
  if (r.type === 'once') return `Jednorazowo · ${r.date}`;
  const days = r.days
    .slice()
    .sort((a, b) => a - b)
    .map((d) => DAYS_SHORT[d])
    .join(', ');
  if (r.type === 'weekly') return `Co tydzień · ${days}`;
  return `Co 2 tyg. ${r.parity === 'even' ? '(parzyste)' : '(nieparzyste)'} · ${days}`;
}

export default function CustomEventsListScreen() {
  const router = useRouter();
  const c = useThemeColors();
  const styles = useStyles(c);
  const { events, removeEvent } = useCustomEventsStore();

  function handleEdit(event: CustomEvent) {
    router.push({ pathname: '/custom-event/new', params: { editId: event.id } });
  }

  function handleDelete(event: CustomEvent) {
    Alert.alert(
      'Usuń kafel',
      `Na pewno usunąć „${event.title}"?`,
      [
        { text: 'Anuluj', style: 'cancel' },
        { text: 'Usuń', style: 'destructive', onPress: () => removeEvent(event.id) },
      ]
    );
  }

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <View style={styles.navBar}>
        <Pressable onPress={() => router.back()}>
          <Text style={styles.navBack}>‹ Wstecz</Text>
        </Pressable>
        <Text style={styles.navTitle}>Własne kafle</Text>
        <Pressable onPress={() => router.push('/custom-event/new')}>
          <Text style={styles.navAdd}>＋</Text>
        </Pressable>
      </View>

      {events.length === 0 ? (
        <View style={styles.empty}>
          <Text style={styles.emptyIcon}>📌</Text>
          <Text style={styles.emptyTitle}>Brak własnych kafli</Text>
          <Text style={styles.emptySub}>
            Dodaj kafel, aby pokazał się w Twoim planie zajęć.
          </Text>
          <Pressable
            style={styles.primaryBtn}
            onPress={() => router.push('/custom-event/new')}
          >
            <Text style={styles.primaryBtnText}>Dodaj pierwszy kafel</Text>
          </Pressable>
        </View>
      ) : (
        <FlatList
          data={events}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.listContent}
          renderItem={({ item }) => (
            <View style={[styles.card, { borderLeftColor: item.color }]}>
              <Text style={styles.cardTitle} numberOfLines={1}>{item.title}</Text>
              <Text style={styles.cardMeta}>
                {item.startTime}–{item.endTime}
              </Text>
              <Text style={styles.cardMeta}>{formatRecurrence(item)}</Text>
              {item.location ? (
                <Text style={styles.cardMeta}>📍 {item.location}</Text>
              ) : null}

              <View style={styles.actions}>
                <Pressable
                  style={[styles.actionBtn, styles.editBtn]}
                  onPress={() => handleEdit(item)}
                >
                  <Text style={styles.editBtnText}>Edytuj</Text>
                </Pressable>
                <Pressable
                  style={[styles.actionBtn, styles.deleteBtn]}
                  onPress={() => handleDelete(item)}
                >
                  <Text style={styles.deleteBtnText}>Usuń</Text>
                </Pressable>
              </View>
            </View>
          )}
        />
      )}
    </SafeAreaView>
  );
}

function useStyles(c: ThemeColors) {
  return useMemo(() => StyleSheet.create({
    container: { flex: 1, backgroundColor: c.background },
    navBar: {
      flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
      paddingHorizontal: 20, paddingVertical: 14,
      backgroundColor: c.surface,
      borderBottomWidth: 1, borderBottomColor: c.border,
    },
    navBack: { fontSize: 16, color: c.primary, fontWeight: '600' },
    navTitle: { fontSize: 17, fontWeight: '700', color: c.textPrimary },
    navAdd: { fontSize: 24, color: c.primary, fontWeight: '600' },

    empty: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 32, gap: 8 },
    emptyIcon: { fontSize: 48, marginBottom: 8 },
    emptyTitle: { fontSize: 18, fontWeight: '700', color: c.textPrimary },
    emptySub: { fontSize: 14, color: c.textSecondary, textAlign: 'center', marginBottom: 16 },
    primaryBtn: {
      backgroundColor: c.primary,
      paddingHorizontal: 24, paddingVertical: 12,
      borderRadius: 12,
    },
    primaryBtnText: { color: c.isDark ? c.background : '#fff', fontWeight: '700', fontSize: 15 },

    listContent: { padding: 16, paddingBottom: 32, gap: 10 },
    card: {
      backgroundColor: c.surface,
      borderRadius: 12,
      borderWidth: 1, borderColor: c.border,
      borderLeftWidth: 4,
      padding: 14,
    },
    cardTitle: { fontSize: 16, fontWeight: '700', color: c.textPrimary, marginBottom: 4 },
    cardMeta: { fontSize: 13, color: c.textSecondary, marginTop: 2 },

    actions: { flexDirection: 'row', gap: 8, marginTop: 12 },
    actionBtn: {
      flex: 1,
      paddingVertical: 10,
      borderRadius: 10,
      alignItems: 'center',
      borderWidth: 1.5,
    },
    editBtn: { borderColor: c.primary, backgroundColor: c.primaryMuted },
    editBtnText: { color: c.primary, fontWeight: '700', fontSize: 14 },
    deleteBtn: { borderColor: c.error, backgroundColor: 'transparent' },
    deleteBtnText: { color: c.error, fontWeight: '700', fontSize: 14 },
  }), [c]);
}
