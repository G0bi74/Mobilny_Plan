import { ScrapedEvent, CustomEvent, ScheduleEntry } from '../types/schedule';
import { getActivityColor } from '../components/ui/colors';
import { getWeekParity } from './dateHelpers';

export function buildSubjectKey(subject: string, typeName: string): string {
  return `${subject}::${typeName}`;
}

/**
 * Groups ScrapedEvent[] by subjectKey. Returns map: subjectKey → list of unique group options.
 * Each group option is identified by its groupNumber.
 */
export function groupEventsBySubject(events: ScrapedEvent[]): Map<string, ScrapedEvent[]> {
  const map = new Map<string, ScrapedEvent[]>();
  for (const ev of events) {
    const key = buildSubjectKey(ev.subject, ev.typeName);
    if (!map.has(key)) map.set(key, []);
    map.get(key)!.push(ev);
  }
  return map;
}

export function filterSelectedEvents(
  events: ScrapedEvent[],
  hiddenEventIds: string[]
): ScrapedEvent[] {
  const hiddenSet = new Set(hiddenEventIds);
  return events.filter((ev) => !hiddenSet.has(ev.id));
}

function scrapedEventToEntry(ev: ScrapedEvent, idx: number): ScheduleEntry {
  return {
    id: `api-${ev.subject}-${ev.typeName}-d${ev.day}-${ev.startTime}-g${ev.group}-${idx}`,
    source: 'api',
    subject: ev.subject,
    type: ev.typeName,
    startTime: ev.startTime,
    endTime: ev.endTime,
    day: ev.day,
    week: null,  // HTML nie zawiera informacji o parzystości
    room: ev.room,
    teacher: ev.teacher,
    color: getActivityColor(ev.typeName),
  };
}

function customEventToScheduleEntries(event: CustomEvent, weekStart: Date): ScheduleEntry[] {
  const entries: ScheduleEntry[] = [];
  const parity = getWeekParity(weekStart);

  if (event.recurrence.type === 'once') {
    const eventDate = new Date(event.recurrence.date);
    const weekStartDate = new Date(weekStart);
    weekStartDate.setHours(0, 0, 0, 0);
    const weekEndDate = new Date(weekStartDate);
    weekEndDate.setDate(weekEndDate.getDate() + 4);
    if (eventDate >= weekStartDate && eventDate <= weekEndDate) {
      const day = (eventDate.getDay() + 6) % 7;
      entries.push({
        id: `custom-${event.id}`,
        source: 'custom',
        subject: event.title,
        type: event.eventType,
        startTime: event.startTime,
        endTime: event.endTime,
        day,
        week: null,
        room: event.location,
        color: event.color,
        note: event.note,
      });
    }
  } else if (event.recurrence.type === 'weekly') {
    for (const day of event.recurrence.days) {
      entries.push({
        id: `custom-${event.id}-day${day}`,
        source: 'custom',
        subject: event.title,
        type: event.eventType,
        startTime: event.startTime,
        endTime: event.endTime,
        day,
        week: null,
        room: event.location,
        color: event.color,
        note: event.note,
      });
    }
  } else if (event.recurrence.type === 'biweekly') {
    if (event.recurrence.parity === parity) {
      for (const day of event.recurrence.days) {
        entries.push({
          id: `custom-${event.id}-day${day}`,
          source: 'custom',
          subject: event.title,
          type: event.eventType,
          startTime: event.startTime,
          endTime: event.endTime,
          day,
          week: parity === 'even' ? 0 : 1,
          room: event.location,
          color: event.color,
          note: event.note,
        });
      }
    }
  }
  return entries;
}

function isEntryInWeek(entry: ScheduleEntry, weekStart: Date): boolean {
  if (entry.week === null) return true;
  const parity = getWeekParity(weekStart);
  return (entry.week === 0 && parity === 'even') || (entry.week === 1 && parity === 'odd');
}

export function buildScheduleForWeek(
  events: ScrapedEvent[],
  customEvents: CustomEvent[],
  hiddenEventIds: string[],
  weekStart: Date
): ScheduleEntry[] {
  const filtered = filterSelectedEvents(events, hiddenEventIds);

  const apiEntries = filtered.map((ev, i) => scrapedEventToEntry(ev, i));
  const customEntries = customEvents.flatMap((e) =>
    customEventToScheduleEntries(e, weekStart)
  );

  return [...apiEntries, ...customEntries]
    .filter((e) => isEntryInWeek(e, weekStart))
    .sort((a, b) => {
      if (a.day !== b.day) return a.day - b.day;
      return a.startTime.localeCompare(b.startTime);
    });
}

export function getEntriesForDay(entries: ScheduleEntry[], day: number): ScheduleEntry[] {
  return entries.filter((e) => e.day === day);
}
