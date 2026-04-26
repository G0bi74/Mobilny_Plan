export type ScheduleEntrySource = 'api' | 'custom';

export type ScheduleEntry = {
  id: string;
  source: ScheduleEntrySource;
  subject: string;
  type: string;
  startTime: string;   // "HH:MM"
  endTime: string;     // "HH:MM"
  day: number;         // 0=Monday ... 4=Friday
  week: number | null; // null=every, 0=even, 1=odd
  room?: string;
  teacher?: string;
  color?: string;
  note?: string;
};

// Zdarzenie sparsowane ze strony HTML UMCS (students/teacher/room)
export type ScrapedEvent = {
  id: string;          // stabilny klucz: "subject::typeName::day::startTime::group"
  subject: string;
  typeName: string;
  startTime: string;   // "HH:MM"
  endTime: string;     // "HH:MM"
  day: number;         // 0=Monday ... 4=Friday
  group: number;       // numer grupy (1-indexed); 1 gdy brak podziału na grupy
  totalGroups: number; // łączna liczba grup (1 gdy brak podziału)
  teacher?: string;
  room?: string;
};

export type CustomEventType = 'university' | 'sport' | 'work' | 'other';

export type CustomEventRecurrence =
  | { type: 'once'; date: string }
  | { type: 'weekly'; days: number[] }
  | { type: 'biweekly'; days: number[]; parity: 'even' | 'odd' };

export type CustomEvent = {
  id: string;
  title: string;
  eventType: CustomEventType;
  color: string;
  startTime: string;
  endTime: string;
  recurrence: CustomEventRecurrence;
  location?: string;
  note?: string;
};

export type SubjectGroupSelection = {
  subjectKey: string;         // `${subject}::${typeName}`
  groupNumber: number;        // wybrany numer grupy
  subjectName: string;
  activityType: string;
  selectedGroupLabel: string;
};
