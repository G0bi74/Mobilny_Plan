import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { ProfileMode } from './userStore';

export type FavoriteEntry = {
  id: string;          // `${mode}-${entityId}`
  mode: ProfileMode;
  entityId: number;
  label: string;
};

type FavoritesState = {
  favorites: FavoriteEntry[];
  addFavorite: (entry: FavoriteEntry) => void;
  removeFavorite: (id: string) => void;
  isFavorite: (id: string) => boolean;
};

export const useFavoritesStore = create<FavoritesState>()(
  persist(
    (set, get) => ({
      favorites: [],
      addFavorite: (entry) =>
        set((s) => ({ favorites: [...s.favorites, entry] })),
      removeFavorite: (id) =>
        set((s) => ({ favorites: s.favorites.filter((f) => f.id !== id) })),
      isFavorite: (id) => get().favorites.some((f) => f.id === id),
    }),
    {
      name: 'favorites-storage',
      storage: createJSONStorage(() => AsyncStorage),
    }
  )
);
