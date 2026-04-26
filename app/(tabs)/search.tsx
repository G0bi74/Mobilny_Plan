import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { ActivityIndicator, FlatList, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { fetchTeachersList } from '../../src/api/teachers';
import { fetchRoomsList } from '../../src/api/rooms';
import { Colors } from '../../src/components/ui/colors';

type SearchMode = 'teacher' | 'room';

export default function SearchScreen() {
  const [mode, setMode] = useState<SearchMode>('teacher');
  const [query, setQuery] = useState('');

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
          renderItem={({ item }) => (
            <View style={styles.listItem}>
              <Text style={styles.listItemTitle}>
                {item.degree} {item.last_name} {item.first_name}
              </Text>
            </View>
          )}
          ListEmptyComponent={<Text style={styles.emptyText}>Brak wyników</Text>}
          contentContainerStyle={{ paddingBottom: 32 }}
        />
      )}

      {mode === 'room' && !isLoading && (
        <FlatList
          data={filteredRooms}
          keyExtractor={(item) => String(item.id)}
          renderItem={({ item }) => (
            <View style={styles.listItem}>
              <Text style={styles.listItemTitle}>{item.name}</Text>
              <Text style={styles.listItemSub}>pojemność: {item.quantity}</Text>
            </View>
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
  input: {
    marginHorizontal: 20, marginBottom: 12,
    backgroundColor: Colors.surface, borderRadius: 10,
    borderWidth: 1, borderColor: Colors.border,
    paddingHorizontal: 16, paddingVertical: 12,
    fontSize: 15, color: Colors.textPrimary,
  },
  listItem: {
    backgroundColor: Colors.surface, marginHorizontal: 20, marginBottom: 8,
    borderRadius: 10, paddingHorizontal: 16, paddingVertical: 14,
    borderWidth: 1, borderColor: Colors.border,
  },
  listItemTitle: { fontSize: 15, fontWeight: '500', color: Colors.textPrimary },
  listItemSub: { fontSize: 12, color: Colors.textSecondary, marginTop: 2 },
  emptyText: { textAlign: 'center', color: Colors.textMuted, marginTop: 32 },
});
