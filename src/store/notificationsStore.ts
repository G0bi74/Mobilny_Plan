import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

export type LeadMinutes = 5 | 10 | 15 | 30;

export const LEAD_OPTIONS: LeadMinutes[] = [5, 10, 15, 30];

type NotificationsState = {
  enabled: boolean;
  leadMinutes: LeadMinutes;
  setEnabled: (v: boolean) => void;
  setLeadMinutes: (m: LeadMinutes) => void;
};

export const useNotificationsStore = create<NotificationsState>()(
  persist(
    (set) => ({
      enabled: false,
      leadMinutes: 15,
      setEnabled: (enabled) => set({ enabled }),
      setLeadMinutes: (leadMinutes) => set({ leadMinutes }),
    }),
    {
      name: 'notifications-storage',
      storage: createJSONStorage(() => AsyncStorage),
    }
  )
);
