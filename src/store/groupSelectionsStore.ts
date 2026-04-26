import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { SubjectGroupSelection } from '../types/schedule';

type GroupSelectionsState = {
  selections: Record<string, SubjectGroupSelection>; // key = subjectKey
  setSelection: (selection: SubjectGroupSelection) => void;
  removeSelection: (subjectKey: string) => void;
  getSelectedGroups: () => Record<string, number>; // subjectKey → groupNumber
  clear: () => void;
};

export const useGroupSelectionsStore = create<GroupSelectionsState>()(
  persist(
    (set, get) => ({
      selections: {},
      setSelection: (selection) =>
        set((s) => ({
          selections: { ...s.selections, [selection.subjectKey]: selection },
        })),
      removeSelection: (subjectKey) =>
        set((s) => {
          const next = { ...s.selections };
          delete next[subjectKey];
          return { selections: next };
        }),
      getSelectedGroups: () => {
        const result: Record<string, number> = {};
        for (const [key, sel] of Object.entries(get().selections)) {
          result[key] = sel.groupNumber;
        }
        return result;
      },
      clear: () => set({ selections: {} }),
    }),
    {
      name: 'group-selections-storage',
      storage: createJSONStorage(() => AsyncStorage),
    }
  )
);
