import { useEffect, useMemo } from 'react';
import { Platform } from 'react-native';
import { useNotificationsStore } from '../store/notificationsStore';
import { addDays, getWeekStart } from '../utils/dateHelpers';
import { useSchedule } from './useSchedule';

// Lazy load — jeśli moduł nie działa, hook po cichu nic nie robi.
// W ŻADNYM wypadku nie może rzucić błędem podczas renderu warstwy layout.
type NotificationsModule = typeof import('expo-notifications');
let cachedModule: NotificationsModule | null = null;
let moduleLoadFailed = false;

async function getNotificationsModule(): Promise<NotificationsModule | null> {
  if (moduleLoadFailed) return null;
  if (cachedModule) return cachedModule;
  try {
    cachedModule = await import('expo-notifications');
    return cachedModule;
  } catch (e) {
    console.warn('expo-notifications not available:', e);
    moduleLoadFailed = true;
    return null;
  }
}

let handlerInitialized = false;
let channelInitialized = false;

async function ensureSetup(): Promise<NotificationsModule | null> {
  const Notifications = await getNotificationsModule();
  if (!Notifications) return null;

  if (!handlerInitialized) {
    try {
      Notifications.setNotificationHandler({
        handleNotification: async () => ({
          shouldShowBanner: true,
          shouldShowList: true,
          shouldPlaySound: false,
          shouldSetBadge: false,
        }),
      });
      handlerInitialized = true;
    } catch (e) {
      console.warn('setNotificationHandler failed:', e);
    }
  }

  if (!channelInitialized && Platform.OS === 'android') {
    try {
      await Notifications.setNotificationChannelAsync('classes', {
        name: 'Zajęcia',
        importance: Notifications.AndroidImportance.DEFAULT,
        lightColor: '#003B7A',
      });
      channelInitialized = true;
    } catch (e) {
      console.warn('setNotificationChannelAsync failed:', e);
    }
  }

  return Notifications;
}

export async function requestNotificationsPermission(): Promise<boolean> {
  const Notifications = await ensureSetup();
  if (!Notifications) return false;
  try {
    const existing = await Notifications.getPermissionsAsync();
    if (existing.status === 'granted') return true;
    const requested = await Notifications.requestPermissionsAsync();
    return requested.status === 'granted';
  } catch (e) {
    console.warn('requestPermissions failed:', e);
    return false;
  }
}

export function useNotificationsScheduler() {
  const enabled = useNotificationsStore((s) => s.enabled);
  const leadMinutes = useNotificationsStore((s) => s.leadMinutes);
  const currentWeekStart = useMemo(() => getWeekStart(new Date()), []);
  const { entries } = useSchedule(currentWeekStart);

  useEffect(() => {
    let cancelled = false;

    (async () => {
      const Notifications = await ensureSetup();
      if (!Notifications || cancelled) return;

      try {
        await Notifications.cancelAllScheduledNotificationsAsync();
      } catch {
        return;
      }

      if (!enabled || entries.length === 0 || cancelled) return;

      try {
        const perm = await Notifications.getPermissionsAsync();
        if (perm.status !== 'granted' || cancelled) return;
      } catch {
        return;
      }

      const now = new Date();
      for (const entry of entries) {
        if (cancelled) return;

        const classDate = addDays(currentWeekStart, entry.day);
        const [h, m] = entry.startTime.split(':').map(Number);
        classDate.setHours(h, m, 0, 0);

        const triggerDate = new Date(classDate.getTime() - leadMinutes * 60_000);
        if (triggerDate <= now) continue;

        try {
          await Notifications.scheduleNotificationAsync({
            content: {
              title: entry.subject,
              body:
                `Za ${leadMinutes} min · ${entry.startTime}` +
                (entry.room ? ` · ${entry.room}` : ''),
              data: { entryId: entry.id },
            },
            trigger: {
              type: Notifications.SchedulableTriggerInputTypes.DATE,
              date: triggerDate,
            },
          });
        } catch {
          // ignore single failure
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [enabled, leadMinutes, entries, currentWeekStart]);
}
