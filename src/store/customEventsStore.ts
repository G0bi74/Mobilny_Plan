import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { CustomEvent } from '../types/schedule';

type CustomEventsState = {
  events: CustomEvent[];
  addEvent: (event: CustomEvent) => void;
  updateEvent: (id: string, updates: Partial<CustomEvent>) => void;
  removeEvent: (id: string) => void;
};

export const useCustomEventsStore = create<CustomEventsState>()(
  persist(
    (set) => ({
      events: [],
      addEvent: (event) =>
        set((s) => ({ events: [...s.events, event] })),
      updateEvent: (id, updates) =>
        set((s) => ({
          events: s.events.map((e) => (e.id === id ? { ...e, ...updates } : e)),
        })),
      removeEvent: (id) =>
        set((s) => ({ events: s.events.filter((e) => e.id !== id) })),
    }),
    {
      name: 'custom-events-storage',
      storage: createJSONStorage(() => AsyncStorage),
    }
  )
);
