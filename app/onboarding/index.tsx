import { useQuery } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import { useMemo, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Image,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { fetchStudentsList } from '../../src/api/students';
import { fetchTeachersList } from '../../src/api/teachers';
import { ThemeColors, useThemeColors } from '../../src/components/ui/colors';
import { useEventVisibilityStore } from '../../src/store/eventVisibilityStore';
import { ProfileMode, useUserStore } from '../../src/store/userStore';
import { StudentYear, Teacher } from '../../src/types/api';

const MODES: { key: ProfileMode; label: string }[] = [
  { key: 'student', label: 'Student' },
  { key: 'teacher', label: 'Prowadzący' },
];

export default function OnboardingScreen() {
  const router = useRouter();
  const c = useThemeColors();
  const styles = useStyles(c);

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
  const isError   = mode === 'student' ? studentsQuery.isError   : teachersQuery.isError;

  const students: StudentYear[] = studentsQuery.data ?? [];
  const teachers: Teacher[]     = teachersQuery.data ?? [];

  const filteredStudents = students.filter((s) =>
    s.name.toLowerCase().includes(search.toLowerCase())
  );
  const filteredTeachers = teachers.filter((t) =>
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
        <Image
          source={require('../../assets/logo.png')}
          style={styles.logoImage}
          resizeMode="contain"
        />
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
        placeholderTextColor={c.textMuted}
        value={search}
        onChangeText={setSearch}
        autoCorrect={false}
      />

      {isLoading && (
        <ActivityIndicator style={{ marginTop: 32 }} color={c.primary} size="large" />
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
          ListEmptyComponent={!isLoading ? <Text style={styles.emptyText}>Brak wyników</Text> : null}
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
          ListEmptyComponent={!isLoading ? <Text style={styles.emptyText}>Brak wyników</Text> : null}
        />
      )}
    </SafeAreaView>
  );
}

function useStyles(c: ThemeColors) {
  return useMemo(() => StyleSheet.create({
    container: { flex: 1, backgroundColor: c.background },
    header: { paddingHorizontal: 24, paddingTop: 16, paddingBottom: 12, alignItems: 'center' },
    logoImage: { width: 220, height: 130, marginBottom: 4 },
    logo: { fontSize: 32, fontWeight: '800', color: c.primary },
    subtitle: { fontSize: 16, color: c.textSecondary, marginTop: 4, textAlign: 'center' },
    modeRow: { flexDirection: 'row', marginHorizontal: 24, marginBottom: 16, gap: 12 },
    modeBtn: {
      flex: 1, paddingVertical: 10, borderRadius: 10,
      borderWidth: 2, borderColor: c.border,
      alignItems: 'center', backgroundColor: c.surface,
    },
    modeBtnActive: { borderColor: c.primary, backgroundColor: c.primary },
    modeBtnText: { fontWeight: '600', color: c.textSecondary },
    modeBtnTextActive: { color: c.isDark ? c.background : '#fff' },
    searchInput: {
      marginHorizontal: 24, marginBottom: 12,
      backgroundColor: c.surface,
      borderRadius: 10, borderWidth: 1, borderColor: c.border,
      paddingHorizontal: 16, paddingVertical: 12,
      fontSize: 15, color: c.textPrimary,
    },
    listItem: {
      backgroundColor: c.surface,
      marginHorizontal: 24, marginBottom: 8,
      borderRadius: 10, paddingHorizontal: 16, paddingVertical: 14,
      borderWidth: 1, borderColor: c.border,
    },
    listItemText: { fontSize: 15, fontWeight: '500', color: c.textPrimary },
    errorText: { textAlign: 'center', color: c.error, margin: 24 },
    emptyText: { textAlign: 'center', color: c.textMuted, marginTop: 32 },
  }), [c]);
}
