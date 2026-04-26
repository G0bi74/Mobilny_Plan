import { useQuery } from '@tanstack/react-query';
import { scrapeStudentPlan, scrapeTeacherPlan, scrapeRoomPlan } from '../api/htmlScraper';
import { useUserStore } from '../store/userStore';
import { useEventVisibilityStore } from '../store/eventVisibilityStore';
import { useCustomEventsStore } from '../store/customEventsStore';
import { buildScheduleForWeek, getEntriesForDay } from '../utils/scheduleBuilder';

export function useSchedule(weekStart: Date) {
  const { mode, studentYearId, teacherId, roomId } = useUserStore();
  const hiddenEventIds = useEventVisibilityStore((s) => s.hiddenEventIds);
  const customEvents = useCustomEventsStore((s) => s.events);

  const queryKey =
    mode === 'student' ? ['activities', 'student', studentYearId]
    : mode === 'teacher' ? ['activities', 'teacher', teacherId]
    : ['activities', 'room', roomId];

  const queryFn = () => {
    if (mode === 'student' && studentYearId) return scrapeStudentPlan(studentYearId);
    if (mode === 'teacher' && teacherId)     return scrapeTeacherPlan(teacherId);
    if (mode === 'room' && roomId)           return scrapeRoomPlan(roomId);
    return Promise.resolve([]);
  };

  const enabled = Boolean(
    (mode === 'student' && studentYearId) ||
    (mode === 'teacher' && teacherId) ||
    (mode === 'room' && roomId)
  );

  const { data: events = [], isLoading, isError, refetch } = useQuery({
    queryKey,
    queryFn,
    enabled,
    staleTime: 1000 * 60 * 30,   // 30 min
    gcTime: 1000 * 60 * 60 * 24, // 24h
  });

  const entries = buildScheduleForWeek(events, customEvents, hiddenEventIds, weekStart);

  return { entries, isLoading, isError, refetch };
}

export function useScheduleDay(weekStart: Date, day: number) {
  const { entries, isLoading, isError, refetch } = useSchedule(weekStart);
  return { entries: getEntriesForDay(entries, day), isLoading, isError, refetch };
}
