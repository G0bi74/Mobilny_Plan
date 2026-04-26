import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

type EventVisibilityState = {
  hiddenEventIds: string[];
  toggleEvent: (id: string) => void;
  isHidden: (id: string) => boolean;
  clear: () => void;
};

export const useEventVisibilityStore = create<EventVisibilityState>()(
  persist(
    (set, get) => ({
      hiddenEventIds: [],
      toggleEvent: (id) =>
        set((s) => ({
          hiddenEventIds: s.hiddenEventIds.includes(id)
            ? s.hiddenEventIds.filter((x) => x !== id)
            : [...s.hiddenEventIds, id],
        })),
      isHidden: (id) => get().hiddenEventIds.includes(id),
      clear: () => set({ hiddenEventIds: [] }),
    }),
    {
      name: 'event-visibility-storage',
      storage: createJSONStorage(() => AsyncStorage),
    }
  )
);
