import { create } from 'zustand';
import { getThemeFromStorage } from '../utils';
import { ThemeKeyType, ThemeState } from './types';

// store.05: read when the module loads, as the slice's initialState was
export const initialState: ThemeState = {
  selected: getThemeFromStorage() || 'system',
};

interface ThemeActions {
  changeTheme: (theme: ThemeKeyType) => void;
}

export type ThemeStore = ThemeState & ThemeActions;

// store.01: the theme slice as a store; store.04: created at import, no injection
export const useThemeStore = create<ThemeStore>()(set => ({
  ...initialState,
  changeTheme: theme => set({ selected: theme }),
}));
