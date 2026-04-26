import { useRouter } from 'expo-router';
import { Alert, Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Colors } from '../../src/components/ui/colors';
import { useEventVisibilityStore } from '../../src/store/eventVisibilityStore';
import { useUserStore } from '../../src/store/userStore';
import { useCustomEventsStore } from '../../src/store/customEventsStore';

export default function SettingsScreen() {
  const router = useRouter();
  const { studentYearName, teacherName, mode, reset } = useUserStore();
  const { clear: clearGroups } = useEventVisibilityStore();
  const { events: customEvents } = useCustomEventsStore();

  const profileLabel = studentYearName ?? teacherName ?? '–';

  function handleChangeProfile() {
    Alert.alert(
      'Zmień profil',
      'Powrót do ekranu wyboru profilu. Twoje własne kafle zostaną zachowane.',
      [
        { text: 'Anuluj', style: 'cancel' },
        {
          text: 'Zmień',
          onPress: () => {
            clearGroups();
            reset();
            router.replace('/onboarding');
          },
        },
      ]
    );
  }

  function handleResetGroups() {
    Alert.alert(
      'Zresetuj wybory grup',
      'Wróć do kreatora wyboru grup dla bieżącego rocznika.',
      [
        { text: 'Anuluj', style: 'cancel' },
        {
          text: 'Resetuj',
          onPress: () => {
            clearGroups();
            router.replace('/group-picker');
          },
        },
      ]
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <Text style={styles.title}>Ustawienia</Text>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>PROFIL</Text>
        <View style={styles.card}>
          <View style={styles.row}>
            <Text style={styles.rowLabel}>Tryb</Text>
            <Text style={styles.rowValue}>{mode === 'student' ? 'Student' : 'Prowadzący'}</Text>
          </View>
          <View style={[styles.row, styles.rowLast]}>
            <Text style={styles.rowLabel}>Aktywny plan</Text>
            <Text style={styles.rowValue} numberOfLines={1}>{profileLabel}</Text>
          </View>
        </View>
        <Pressable style={styles.btn} onPress={handleChangeProfile}>
          <Text style={styles.btnText}>Zmień profil / rocznik</Text>
        </Pressable>
        {mode === 'student' && (
          <Pressable style={styles.btn} onPress={handleResetGroups}>
            <Text style={styles.btnText}>Zmień wybory grup</Text>
          </Pressable>
        )}
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>WŁASNE KAFLE</Text>
        <View style={styles.card}>
          <View style={[styles.row, styles.rowLast]}>
            <Text style={styles.rowLabel}>Zapisane kafle</Text>
            <Text style={styles.rowValue}>{customEvents.length}</Text>
          </View>
        </View>
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>O APLIKACJI</Text>
        <View style={styles.card}>
          <View style={styles.row}>
            <Text style={styles.rowLabel}>Wersja</Text>
            <Text style={styles.rowValue}>1.0.0</Text>
          </View>
          <View style={[styles.row, styles.rowLast]}>
            <Text style={styles.rowLabel}>API</Text>
            <Text style={styles.rowValue}>moria.umcs.lublin.pl</Text>
          </View>
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  title: { fontSize: 24, fontWeight: '800', color: Colors.primary, padding: 20, paddingBottom: 12 },
  section: { marginBottom: 24, paddingHorizontal: 20 },
  sectionTitle: { fontSize: 12, fontWeight: '700', color: Colors.textMuted, marginBottom: 8, letterSpacing: 0.5 },
  card: {
    backgroundColor: Colors.surface, borderRadius: 12,
    borderWidth: 1, borderColor: Colors.border, marginBottom: 8, overflow: 'hidden',
  },
  row: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    paddingHorizontal: 16, paddingVertical: 13,
    borderBottomWidth: 1, borderBottomColor: Colors.border,
  },
  rowLast: { borderBottomWidth: 0 },
  rowLabel: { fontSize: 15, color: Colors.textPrimary },
  rowValue: { fontSize: 15, color: Colors.textSecondary, maxWidth: 180, textAlign: 'right' },
  btn: {
    backgroundColor: Colors.surface, borderRadius: 12,
    borderWidth: 1, borderColor: Colors.border,
    paddingVertical: 13, paddingHorizontal: 16, marginBottom: 8,
  },
  btnText: { fontSize: 15, color: Colors.primary, fontWeight: '600' },
});
