import { useQuery } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import { useState } from 'react';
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
import { fetchTeachersList } from '../../src/api/teachers';
import { fetchRoomsList } from '../../src/api/rooms';
import { Colors } from '../../src/components/ui/colors';
import { usePinnedStore } from '../../src/store/pinnedStore';

type SearchMode = 'teacher' | 'room';

export default function SearchScreen() {
  const router = useRouter();
  const [mode, setMode] = useState<SearchMode>('teacher');
  const [query, setQuery] = useState('');
  const { pinned, unpin } = usePinnedStore();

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
    <SafeAreaView style={styles.container}>
      <Text style={styles.title}>Wyszukiwarka</Text>

      <View style={styles.modeRow}>
        {(['teacher', 'room'] as SearchMode[]).map((m) => (
          <Pressable
            key={m}
            style={[styles.modeBtn, mode === m && styles.modeBtnActive]}
            onPress={() => { setMode(m); setQuery(''); }}
          >
            <Text style={[styles.modeBtnText, mode === m && styles.modeBtnTextActive]}>
              {m === 'teacher' ? 'Prowadzący' : 'Sala'}
            </Text>
          </Pressable>
        ))}
      </View>

      {/* Pinned section */}
      {pinnedForMode.length > 0 && (
        <View style={styles.pinnedSection}>
          <Text style={styles.pinnedTitle}>Przypięte</Text>
          {pinnedForMode.map((p) => (
            <View key={p.id} style={styles.pinnedItem}>
              <Pressable style={styles.pinnedLabel} onPress={() => openPlan(p.mode, p.entityId, p.label)}>
                <Text style={styles.pinnedLabelText} numberOfLines={1}>★ {p.label}</Text>
              </Pressable>
              <Pressable onPress={() => unpin(p.id)} hitSlop={8}>
                <Text style={styles.unpinText}>Odepnij</Text>
              </Pressable>
            </View>
          ))}
        </View>
      )}

      <TextInput
        style={styles.input}
        placeholder={mode === 'teacher' ? 'Szukaj prowadzącego...' : 'Szukaj sali...'}
        placeholderTextColor={Colors.textMuted}
        value={query}
        onChangeText={setQuery}
        autoCorrect={false}
      />

      {isLoading && <ActivityIndicator style={{ marginTop: 24 }} color={Colors.primary} />}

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
              <View>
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
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  title: { fontSize: 24, fontWeight: '800', color: Colors.primary, padding: 20, paddingBottom: 12 },
  modeRow: { flexDirection: 'row', marginHorizontal: 20, marginBottom: 12, gap: 10 },
  modeBtn: {
    flex: 1, paddingVertical: 10, borderRadius: 10,
    borderWidth: 2, borderColor: Colors.border,
    alignItems: 'center', backgroundColor: Colors.surface,
  },
  modeBtnActive: { borderColor: Colors.primary, backgroundColor: Colors.primary },
  modeBtnText: { fontWeight: '600', color: Colors.textSecondary },
  modeBtnTextActive: { color: '#fff' },
  pinnedSection: {
    marginHorizontal: 20,
    marginBottom: 8,
    backgroundColor: Colors.surface,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: Colors.border,
    overflow: 'hidden',
  },
  pinnedTitle: {
    fontSize: 11,
    fontWeight: '700',
    color: Colors.textMuted,
    paddingHorizontal: 14,
    paddingTop: 10,
    paddingBottom: 4,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  pinnedItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
  },
  pinnedLabel: { flex: 1 },
  pinnedLabelText: { fontSize: 14, fontWeight: '600', color: Colors.primary },
  unpinText: { fontSize: 13, color: Colors.textMuted, marginLeft: 8 },
  input: {
    marginHorizontal: 20, marginBottom: 12,
    backgroundColor: Colors.surface, borderRadius: 10,
    borderWidth: 1, borderColor: Colors.border,
    paddingHorizontal: 16, paddingVertical: 12,
    fontSize: 15, color: Colors.textPrimary,
  },
  listItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.surface, marginHorizontal: 20, marginBottom: 8,
    borderRadius: 10, paddingHorizontal: 16, paddingVertical: 14,
    borderWidth: 1, borderColor: Colors.border,
  },
  listItemPressed: { opacity: 0.7 },
  listItemTitle: { flex: 1, fontSize: 15, fontWeight: '500', color: Colors.textPrimary },
  listItemSub: { fontSize: 12, color: Colors.textSecondary, marginTop: 2 },
  listItemArrow: { fontSize: 20, color: Colors.textMuted, marginLeft: 8 },
  emptyText: { textAlign: 'center', color: Colors.textMuted, marginTop: 32 },
});
