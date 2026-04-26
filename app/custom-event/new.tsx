import { useRouter } from 'expo-router';
import { useState } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
function generateId(): string {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}
import { Colors } from '../../src/components/ui/colors';
import { useCustomEventsStore } from '../../src/store/customEventsStore';
import { CustomEvent, CustomEventType, CustomEventRecurrence } from '../../src/types/schedule';
import { DAYS_SHORT } from '../../src/utils/dateHelpers';

const EVENT_TYPES: { key: CustomEventType; label: string; icon: string }[] = [
  { key: 'university', label: 'Uczelnia', icon: '🎓' },
  { key: 'sport', label: 'Sport', icon: '⚽' },
  { key: 'work', label: 'Praca', icon: '💼' },
  { key: 'other', label: 'Inne', icon: '📌' },
];

const RECURRENCE_TYPES = [
  { key: 'once', label: 'Jednorazowo' },
  { key: 'weekly', label: 'Co tydzień' },
  { key: 'biweekly', label: 'Co 2 tygodnie' },
] as const;

export default function NewCustomEventScreen() {
  const router = useRouter();
  const { addEvent } = useCustomEventsStore();

  const [title, setTitle] = useState('');
  const [eventType, setEventType] = useState<CustomEventType>('university');
  const [color, setColor] = useState(Colors.customPalette[0]);
  const [startTime, setStartTime] = useState('08:00');
  const [endTime, setEndTime] = useState('09:30');
  const [location, setLocation] = useState('');
  const [note, setNote] = useState('');
  const [recurrenceType, setRecurrenceType] = useState<'once' | 'weekly' | 'biweekly'>('weekly');
  const [selectedDays, setSelectedDays] = useState<number[]>([]);
  const [onceDateStr, setOnceDateStr] = useState('');
  const [biweeklyParity, setBiweeklyParity] = useState<'even' | 'odd'>('even');

  const [errors, setErrors] = useState<Record<string, string>>({});

  function toggleDay(day: number) {
    setSelectedDays((prev) =>
      prev.includes(day) ? prev.filter((d) => d !== day) : [...prev, day]
    );
  }

  function validate(): boolean {
    const e: Record<string, string> = {};
    if (!title.trim()) e.title = 'Podaj tytuł';
    if (!startTime.match(/^\d{2}:\d{2}$/)) e.startTime = 'Format: GG:MM';
    if (!endTime.match(/^\d{2}:\d{2}$/)) e.endTime = 'Format: GG:MM';
    if (startTime >= endTime) e.endTime = 'Koniec musi być po początku';
    if (recurrenceType === 'once' && !onceDateStr.match(/^\d{4}-\d{2}-\d{2}$/))
      e.date = 'Format: RRRR-MM-DD';
    if (recurrenceType !== 'once' && selectedDays.length === 0)
      e.days = 'Wybierz co najmniej jeden dzień';
    setErrors(e);
    return Object.keys(e).length === 0;
  }

  function handleSave() {
    if (!validate()) return;

    let recurrence: CustomEventRecurrence;
    if (recurrenceType === 'once') {
      recurrence = { type: 'once', date: onceDateStr };
    } else if (recurrenceType === 'weekly') {
      recurrence = { type: 'weekly', days: selectedDays };
    } else {
      recurrence = { type: 'biweekly', days: selectedDays, parity: biweeklyParity };
    }

    const event: CustomEvent = {
      id: generateId(),
      title: title.trim(),
      eventType,
      color,
      startTime,
      endTime,
      recurrence,
      location: location.trim() || undefined,
      note: note.trim() || undefined,
    };

    addEvent(event);
    router.back();
  }

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.navBar}>
        <Pressable onPress={() => router.back()}>
          <Text style={styles.cancelText}>Anuluj</Text>
        </Pressable>
        <Text style={styles.navTitle}>Nowy kafel</Text>
        <Pressable onPress={handleSave}>
          <Text style={styles.saveText}>Zapisz</Text>
        </Pressable>
      </View>

      <ScrollView contentContainerStyle={styles.form} keyboardShouldPersistTaps="handled">
        {/* Title */}
        <Field label="Tytuł" error={errors.title}>
          <TextInput
            style={[styles.input, errors.title && styles.inputError]}
            placeholder="np. WF, Lektorat, Siłownia..."
            placeholderTextColor={Colors.textMuted}
            value={title}
            onChangeText={setTitle}
          />
        </Field>

        {/* Event type */}
        <Field label="Typ">
          <View style={styles.typeRow}>
            {EVENT_TYPES.map((t) => (
              <Pressable
                key={t.key}
                style={[styles.typeBtn, eventType === t.key && styles.typeBtnActive]}
                onPress={() => setEventType(t.key)}
              >
                <Text style={styles.typeIcon}>{t.icon}</Text>
                <Text style={[styles.typeLabel, eventType === t.key && styles.typeLabelActive]}>
                  {t.label}
                </Text>
              </Pressable>
            ))}
          </View>
        </Field>

        {/* Color */}
        <Field label="Kolor">
          <View style={styles.colorRow}>
            {Colors.customPalette.map((c) => (
              <Pressable
                key={c}
                style={[
                  styles.colorDot,
                  { backgroundColor: c },
                  color === c && styles.colorDotSelected,
                ]}
                onPress={() => setColor(c)}
              />
            ))}
          </View>
        </Field>

        {/* Time */}
        <View style={styles.timeRow}>
          <View style={{ flex: 1 }}>
            <Field label="Początek" error={errors.startTime}>
              <TextInput
                style={[styles.input, errors.startTime && styles.inputError]}
                placeholder="08:00"
                placeholderTextColor={Colors.textMuted}
                value={startTime}
                onChangeText={setStartTime}
                keyboardType="numbers-and-punctuation"
                maxLength={5}
              />
            </Field>
          </View>
          <View style={{ flex: 1 }}>
            <Field label="Koniec" error={errors.endTime}>
              <TextInput
                style={[styles.input, errors.endTime && styles.inputError]}
                placeholder="09:30"
                placeholderTextColor={Colors.textMuted}
                value={endTime}
                onChangeText={setEndTime}
                keyboardType="numbers-and-punctuation"
                maxLength={5}
              />
            </Field>
          </View>
        </View>

        {/* Recurrence */}
        <Field label="Powtarzanie">
          <View style={styles.recurrenceRow}>
            {RECURRENCE_TYPES.map((r) => (
              <Pressable
                key={r.key}
                style={[
                  styles.recurrenceBtn,
                  recurrenceType === r.key && styles.recurrenceBtnActive,
                ]}
                onPress={() => setRecurrenceType(r.key)}
              >
                <Text
                  style={[
                    styles.recurrenceBtnText,
                    recurrenceType === r.key && styles.recurrenceBtnTextActive,
                  ]}
                >
                  {r.label}
                </Text>
              </Pressable>
            ))}
          </View>
        </Field>

        {recurrenceType === 'once' && (
          <Field label="Data (RRRR-MM-DD)" error={errors.date}>
            <TextInput
              style={[styles.input, errors.date && styles.inputError]}
              placeholder="2026-03-05"
              placeholderTextColor={Colors.textMuted}
              value={onceDateStr}
              onChangeText={setOnceDateStr}
              keyboardType="numbers-and-punctuation"
              maxLength={10}
            />
          </Field>
        )}

        {recurrenceType !== 'once' && (
          <Field label="Dni tygodnia" error={errors.days}>
            <View style={styles.daysRow}>
              {DAYS_SHORT.map((d, i) => (
                <Pressable
                  key={i}
                  style={[
                    styles.dayBtn,
                    selectedDays.includes(i) && styles.dayBtnSelected,
                  ]}
                  onPress={() => toggleDay(i)}
                >
                  <Text
                    style={[
                      styles.dayBtnText,
                      selectedDays.includes(i) && styles.dayBtnTextSelected,
                    ]}
                  >
                    {d}
                  </Text>
                </Pressable>
              ))}
            </View>
          </Field>
        )}

        {recurrenceType === 'biweekly' && (
          <Field label="Tygodnie">
            <View style={styles.parityRow}>
              {(['even', 'odd'] as const).map((p) => (
                <Pressable
                  key={p}
                  style={[
                    styles.recurrenceBtn,
                    biweeklyParity === p && styles.recurrenceBtnActive,
                  ]}
                  onPress={() => setBiweeklyParity(p)}
                >
                  <Text
                    style={[
                      styles.recurrenceBtnText,
                      biweeklyParity === p && styles.recurrenceBtnTextActive,
                    ]}
                  >
                    {p === 'even' ? 'Parzyste' : 'Nieparzyste'}
                  </Text>
                </Pressable>
              ))}
            </View>
          </Field>
        )}

        {/* Location */}
        <Field label="Lokalizacja (opcjonalnie)">
          <TextInput
            style={styles.input}
            placeholder="np. Sala 404, budynek Rektorat..."
            placeholderTextColor={Colors.textMuted}
            value={location}
            onChangeText={setLocation}
          />
        </Field>

        {/* Note */}
        <Field label="Notatka (opcjonalnie)">
          <TextInput
            style={[styles.input, styles.inputMultiline]}
            placeholder="Dodatkowe informacje..."
            placeholderTextColor={Colors.textMuted}
            value={note}
            onChangeText={setNote}
            multiline
            numberOfLines={3}
          />
        </Field>
      </ScrollView>
    </SafeAreaView>
  );
}

function Field({
  label,
  error,
  children,
}: {
  label: string;
  error?: string;
  children: React.ReactNode;
}) {
  return (
    <View style={styles.field}>
      <Text style={styles.fieldLabel}>{label}</Text>
      {children}
      {error ? <Text style={styles.fieldError}>{error}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  navBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 14,
    backgroundColor: Colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  navTitle: { fontSize: 17, fontWeight: '700', color: Colors.textPrimary },
  cancelText: { fontSize: 16, color: Colors.textSecondary },
  saveText: { fontSize: 16, fontWeight: '700', color: Colors.primary },
  form: { padding: 20, gap: 4, paddingBottom: 60 },
  field: { marginBottom: 16 },
  fieldLabel: { fontSize: 13, fontWeight: '600', color: Colors.textSecondary, marginBottom: 6 },
  fieldError: { fontSize: 12, color: Colors.error, marginTop: 4 },
  input: {
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 11,
    fontSize: 15,
    color: Colors.textPrimary,
  },
  inputError: { borderColor: Colors.error },
  inputMultiline: { minHeight: 72, textAlignVertical: 'top', paddingTop: 11 },
  typeRow: { flexDirection: 'row', gap: 8 },
  typeBtn: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 10,
    borderRadius: 10,
    borderWidth: 1.5,
    borderColor: Colors.border,
    backgroundColor: Colors.surface,
  },
  typeBtnActive: { borderColor: Colors.primary, backgroundColor: '#EBF4FF' },
  typeIcon: { fontSize: 20 },
  typeLabel: { fontSize: 11, fontWeight: '600', color: Colors.textSecondary, marginTop: 3 },
  typeLabelActive: { color: Colors.primary },
  colorRow: { flexDirection: 'row', gap: 10, flexWrap: 'wrap' },
  colorDot: { width: 32, height: 32, borderRadius: 16 },
  colorDotSelected: { borderWidth: 3, borderColor: Colors.textPrimary, transform: [{ scale: 1.1 }] },
  timeRow: { flexDirection: 'row', gap: 12 },
  recurrenceRow: { flexDirection: 'row', gap: 8 },
  recurrenceBtn: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 10,
    borderWidth: 1.5,
    borderColor: Colors.border,
    alignItems: 'center',
    backgroundColor: Colors.surface,
  },
  recurrenceBtnActive: { borderColor: Colors.primary, backgroundColor: '#EBF4FF' },
  recurrenceBtnText: { fontSize: 12, fontWeight: '600', color: Colors.textSecondary },
  recurrenceBtnTextActive: { color: Colors.primary },
  daysRow: { flexDirection: 'row', gap: 8 },
  dayBtn: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 10,
    borderWidth: 1.5,
    borderColor: Colors.border,
    alignItems: 'center',
    backgroundColor: Colors.surface,
  },
  dayBtnSelected: { borderColor: Colors.primary, backgroundColor: Colors.primary },
  dayBtnText: { fontSize: 13, fontWeight: '700', color: Colors.textSecondary },
  dayBtnTextSelected: { color: '#fff' },
  parityRow: { flexDirection: 'row', gap: 12 },
});
