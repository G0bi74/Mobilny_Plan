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
import { fetchStudentsList } from '../../src/api/students';
import { fetchTeachersList } from '../../src/api/teachers';
import { Colors } from '../../src/components/ui/colors';
import { useEventVisibilityStore } from '../../src/store/eventVisibilityStore';
import { useUserStore } from '../../src/store/userStore';
import { ProfileMode } from '../../src/store/userStore';
import { StudentYear } from '../../src/types/api';
import { Teacher } from '../../src/types/api';

const MODES: { key: ProfileMode; label: string }[] = [
  { key: 'student', label: 'Student' },
  { key: 'teacher', label: 'Prowadzący' },
];

export default function OnboardingScreen() {
  const router = useRouter();
  const [mode, setMode] = useState<ProfileMode>('student');
  const [search, setSearch] = useState('');
  const { setStudentProfile, setTeacherProfile, setOnboardingDone } = useUserStore();
  const { clear } = useEventVisibilityStore();

  const studentsQuery = useQuery({
    queryKey: ['students_list'],
    queryFn: fetchStudentsList,
    enabled: mode === 'student',
  });

  const teachersQuery = useQuery({
    queryKey: ['teachers_list'],
    queryFn: fetchTeachersList,
    enabled: mode === 'teacher',
  });

  const isLoading = mode === 'student' ? studentsQuery.isLoading : teachersQuery.isLoading;
  const isError = mode === 'student' ? studentsQuery.isError : teachersQuery.isError;

  const students: StudentYear[] = studentsQuery.data ?? [];
  const teachers: Teacher[] = teachersQuery.data ?? [];

  const filteredStudents = students.filter((s) =>
    s.name.toLowerCase().includes(search.toLowerCase())
  );
  const filteredTeachers = teachers.filter(
    (t) =>
      t.last_name.toLowerCase().includes(search.toLowerCase()) ||
      t.first_name.toLowerCase().includes(search.toLowerCase())
  );

  function handleSelectStudent(student: StudentYear) {
    clear();
    setStudentProfile(student.id, student.name);
    setOnboardingDone();
    router.replace('/group-picker');
  }

  function handleSelectTeacher(teacher: Teacher) {
    setTeacherProfile(teacher.id, `${teacher.degree} ${teacher.last_name}`.trim());
    setOnboardingDone();
    router.replace('/(tabs)');
  }

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.logo}>UMCS Plan</Text>
        <Text style={styles.subtitle}>Wybierz swój profil</Text>
      </View>

      <View style={styles.modeRow}>
        {MODES.map((m) => (
          <Pressable
            key={m.key}
            style={[styles.modeBtn, mode === m.key && styles.modeBtnActive]}
            onPress={() => { setMode(m.key); setSearch(''); }}
          >
            <Text style={[styles.modeBtnText, mode === m.key && styles.modeBtnTextActive]}>
              {m.label}
            </Text>
          </Pressable>
        ))}
      </View>

      <TextInput
        style={styles.searchInput}
        placeholder={mode === 'student' ? 'Szukaj kierunku / grupy...' : 'Szukaj po nazwisku...'}
        placeholderTextColor={Colors.textMuted}
        value={search}
        onChangeText={setSearch}
        autoCorrect={false}
      />

      {isLoading && (
        <ActivityIndicator style={{ marginTop: 32 }} color={Colors.primary} size="large" />
      )}
      {isError && (
        <Text style={styles.errorText}>Błąd połączenia z serwerem UMCS. Sprawdź internet.</Text>
      )}

      {mode === 'student' && !isLoading && (
        <FlatList
          data={filteredStudents}
          keyExtractor={(item) => String(item.id)}
          renderItem={({ item }) => (
            <Pressable style={styles.listItem} onPress={() => handleSelectStudent(item)}>
              <Text style={styles.listItemText}>{item.name}</Text>
            </Pressable>
          )}
          contentContainerStyle={{ paddingBottom: 32 }}
          ListEmptyComponent={
            !isLoading ? <Text style={styles.emptyText}>Brak wyników</Text> : null
          }
        />
      )}

      {mode === 'teacher' && !isLoading && (
        <FlatList
          data={filteredTeachers}
          keyExtractor={(item) => String(item.id)}
          renderItem={({ item }) => (
            <Pressable style={styles.listItem} onPress={() => handleSelectTeacher(item)}>
              <Text style={styles.listItemText}>
                {item.degree} {item.last_name} {item.first_name}
              </Text>
            </Pressable>
          )}
          contentContainerStyle={{ paddingBottom: 32 }}
          ListEmptyComponent={
            !isLoading ? <Text style={styles.emptyText}>Brak wyników</Text> : null
          }
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  header: { paddingHorizontal: 24, paddingTop: 32, paddingBottom: 16 },
  logo: { fontSize: 32, fontWeight: '800', color: Colors.primary },
  subtitle: { fontSize: 16, color: Colors.textSecondary, marginTop: 4 },
  modeRow: { flexDirection: 'row', marginHorizontal: 24, marginBottom: 16, gap: 12 },
  modeBtn: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 10,
    borderWidth: 2,
    borderColor: Colors.border,
    alignItems: 'center',
    backgroundColor: Colors.surface,
  },
  modeBtnActive: { borderColor: Colors.primary, backgroundColor: Colors.primary },
  modeBtnText: { fontWeight: '600', color: Colors.textSecondary },
  modeBtnTextActive: { color: '#fff' },
  searchInput: {
    marginHorizontal: 24,
    marginBottom: 12,
    backgroundColor: Colors.surface,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: Colors.border,
    paddingHorizontal: 16,
    paddingVertical: 12,
    fontSize: 15,
    color: Colors.textPrimary,
  },
  listItem: {
    backgroundColor: Colors.surface,
    marginHorizontal: 24,
    marginBottom: 8,
    borderRadius: 10,
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  listItemText: { fontSize: 15, fontWeight: '500', color: Colors.textPrimary },
  listItemSub: { fontSize: 12, color: Colors.textSecondary, marginTop: 2 },
  errorText: { textAlign: 'center', color: Colors.error, margin: 24 },
  emptyText: { textAlign: 'center', color: Colors.textMuted, marginTop: 32 },
});
