import { useState } from 'react';
import { Platform } from 'react-native';
import { scrapeRoomPlan, scrapeStudentPlan, scrapeTeacherPlan } from '../api/htmlScraper';
import { useCustomEventsStore } from '../store/customEventsStore';
import { useEventVisibilityStore } from '../store/eventVisibilityStore';
import { useUserStore } from '../store/userStore';
import { ScheduleEntry, ScrapedEvent } from '../types/schedule';
import { addDays, getWeekStart } from '../utils/dateHelpers';
import { buildScheduleForWeek } from '../utils/scheduleBuilder';

const CALENDAR_TITLE = 'UMCS Plan';
const CALENDAR_COLOR = '#003B7A';

export type ExportState =
  | { status: 'idle' }
  | { status: 'working'; done: number; total: number; phase: string }
  | { status: 'success'; count: number }
  | { status: 'error'; message: string };

async function fetchEvents(
  mode: 'student' | 'teacher' | 'room',
  ids: { studentYearId: number | null; teacherId: number | null; roomId: number | null }
): Promise<ScrapedEvent[]> {
  if (mode === 'student' && ids.studentYearId) return scrapeStudentPlan(ids.studentYearId);
  if (mode === 'teacher' && ids.teacherId)     return scrapeTeacherPlan(ids.teacherId);
  if (mode === 'room' && ids.roomId)           return scrapeRoomPlan(ids.roomId);
  throw new Error('Brak skonfigurowanego profilu');
}

async function loadCalendarModule(): Promise<typeof import('expo-calendar') | null> {
  try {
    return await import('expo-calendar');
  } catch {
    return null;
  }
}

async function getOrCreateCalendar(
  Calendar: typeof import('expo-calendar')
): Promise<string> {
  const calendars = await Calendar.getCalendarsAsync(Calendar.EntityTypes.EVENT);
  const existing = calendars.find((cal) => cal.title === CALENDAR_TITLE);
  if (existing) return existing.id;

  if (Platform.OS === 'ios') {
    const def = await Calendar.getDefaultCalendarAsync();
    return Calendar.createCalendarAsync({
      title: CALENDAR_TITLE,
      color: CALENDAR_COLOR,
      entityType: Calendar.EntityTypes.EVENT,
      sourceId: def.source.id,
      name: CALENDAR_TITLE,
      ownerAccount: 'personal',
      accessLevel: Calendar.CalendarAccessLevel.OWNER,
    });
  }

  return Calendar.createCalendarAsync({
    title: CALENDAR_TITLE,
    color: CALENDAR_COLOR,
    entityType: Calendar.EntityTypes.EVENT,
    source: { isLocalAccount: true, name: CALENDAR_TITLE, type: 'LOCAL' },
    name: CALENDAR_TITLE,
    ownerAccount: CALENDAR_TITLE,
    accessLevel: Calendar.CalendarAccessLevel.OWNER,
  });
}

async function clearCalendar(
  Calendar: typeof import('expo-calendar'),
  calendarId: string
) {
  // Pobierz eventy w szerokim oknie i usuń
  const from = new Date();
  from.setMonth(from.getMonth() - 1);
  const to = new Date();
  to.setMonth(to.getMonth() + 6);

  try {
    const events = await Calendar.getEventsAsync([calendarId], from, to);
    for (const event of events) {
      try {
        await Calendar.deleteEventAsync(event.id);
      } catch {
        // ignore
      }
    }
  } catch {
    // ignore
  }
}

export function useCalendarExport() {
  const [state, setState] = useState<ExportState>({ status: 'idle' });

  async function exportToCalendar(weeksAhead = 8): Promise<void> {
    const Calendar = await loadCalendarModule();
    if (!Calendar) {
      setState({ status: 'error', message: 'Moduł kalendarza nie jest dostępny.' });
      return;
    }

    setState({ status: 'working', done: 0, total: 0, phase: 'Sprawdzam uprawnienia…' });

    let permStatus = 'undetermined';
    try {
      const existing = await Calendar.getCalendarPermissionsAsync();
      if (existing.status === 'granted') {
        permStatus = 'granted';
      } else {
        const requested = await Calendar.requestCalendarPermissionsAsync();
        permStatus = requested.status;
      }
    } catch {
      setState({ status: 'error', message: 'Nie udało się sprawdzić uprawnień.' });
      return;
    }

    if (permStatus !== 'granted') {
      setState({
        status: 'error',
        message: 'Brak zgody na zapis do kalendarza. Włącz w ustawieniach systemowych.',
      });
      return;
    }

    setState({ status: 'working', done: 0, total: 0, phase: 'Pobieram plan…' });

    const userState = useUserStore.getState();
    let events: ScrapedEvent[];
    try {
      events = await fetchEvents(userState.mode, {
        studentYearId: userState.studentYearId,
        teacherId: userState.teacherId,
        roomId: userState.roomId,
      });
    } catch (e) {
      setState({
        status: 'error',
        message: e instanceof Error ? e.message : 'Nie udało się pobrać planu.',
      });
      return;
    }

    setState({ status: 'working', done: 0, total: 0, phase: 'Przygotowuję kalendarz…' });

    let calendarId: string;
    try {
      calendarId = await getOrCreateCalendar(Calendar);
    } catch (e) {
      setState({
        status: 'error',
        message: 'Nie udało się utworzyć kalendarza.',
      });
      return;
    }

    setState({ status: 'working', done: 0, total: 0, phase: 'Usuwam stary eksport…' });
    await clearCalendar(Calendar, calendarId);

    // Zbierz wszystkie wpisy dla następnych N tygodni
    const customEvents = useCustomEventsStore.getState().events;
    const hiddenEventIds = useEventVisibilityStore.getState().hiddenEventIds;

    const toCreate: { entry: ScheduleEntry; start: Date; end: Date }[] = [];
    let weekStart = getWeekStart(new Date());

    for (let w = 0; w < weeksAhead; w++) {
      const entries = buildScheduleForWeek(events, customEvents, hiddenEventIds, weekStart);
      for (const entry of entries) {
        const start = addDays(weekStart, entry.day);
        const [sh, sm] = entry.startTime.split(':').map(Number);
        start.setHours(sh, sm, 0, 0);

        const end = new Date(start);
        const [eh, em] = entry.endTime.split(':').map(Number);
        end.setHours(eh, em, 0, 0);

        toCreate.push({ entry, start, end });
      }
      weekStart = addDays(weekStart, 7);
    }

    setState({ status: 'working', done: 0, total: toCreate.length, phase: 'Dodaję wydarzenia…' });

    let createdCount = 0;
    for (let i = 0; i < toCreate.length; i++) {
      const { entry, start, end } = toCreate[i];
      const notes = [entry.type, entry.teacher, entry.note].filter(Boolean).join('\n');
      try {
        await Calendar.createEventAsync(calendarId, {
          title: entry.subject,
          startDate: start,
          endDate: end,
          location: entry.room,
          notes: notes || undefined,
          alarms: [{ relativeOffset: -15 }],
        });
        createdCount++;
      } catch {
        // pomiń pojedyncze błędy
      }
      setState({
        status: 'working',
        done: i + 1,
        total: toCreate.length,
        phase: 'Dodaję wydarzenia…',
      });
    }

    setState({ status: 'success', count: createdCount });
  }

  function reset() {
    setState({ status: 'idle' });
  }

  return { state, exportToCalendar, reset };
}
