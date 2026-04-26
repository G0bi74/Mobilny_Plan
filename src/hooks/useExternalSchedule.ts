import { useQuery } from '@tanstack/react-query';
import { scrapeTeacherPlan, scrapeRoomPlan } from '../api/htmlScraper';
import { buildScheduleForWeek, getEntriesForDay } from '../utils/scheduleBuilder';

export function useExternalSchedule(
  mode: 'teacher' | 'room',
  id: number,
  weekStart: Date
) {
  const { data: events = [], isLoading, isError, refetch } = useQuery({
    queryKey: ['activities', mode, id],
    queryFn: () => (mode === 'teacher' ? scrapeTeacherPlan(id) : scrapeRoomPlan(id)),
    staleTime: 1000 * 60 * 30,
    gcTime: 1000 * 60 * 60 * 24,
  });

  const entries = buildScheduleForWeek(events, [], [], weekStart);
  return { entries, isLoading, isError, refetch };
}

export function useExternalScheduleDay(
  mode: 'teacher' | 'room',
  id: number,
  weekStart: Date,
  day: number
) {
  const { entries, isLoading, isError, refetch } = useExternalSchedule(mode, id, weekStart);
  return { entries: getEntriesForDay(entries, day), isLoading, isError, refetch };
}
