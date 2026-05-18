import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import * as SystemUI from 'expo-system-ui';
import { useEffect } from 'react';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { useThemeColors } from '../src/components/ui/colors';

const queryClient = new QueryClient();

export default function RootLayout() {
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <QueryClientProvider client={queryClient}>
        <ThemedShell />
      </QueryClientProvider>
    </GestureHandlerRootView>
  );
}

function ThemedShell() {
  const c = useThemeColors();

  useEffect(() => {
    // Edge-to-edge na Androidzie sprawia że system nav bar jest transparentny —
    // pod nim widać kolor root viewa, więc to wystarczy żeby pasek dopasował się do motywu.
    SystemUI.setBackgroundColorAsync(c.surface).catch(() => {});
  }, [c.surface]);

  return (
    <>
      <StatusBar style={c.isDark ? 'light' : 'dark'} />
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: c.background },
        }}
      >
        <Stack.Screen name="onboarding/index" />
        <Stack.Screen name="group-picker/index" />
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="plan-preview" />
        <Stack.Screen name="custom-event/new" />
        <Stack.Screen name="custom-event/list" />
      </Stack>
    </>
  );
}
