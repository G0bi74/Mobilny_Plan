import { useLocalSearchParams, useRouter } from 'expo-router';
import { useMemo, useState } from 'react';
import {
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ThemeColors, useThemeColors } from '../../src/components/ui/colors';
import { useCustomEventsStore } from '../../src/store/customEventsStore';
import { CustomEvent, CustomEventRecurrence, CustomEventType } from '../../src/types/schedule';
import { DAYS_SHORT } from '../../src/utils/dateHelpers';

function generateId(): string {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

const EVENT_TYPES: { key: CustomEventType; label: string; icon: string }[] = [
  { key: 'university', label: 'Uczelnia', icon: '🎓' },
  { key: 'sport',      label: 'Sport',    icon: '⚽' },
  { key: 'work',       label: 'Praca',    icon: '💼' },
  { key: 'other',      label: 'Inne',     icon: '📌' },
];

const RECURRENCE_TYPES = [
  { key: 'once',     label: 'Jednorazowo' },
  { key: 'weekly',   label: 'Co tydzień' },
  { key: 'biweekly', label: 'Co 2 tygodnie' },
] as const;

export default function NewCustomEventScreen() {
  const router = useRouter();
  const c = useThemeColors();
  const styles = useStyles(c);
  const { addEvent, updateEvent, removeEvent, events } = useCustomEventsStore();

  const { editId } = useLocalSearchParams<{ editId?: string }>();
  const existing = editId ? events.find((e) => e.id === editId) : undefined;
  const isEdit = Boolean(existing);

  const [title, setTitle] = useState(existing?.title ?? '');
  const [eventType, setEventType] = useState<CustomEventType>(existing?.eventType ?? 'university');
  const [color, setColor] = useState(existing?.color ?? c.customPalette[0]);
  const [startTime, setStartTime] = useState(existing?.startTime ?? '08:00');
  const [endTime, setEndTime] = useState(existing?.endTime ?? '09:30');
  const [location, setLocation] = useState(existing?.location ?? '');
  const [note, setNote] = useState(existing?.note ?? '');
  const [recurrenceType, setRecurrenceType] = useState<'once' | 'weekly' | 'biweekly'>(
    existing?.recurrence.type ?? 'weekly'
  );
  const [selectedDays, setSelectedDays] = useState<number[]>(
    existing && existing.recurrence.type !== 'once' ? existing.recurrence.days : []
  );
  const [onceDateStr, setOnceDateStr] = useState(
    existing?.recurrence.type === 'once' ? existing.recurrence.date : ''
  );
  const [biweeklyParity, setBiweeklyParity] = useState<'even' | 'odd'>(
    existing?.recurrence.type === 'biweekly' ? existing.recurrence.parity : 'even'
  );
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
    if (recurrenceType === 'once') recurrence = { type: 'once', date: onceDateStr };
    else if (recurrenceType === 'weekly') recurrence = { type: 'weekly', days: selectedDays };
    else recurrence = { type: 'biweekly', days: selectedDays, parity: biweeklyParity };

    const payload = {
      title: title.trim(),
      eventType, color, startTime, endTime, recurrence,
      location: location.trim() || undefined,
      note: note.trim() || undefined,
    };

    if (isEdit && existing) {
      updateEvent(existing.id, payload);
    } else {
      const event: CustomEvent = { id: generateId(), ...payload };
      addEvent(event);
    }
    router.back();
  }

  function handleDelete() {
    if (!existing) return;
    Alert.alert(
      'Usuń kafel',
      `Na pewno usunąć „${existing.title}"?`,
      [
        { text: 'Anuluj', style: 'cancel' },
        {
          text: 'Usuń',
          style: 'destructive',
          onPress: () => { removeEvent(existing.id); router.back(); },
        },
      ]
    );
  }

  function Field({
    label, error, children,
  }: { label: string; error?: string; children: React.ReactNode }) {
    return (
      <View style={styles.field}>
        <Text style={styles.fieldLabel}>{label}</Text>
        {children}
        {error ? <Text style={styles.fieldError}>{error}</Text> : null}
      </View>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.navBar}>
        <Pressable onPress={() => router.back()}>
          <Text style={styles.cancelText}>Anuluj</Text>
        </Pressable>
        <Text style={styles.navTitle}>{isEdit ? 'Edytuj kafel' : 'Nowy kafel'}</Text>
        <Pressable onPress={handleSave}>
          <Text style={styles.saveText}>Zapisz</Text>
        </Pressable>
      </View>

      <ScrollView contentContainerStyle={styles.form} keyboardShouldPersistTaps="handled">
        <Field label="Tytuł" error={errors.title}>
          <TextInput
            style={[styles.input, errors.title && styles.inputError]}
            placeholder="np. WF, Lektorat, Siłownia..."
            placeholderTextColor={c.textMuted}
            value={title}
            onChangeText={setTitle}
          />
        </Field>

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

        <Field label="Kolor">
          <View style={styles.colorRow}>
            {c.customPalette.map((col) => (
              <Pressable
                key={col}
                style={[
                  styles.colorDot,
                  { backgroundColor: col },
                  color === col && styles.colorDotSelected,
                ]}
                onPress={() => setColor(col)}
              />
            ))}
          </View>
        </Field>

        <View style={styles.timeRow}>
          <View style={{ flex: 1 }}>
            <Field label="Początek" error={errors.startTime}>
              <TextInput
                style={[styles.input, errors.startTime && styles.inputError]}
                placeholder="08:00"
                placeholderTextColor={c.textMuted}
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
                placeholderTextColor={c.textMuted}
                value={endTime}
                onChangeText={setEndTime}
                keyboardType="numbers-and-punctuation"
                maxLength={5}
              />
            </Field>
          </View>
        </View>

        <Field label="Powtarzanie">
          <View style={styles.recurrenceRow}>
            {RECURRENCE_TYPES.map((r) => (
              <Pressable
                key={r.key}
                style={[styles.recurrenceBtn, recurrenceType === r.key && styles.recurrenceBtnActive]}
                onPress={() => setRecurrenceType(r.key)}
              >
                <Text style={[
                  styles.recurrenceBtnText,
                  recurrenceType === r.key && styles.recurrenceBtnTextActive,
                ]}>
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
              placeholderTextColor={c.textMuted}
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
                  style={[styles.dayBtn, selectedDays.includes(i) && styles.dayBtnSelected]}
                  onPress={() => toggleDay(i)}
                >
                  <Text style={[
                    styles.dayBtnText,
                    selectedDays.includes(i) && styles.dayBtnTextSelected,
                  ]}>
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
                  style={[styles.recurrenceBtn, biweeklyParity === p && styles.recurrenceBtnActive]}
                  onPress={() => setBiweeklyParity(p)}
                >
                  <Text style={[
                    styles.recurrenceBtnText,
                    biweeklyParity === p && styles.recurrenceBtnTextActive,
                  ]}>
                    {p === 'even' ? 'Parzyste' : 'Nieparzyste'}
                  </Text>
                </Pressable>
              ))}
            </View>
          </Field>
        )}

        <Field label="Lokalizacja (opcjonalnie)">
          <TextInput
            style={styles.input}
            placeholder="np. Sala 404, budynek Rektorat..."
            placeholderTextColor={c.textMuted}
            value={location}
            onChangeText={setLocation}
          />
        </Field>

        <Field label="Notatka (opcjonalnie)">
          <TextInput
            style={[styles.input, styles.inputMultiline]}
            placeholder="Dodatkowe informacje..."
            placeholderTextColor={c.textMuted}
            value={note}
            onChangeText={setNote}
            multiline
            numberOfLines={3}
          />
        </Field>

        {isEdit && (
          <Pressable style={styles.deleteBtn} onPress={handleDelete}>
            <Text style={styles.deleteBtnText}>Usuń kafel</Text>
          </Pressable>
        )}
      </ScrollView>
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
    navTitle: { fontSize: 17, fontWeight: '700', color: c.textPrimary },
    cancelText: { fontSize: 16, color: c.textSecondary },
    saveText: { fontSize: 16, fontWeight: '700', color: c.primary },
    form: { padding: 20, gap: 4, paddingBottom: 60 },
    field: { marginBottom: 16 },
    fieldLabel: { fontSize: 13, fontWeight: '600', color: c.textSecondary, marginBottom: 6 },
    fieldError: { fontSize: 12, color: c.error, marginTop: 4 },
    input: {
      backgroundColor: c.surface,
      borderWidth: 1, borderColor: c.border, borderRadius: 10,
      paddingHorizontal: 14, paddingVertical: 11,
      fontSize: 15, color: c.textPrimary,
    },
    inputError: { borderColor: c.error },
    inputMultiline: { minHeight: 72, textAlignVertical: 'top', paddingTop: 11 },
    typeRow: { flexDirection: 'row', gap: 8 },
    typeBtn: {
      flex: 1, alignItems: 'center',
      paddingVertical: 10, borderRadius: 10,
      borderWidth: 1.5, borderColor: c.border, backgroundColor: c.surface,
    },
    typeBtnActive: { borderColor: c.primary, backgroundColor: c.primaryMuted },
    typeIcon: { fontSize: 20 },
    typeLabel: { fontSize: 11, fontWeight: '600', color: c.textSecondary, marginTop: 3 },
    typeLabelActive: { color: c.primary },
    colorRow: { flexDirection: 'row', gap: 10, flexWrap: 'wrap' },
    colorDot: { width: 32, height: 32, borderRadius: 16 },
    colorDotSelected: { borderWidth: 3, borderColor: c.textPrimary, transform: [{ scale: 1.1 }] },
    timeRow: { flexDirection: 'row', gap: 12 },
    recurrenceRow: { flexDirection: 'row', gap: 8 },
    recurrenceBtn: {
      flex: 1, paddingVertical: 10, borderRadius: 10,
      borderWidth: 1.5, borderColor: c.border,
      alignItems: 'center', backgroundColor: c.surface,
    },
    recurrenceBtnActive: { borderColor: c.primary, backgroundColor: c.primaryMuted },
    recurrenceBtnText: { fontSize: 12, fontWeight: '600', color: c.textSecondary },
    recurrenceBtnTextActive: { color: c.primary },
    daysRow: { flexDirection: 'row', gap: 8 },
    dayBtn: {
      flex: 1, paddingVertical: 10, borderRadius: 10,
      borderWidth: 1.5, borderColor: c.border,
      alignItems: 'center', backgroundColor: c.surface,
    },
    dayBtnSelected: { borderColor: c.primary, backgroundColor: c.primary },
    dayBtnText: { fontSize: 13, fontWeight: '700', color: c.textSecondary },
    dayBtnTextSelected: { color: c.isDark ? c.background : '#fff' },
    parityRow: { flexDirection: 'row', gap: 12 },
    deleteBtn: {
      marginTop: 20,
      paddingVertical: 13,
      borderRadius: 10,
      borderWidth: 1.5,
      borderColor: c.error,
      alignItems: 'center',
    },
    deleteBtnText: { color: c.error, fontWeight: '700', fontSize: 15 },
  }), [c]);
}
