import { Platform, useColorScheme, ViewStyle } from 'react-native';
import { useThemeStore } from '../../store/themeStore';

export type ActivityTypeColors = { ink: string; bg: string };

export type ThemeColors = {
  primary: string;
  primaryLight: string;
  primaryMuted: string;
  accent: string;
  background: string;
  surface: string;
  surfaceElevated: string;
  border: string;
  borderLight: string;
  textPrimary: string;
  textSecondary: string;
  textMuted: string;
  error: string;
  success: string;
  warning: string;
  overlay: string;
  activityTypes: Record<string, ActivityTypeColors>;
  customEventTypes: Record<string, string>;
  customPalette: string[];
  isDark: boolean;
};

const baseAccent = '#E8A000';

export const lightColors: ThemeColors = {
  primary: '#003B7A',
  primaryLight: '#0055B3',
  primaryMuted: '#E8F0FB',
  accent: baseAccent,
  background: '#F0F4F8',
  surface: '#FFFFFF',
  surfaceElevated: '#FFFFFF',
  border: '#E2E8F0',
  borderLight: '#F1F5F9',
  textPrimary: '#1A202C',
  textSecondary: '#64748B',
  textMuted: '#94A3B8',
  error: '#DC2626',
  success: '#16A34A',
  warning: '#D69E2E',
  overlay: 'rgba(0,0,0,0.45)',
  activityTypes: {
    wykład:      { ink: '#1D4ED8', bg: '#EFF6FF' },
    ćwiczenia:   { ink: '#15803D', bg: '#F0FDF4' },
    laboratorium:{ ink: '#7E22CE', bg: '#FAF5FF' },
    seminarium:  { ink: '#C2410C', bg: '#FFF7ED' },
    lektorat:    { ink: '#0369A1', bg: '#F0F9FF' },
    other:       { ink: '#475569', bg: '#F8FAFC' },
  },
  customEventTypes: {
    university: '#1D4ED8',
    sport: '#15803D',
    work: '#C2410C',
    other: '#475569',
  },
  customPalette: [
    '#1D4ED8', '#15803D', '#7E22CE', '#C2410C',
    '#B45309', '#0369A1', '#065F46', '#9D174D',
  ],
  isDark: false,
};

export const darkColors: ThemeColors = {
  primary: '#60A5FA',
  primaryLight: '#93C5FD',
  primaryMuted: 'rgba(96,165,250,0.18)',
  accent: '#FBBF24',
  background: '#0B1220',
  surface: '#172033',
  surfaceElevated: '#1E293B',
  border: '#334155',
  borderLight: '#1F2A3D',
  textPrimary: '#F1F5F9',
  textSecondary: '#94A3B8',
  textMuted: '#64748B',
  error: '#F87171',
  success: '#4ADE80',
  warning: '#FACC15',
  overlay: 'rgba(0,0,0,0.65)',
  activityTypes: {
    wykład:      { ink: '#60A5FA', bg: 'rgba(96,165,250,0.16)' },
    ćwiczenia:   { ink: '#4ADE80', bg: 'rgba(74,222,128,0.16)' },
    laboratorium:{ ink: '#C084FC', bg: 'rgba(192,132,252,0.16)' },
    seminarium:  { ink: '#FB923C', bg: 'rgba(251,146,60,0.16)' },
    lektorat:    { ink: '#38BDF8', bg: 'rgba(56,189,248,0.16)' },
    other:       { ink: '#94A3B8', bg: 'rgba(148,163,184,0.14)' },
  },
  customEventTypes: {
    university: '#60A5FA',
    sport: '#4ADE80',
    work: '#FB923C',
    other: '#94A3B8',
  },
  customPalette: [
    '#60A5FA', '#4ADE80', '#C084FC', '#FB923C',
    '#FBBF24', '#38BDF8', '#34D399', '#F472B6',
  ],
  isDark: true,
};

// Backward-compatible default export (light theme — used by code that hasn't migrated)
export const Colors = lightColors;

export function useThemeColors(): ThemeColors {
  const mode = useThemeStore((s) => s.mode);
  const system = useColorScheme();
  const effective =
    mode === 'system' ? (system === 'dark' ? 'dark' : 'light') : mode;
  return effective === 'dark' ? darkColors : lightColors;
}

export function getActivityColorsFor(type: string, palette: ThemeColors): ActivityTypeColors {
  const normalized = type.toLowerCase();
  for (const [key, val] of Object.entries(palette.activityTypes)) {
    if (normalized.includes(key)) return val;
  }
  return palette.activityTypes.other;
}

// Backward compat — uses light palette
export function getActivityColors(type: string): ActivityTypeColors {
  return getActivityColorsFor(type, lightColors);
}

export function getActivityColor(type: string): string {
  return getActivityColors(type).ink;
}

export const shadow = {
  sm: Platform.select({
    ios: {
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 1 },
      shadowOpacity: 0.08,
      shadowRadius: 3,
    },
    android: { elevation: 2 },
    default: {},
  }) as ViewStyle,
  md: Platform.select({
    ios: {
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 2 },
      shadowOpacity: 0.10,
      shadowRadius: 6,
    },
    android: { elevation: 4 },
    default: {},
  }) as ViewStyle,
};
