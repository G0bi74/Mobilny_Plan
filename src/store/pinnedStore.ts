import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

export type PinnedEntry = {
  id: string;        // `${mode}-${entityId}`
  mode: 'teacher' | 'room';
  entityId: number;
  label: string;
};

type PinnedState = {
  pinned: PinnedEntry[];
  pin: (entry: PinnedEntry) => void;
  unpin: (id: string) => void;
  isPinned: (id: string) => boolean;
};

export const usePinnedStore = create<PinnedState>()(
  persist(
    (set, get) => ({
      pinned: [],
      pin: (entry) =>
        set((s) => ({ pinned: [...s.pinned.filter((p) => p.id !== entry.id), entry] })),
      unpin: (id) =>
        set((s) => ({ pinned: s.pinned.filter((p) => p.id !== id) })),
      isPinned: (id) => get().pinned.some((p) => p.id === id),
    }),
    {
      name: 'pinned-storage',
      storage: createJSONStorage(() => AsyncStorage),
    }
  )
);
