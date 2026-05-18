import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { ScheduleEntry } from '../types/schedule';

type NotesState = {
  notes: Record<string, string>;
  setNote: (key: string, text: string) => void;
  removeNote: (key: string) => void;
  getNote: (key: string) => string | undefined;
};

export const useNotesStore = create<NotesState>()(
  persist(
    (set, get) => ({
      notes: {},
      setNote: (key, text) => {
        const trimmed = text.trim();
        set((s) => {
          const next = { ...s.notes };
          if (trimmed.length === 0) delete next[key];
          else next[key] = trimmed;
          return { notes: next };
        });
      },
      removeNote: (key) =>
        set((s) => {
          const next = { ...s.notes };
          delete next[key];
          return { notes: next };
        }),
      getNote: (key) => get().notes[key],
    }),
    {
      name: 'notes-storage',
      storage: createJSONStorage(() => AsyncStorage),
    }
  )
);

// Stabilny klucz notatki na podstawie atrybutów zajęć
// (nie używamy entry.id bo dla API entries zawiera niestabilny indeks).
export function getNoteKey(entry: ScheduleEntry): string {
  if (entry.source === 'custom') return `custom-${entry.id}`;
  return `api-${entry.subject}-${entry.type}-d${entry.day}-${entry.startTime}`;
}
