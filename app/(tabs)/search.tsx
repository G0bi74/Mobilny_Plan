import { useQuery } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import { useMemo, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { fetchRoomsList } from '../../src/api/rooms';
import { fetchTeachersList } from '../../src/api/teachers';
import { ThemeColors, useThemeColors } from '../../src/components/ui/colors';
import { useFreeRooms } from '../../src/hooks/useFreeRooms';
import { usePinnedStore } from '../../src/store/pinnedStore';
import { minutesToTime } from '../../src/utils/dateHelpers';

type SearchMode = 'teacher' | 'room' | 'free';

export default function SearchScreen() {
  const router = useRouter();
  const c = useThemeColors();
  const styles = useStyles(c);

  const [mode, setMode] = useState<SearchMode>('teacher');
  const [query, setQuery] = useState('');
  const { pinned, unpin } = usePinnedStore();
  const freeRoomsState = useFreeRooms();

  const teachersQuery = useQuery({
    queryKey: ['teachers_list'],
    queryFn: fetchTeachersList,
    enabled: mode === 'teacher',
    staleTime: 1000 * 60 * 30,
  });
  const roomsQuery = useQuery({
    queryKey: ['rooms_list'],
    queryFn: fetchRoomsList,
    enabled: mode === 'room',
    staleTime: 1000 * 60 * 30,
  });

  const teachers = teachersQuery.data ?? [];
  const rooms = roomsQuery.data ?? [];
  const isLoading = mode === 'teacher' ? teachersQuery.isLoading : roomsQuery.isLoading;

  const filteredTeachers = teachers.filter((t) =>
    `${t.last_name} ${t.first_name}`.toLowerCase().includes(query.toLowerCase())
  );
  const filteredRooms = rooms.filter((r) =>
    r.name.toLowerCase().includes(query.toLowerCase())
  );

  function openPlan(entryMode: 'teacher' | 'room', id: number, label: string) {
    router.push({ pathname: '/plan-preview', params: { mode: entryMode, id: String(id), label } });
  }

  const pinnedForMode = pinned.filter((p) => p.mode === mode);

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <Text style={styles.title}>Wyszukiwarka</Text>

      <View style={styles.modeRow}>
        {(['teacher', 'room', 'free'] as SearchMode[]).map((m) => {
          const active = mode === m;
          const label =
            m === 'teacher' ? '👤 Prowadzący' :
            m === 'room'    ? '🚪 Sala' :
                              '🔓 Wolne';
          return (
            <Pressable
              key={m}
              style={[styles.modeBtn, active && styles.modeBtnActive]}
              onPress={() => { setMode(m); setQuery(''); }}
            >
              <Text style={[styles.modeBtnText, active && styles.modeBtnTextActive]}>
                {label}
              </Text>
            </Pressable>
          );
        })}
      </View>

      {pinnedForMode.length > 0 && (
        <View style={styles.pinnedSection}>
          <Text style={styles.pinnedTitle}>Przypięte</Text>
          {pinnedForMode.map((p) => (
            <View key={p.id} style={styles.pinnedItem}>
              <Pressable style={styles.pinnedLabel} onPress={() => openPlan(p.mode, p.entityId, p.label)}>
                <Text style={styles.pinnedStar}>★</Text>
                <Text style={styles.pinnedLabelText} numberOfLines={1}>{p.label}</Text>
              </Pressable>
              <Pressable onPress={() => unpin(p.id)} hitSlop={8}>
                <Text style={styles.unpinText}>Odepnij</Text>
              </Pressable>
            </View>
          ))}
        </View>
      )}

      {(mode === 'teacher' || mode === 'room' || freeRoomsState.status === 'ready') && (
        <View style={styles.searchWrapper}>
          <Text style={styles.searchIcon}>🔍</Text>
          <TextInput
            style={styles.searchInput}
            placeholder={
              mode === 'teacher' ? 'Szukaj prowadzącego…' :
              mode === 'room'    ? 'Szukaj sali…' :
                                   'Filtruj wolne sale…'
            }
            placeholderTextColor={c.textMuted}
            value={query}
            onChangeText={setQuery}
            autoCorrect={false}
          />
          {query.length > 0 && (
            <Pressable onPress={() => setQuery('')} hitSlop={8}>
              <Text style={styles.clearBtn}>✕</Text>
            </Pressable>
          )}
        </View>
      )}

      {isLoading && <ActivityIndicator style={{ marginTop: 24 }} color={c.primary} />}

      {mode === 'teacher' && !isLoading && (
        <FlatList
          data={filteredTeachers}
          keyExtractor={(item) => String(item.id)}
          renderItem={({ item }) => {
            const label = `${item.degree} ${item.last_name} ${item.first_name}`.trim();
            return (
              <Pressable
                style={({ pressed }) => [styles.listItem, pressed && styles.listItemPressed]}
                onPress={() => openPlan('teacher', item.id, label)}
              >
                <Text style={styles.listItemTitle}>{label}</Text>
                <Text style={styles.listItemArrow}>›</Text>
              </Pressable>
            );
          }}
          ListEmptyComponent={<Text style={styles.emptyText}>Brak wyników</Text>}
          contentContainerStyle={{ paddingBottom: 32 }}
        />
      )}

      {mode === 'room' && !isLoading && (
        <FlatList
          data={filteredRooms}
          keyExtractor={(item) => String(item.id)}
          renderItem={({ item }) => (
            <Pressable
              style={({ pressed }) => [styles.listItem, pressed && styles.listItemPressed]}
              onPress={() => openPlan('room', item.id, item.name)}
            >
              <View style={{ flex: 1 }}>
                <Text style={styles.listItemTitle}>{item.name}</Text>
                <Text style={styles.listItemSub}>pojemność: {item.quantity}</Text>
              </View>
              <Text style={styles.listItemArrow}>›</Text>
            </Pressable>
          )}
          ListEmptyComponent={<Text style={styles.emptyText}>Brak wyników</Text>}
          contentContainerStyle={{ paddingBottom: 32 }}
        />
      )}

      {mode === 'free' && (
        <FreeRoomsPanel
          state={freeRoomsState}
          filter={query}
          onPickRoom={(id, name) => openPlan('room', id, name)}
          styles={styles}
          c={c}
        />
      )}
    </SafeAreaView>
  );
}

function FreeRoomsPanel({
  state,
  filter,
  onPickRoom,
  styles,
  c,
}: {
  state: ReturnType<typeof useFreeRooms>;
  filter: string;
  onPickRoom: (id: number, name: string) => void;
  styles: ReturnType<typeof useStyles>;
  c: ThemeColors;
}) {
  if (state.status === 'idle') {
    return (
      <View style={styles.freeIntro}>
        <Text style={styles.freeIntroIcon}>🔓</Text>
        <Text style={styles.freeIntroTitle}>Znajdź wolną salę</Text>
        <Text style={styles.freeIntroSub}>
          Sprawdź które sale UMCS są wolne w tej chwili
        </Text>
        <Pressable style={styles.primaryBtn} onPress={state.startSearch}>
          <Text style={styles.primaryBtnText}>Sprawdź teraz</Text>
        </Pressable>
      </View>
    );
  }

  if (state.status === 'loading') {
    const pct = state.progress.total > 0
      ? Math.round((state.progress.done / state.progress.total) * 100)
      : 0;
    return (
      <View style={styles.freeIntro}>
        <ActivityIndicator color={c.primary} size="large" />
        <Text style={styles.freeIntroTitle}>Sprawdzam sale…</Text>
        <Text style={styles.freeIntroSub}>
          {state.progress.done} z {state.progress.total} ({pct}%)
        </Text>
      </View>
    );
  }

  if (state.status === 'error') {
    return (
      <View style={styles.freeIntro}>
        <Text style={styles.freeIntroIcon}>⚠️</Text>
        <Text style={styles.freeIntroTitle}>Wystąpił błąd</Text>
        <Text style={styles.freeIntroSub}>{state.error}</Text>
        <Pressable style={styles.primaryBtn} onPress={state.startSearch}>
          <Text style={styles.primaryBtnText}>Spróbuj ponownie</Text>
        </Pressable>
      </View>
    );
  }

  // ready
  const filtered = state.freeRooms.filter((fr) =>
    fr.room.name.toLowerCase().includes(filter.toLowerCase())
  );
  const checkedTime = state.checkedAt
    ? state.checkedAt.toTimeString().slice(0, 5)
    : '';

  return (
    <>
      <View style={styles.freeSummary}>
        <Text style={styles.freeSummaryText}>
          {state.freeRooms.length} wolnych sal · sprawdzono o {checkedTime}
        </Text>
        <Pressable onPress={state.startSearch} hitSlop={8}>
          <Text style={styles.refreshBtn}>↻ Odśwież</Text>
        </Pressable>
      </View>
      <FlatList
        data={filtered}
        keyExtractor={(item) => String(item.room.id)}
        renderItem={({ item }) => {
          const freeUntil =
            item.nextOccupiedMin === null
              ? 'wolna do końca dnia'
              : `wolna do ${minutesToTime(item.nextOccupiedMin)}`;
          return (
            <Pressable
              style={({ pressed }) => [styles.listItem, pressed && styles.listItemPressed]}
              onPress={() => onPickRoom(item.room.id, item.room.name)}
            >
              <View style={{ flex: 1 }}>
                <Text style={styles.listItemTitle}>🟢 {item.room.name}</Text>
                <Text style={styles.listItemSub}>
                  {freeUntil} · {item.room.quantity} miejsc
                </Text>
              </View>
              <Text style={styles.listItemArrow}>›</Text>
            </Pressable>
          );
        }}
        ListEmptyComponent={<Text style={styles.emptyText}>Brak wyników</Text>}
        contentContainerStyle={{ paddingBottom: 32 }}
      />
    </>
  );
}

function useStyles(c: ThemeColors) {
  return useMemo(() => StyleSheet.create({
    container: { flex: 1, backgroundColor: c.background },
    title: {
      fontSize: 26, fontWeight: '800', color: c.textPrimary,
      paddingHorizontal: 20, paddingTop: 20, paddingBottom: 14,
    },
    modeRow: { flexDirection: 'row', marginHorizontal: 20, marginBottom: 12, gap: 10 },
    modeBtn: {
      flex: 1, alignItems: 'center', justifyContent: 'center',
      paddingVertical: 10, borderRadius: 12,
      borderWidth: 1.5, borderColor: c.border, backgroundColor: c.surface,
    },
    modeBtnActive: { borderColor: c.primary, backgroundColor: c.primary },
    modeBtnText: { fontWeight: '700', color: c.textSecondary, fontSize: 13 },
    modeBtnTextActive: { color: c.isDark ? c.background : '#fff' },

    pinnedSection: {
      marginHorizontal: 20, marginBottom: 10,
      backgroundColor: c.surface,
      borderRadius: 14, borderWidth: 1, borderColor: c.border,
      overflow: 'hidden',
    },
    pinnedTitle: {
      fontSize: 10, fontWeight: '700', color: c.textMuted,
      paddingHorizontal: 14, paddingTop: 10, paddingBottom: 4,
      textTransform: 'uppercase', letterSpacing: 0.8,
    },
    pinnedItem: {
      flexDirection: 'row', alignItems: 'center',
      paddingHorizontal: 14, paddingVertical: 11,
      borderTopWidth: 1, borderTopColor: c.borderLight,
    },
    pinnedLabel: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 6 },
    pinnedStar: { fontSize: 14, color: c.accent },
    pinnedLabelText: { fontSize: 14, fontWeight: '600', color: c.textPrimary },
    unpinText: { fontSize: 12, color: c.textMuted, marginLeft: 8 },

    searchWrapper: {
      flexDirection: 'row', alignItems: 'center',
      marginHorizontal: 20, marginBottom: 10,
      backgroundColor: c.surface,
      borderRadius: 12, borderWidth: 1, borderColor: c.border,
      paddingHorizontal: 12,
    },
    searchIcon: { fontSize: 14, marginRight: 8 },
    searchInput: { flex: 1, paddingVertical: 12, fontSize: 15, color: c.textPrimary },
    clearBtn: { fontSize: 14, color: c.textMuted, padding: 4 },

    listItem: {
      flexDirection: 'row', alignItems: 'center',
      backgroundColor: c.surface, marginHorizontal: 20, marginBottom: 6,
      borderRadius: 12, paddingHorizontal: 16, paddingVertical: 13,
      borderWidth: 1, borderColor: c.border,
    },
    listItemPressed: { opacity: 0.7 },
    listItemTitle: { flex: 1, fontSize: 14, fontWeight: '500', color: c.textPrimary },
    listItemSub: { fontSize: 11, color: c.textSecondary, marginTop: 1 },
    listItemArrow: { fontSize: 20, color: c.textMuted, marginLeft: 8 },
    emptyText: { textAlign: 'center', color: c.textMuted, marginTop: 32 },

    freeIntro: {
      flex: 1,
      alignItems: 'center',
      justifyContent: 'center',
      paddingHorizontal: 32,
      gap: 10,
    },
    freeIntroIcon: { fontSize: 48, marginBottom: 8 },
    freeIntroTitle: { fontSize: 18, fontWeight: '700', color: c.textPrimary },
    freeIntroSub: { fontSize: 14, color: c.textSecondary, textAlign: 'center', marginBottom: 8 },
    primaryBtn: {
      backgroundColor: c.primary,
      paddingHorizontal: 28, paddingVertical: 12,
      borderRadius: 12, marginTop: 8,
    },
    primaryBtnText: { color: c.isDark ? c.background : '#fff', fontWeight: '700', fontSize: 15 },

    freeSummary: {
      flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
      paddingHorizontal: 20, paddingBottom: 10,
    },
    freeSummaryText: { fontSize: 13, color: c.textSecondary, flex: 1 },
    refreshBtn: { fontSize: 14, color: c.primary, fontWeight: '600' },
  }), [c]);
}
