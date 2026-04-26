export const Colors = {
  primary: '#003B7A',
  primaryLight: '#0055B3',
  accent: '#E8A000',
  background: '#F5F7FA',
  surface: '#FFFFFF',
  border: '#E2E8F0',
  textPrimary: '#1A202C',
  textSecondary: '#718096',
  textMuted: '#A0AEC0',
  error: '#E53E3E',
  success: '#38A169',
  warning: '#D69E2E',

  activityTypes: {
    wykład: '#003B7A',
    ćwiczenia: '#2D6A4F',
    laboratorium: '#7B2D8B',
    seminarium: '#C05621',
    lektorat: '#2B6CB0',
    other: '#4A5568',
  } as Record<string, string>,

  customEventTypes: {
    university: '#003B7A',
    sport: '#2D6A4F',
    work: '#C05621',
    other: '#4A5568',
  },

  customPalette: [
    '#003B7A', '#2D6A4F', '#7B2D8B', '#C05621',
    '#B7791F', '#2B6CB0', '#276749', '#702459',
  ],
};

export function getActivityColor(type: string): string {
  const normalized = type.toLowerCase();
  for (const [key, color] of Object.entries(Colors.activityTypes)) {
    if (normalized.includes(key)) return color;
  }
  return Colors.activityTypes.other;
}
