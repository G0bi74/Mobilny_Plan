import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

export type ProfileMode = 'student' | 'teacher' | 'room';

type UserState = {
  mode: ProfileMode;
  studentYearId: number | null;
  studentYearName: string | null;
  teacherId: number | null;
  teacherName: string | null;
  roomId: number | null;
  roomName: string | null;
  onboardingDone: boolean;
  groupPickerDone: boolean;

  setStudentProfile: (id: number, name: string) => void;
  setTeacherProfile: (id: number, name: string) => void;
  setRoomProfile: (id: number, name: string) => void;
  setOnboardingDone: () => void;
  setGroupPickerDone: () => void;
  reset: () => void;
};

const initialState = {
  mode: 'student' as ProfileMode,
  studentYearId: null,
  studentYearName: null,
  teacherId: null,
  teacherName: null,
  roomId: null,
  roomName: null,
  onboardingDone: false,
  groupPickerDone: false,
};

export const useUserStore = create<UserState>()(
  persist(
    (set) => ({
      ...initialState,
      setStudentProfile: (id, name) =>
        set({ mode: 'student', studentYearId: id, studentYearName: name, groupPickerDone: false }),
      setTeacherProfile: (id, name) =>
        set({ mode: 'teacher', teacherId: id, teacherName: name }),
      setRoomProfile: (id, name) =>
        set({ mode: 'room', roomId: id, roomName: name }),
      setOnboardingDone: () => set({ onboardingDone: true }),
      setGroupPickerDone: () => set({ groupPickerDone: true }),
      reset: () => set(initialState),
    }),
    {
      name: 'user-storage',
      storage: createJSONStorage(() => AsyncStorage),
    }
  )
);
