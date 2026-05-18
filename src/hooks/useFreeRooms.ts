import { useQueryClient } from '@tanstack/react-query';
import { useCallback, useState } from 'react';
import { scrapeRoomPlan } from '../api/htmlScraper';
import { fetchRoomsList } from '../api/rooms';
import { Room } from '../types/api';
import { ScrapedEvent } from '../types/schedule';
import { getNowMinutes, getTodayWeekday, timeToMinutes } from '../utils/dateHelpers';

export type FreeRoom = {
  room: Room;
  /** Minuty od północy — kiedy zaczyna się następne zajęcie. null = wolna do końca dnia */
  nextOccupiedMin: number | null;
};

export type FreeRoomsStatus = 'idle' | 'loading' | 'ready' | 'error';

type State = {
  status: FreeRoomsStatus;
  progress: { done: number; total: number };
  freeRooms: FreeRoom[];
  error: string | null;
  checkedAt: Date | null;
};

const INITIAL: State = {
  status: 'idle',
  progress: { done: 0, total: 0 },
  freeRooms: [],
  error: null,
  checkedAt: null,
};

const CONCURRENCY = 8;
const STALE_MS = 30 * 60 * 1000; // 30 min — taki sam jak w useSchedule

function isFreeNow(events: ScrapedEvent[], day: number, nowMin: number): boolean {
  for (const ev of events) {
    if (ev.day !== day) continue;
    const start = timeToMinutes(ev.startTime);
    const end = timeToMinutes(ev.endTime);
    if (nowMin >= start && nowMin < end) return false;
  }
  return true;
}

function nextOccupiedAfter(events: ScrapedEvent[], day: number, nowMin: number): number | null {
  let next: number | null = null;
  for (const ev of events) {
    if (ev.day !== day) continue;
    const start = timeToMinutes(ev.startTime);
    if (start > nowMin && (next === null || start < next)) next = start;
  }
  return next;
}

export function useFreeRooms() {
  const queryClient = useQueryClient();
  const [state, setState] = useState<State>(INITIAL);

  const startSearch = useCallback(async () => {
    setState({ ...INITIAL, status: 'loading' });

    let rooms: Room[];
    try {
      rooms = await queryClient.fetchQuery({
        queryKey: ['rooms_list'],
        queryFn: fetchRoomsList,
        staleTime: STALE_MS,
      });
    } catch (e) {
      setState({
        ...INITIAL,
        status: 'error',
        error: 'Nie udało się pobrać listy sal.',
      });
      return;
    }

    const today = getTodayWeekday();
    const nowMin = getNowMinutes();
    setState((s) => ({ ...s, progress: { done: 0, total: rooms.length } }));

    if (today > 4) {
      // weekend — wszystkie sale są "wolne", ale ten widok ma sens raczej w dni robocze.
      // Pokazujemy je wszystkie bez czasu zajętości.
      setState({
        status: 'ready',
        progress: { done: rooms.length, total: rooms.length },
        freeRooms: rooms.map((room) => ({ room, nextOccupiedMin: null })),
        error: null,
        checkedAt: new Date(),
      });
      return;
    }

    const results: FreeRoom[] = [];
    const queue: Room[] = [...rooms];
    let done = 0;

    const workers = Array.from({ length: CONCURRENCY }, async () => {
      while (queue.length > 0) {
        const room = queue.shift();
        if (!room) break;
        try {
          const events = await queryClient.fetchQuery({
            queryKey: ['activities', 'room', room.id],
            queryFn: () => scrapeRoomPlan(room.id),
            staleTime: STALE_MS,
          });
          if (isFreeNow(events, today, nowMin)) {
            results.push({
              room,
              nextOccupiedMin: nextOccupiedAfter(events, today, nowMin),
            });
          }
        } catch {
          // pomiń salę z błędem
        }
        done++;
        setState((s) => ({ ...s, progress: { done, total: rooms.length } }));
      }
    });

    await Promise.all(workers);

    // Posortuj — najpierw te wolne najdłużej (lub do końca dnia), potem rosnąco po czasie do zajęcia
    results.sort((a, b) => {
      if (a.nextOccupiedMin === null && b.nextOccupiedMin === null) {
        return a.room.name.localeCompare(b.room.name);
      }
      if (a.nextOccupiedMin === null) return -1;
      if (b.nextOccupiedMin === null) return 1;
      return b.nextOccupiedMin - a.nextOccupiedMin;
    });

    setState({
      status: 'ready',
      progress: { done: rooms.length, total: rooms.length },
      freeRooms: results,
      error: null,
      checkedAt: new Date(),
    });
  }, [queryClient]);

  return { ...state, startSearch };
}
