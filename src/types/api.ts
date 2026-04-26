export type ApiResponse<T> = {
  status: 'ok' | 'error';
  result?: T;
  error?: string;
};

export type ApiListResult<T> = {
  count: number;
  array: T[];
};

export type Teacher = {
  id: number;
  degree: string;
  first_name: string;
  last_name: string;
  department_id: number;
};

export type Room = {
  id: number;
  name: string;
  department_id: number;
  quantity: number;
};

export type StudentYear = {
  id: number;
  name: string;
};

export type ActivityEventStudent = {
  id: number;
  name: string;
  group: number;   // numer grupy, indeksowany od 1
  groups: number;  // łączna liczba grup w tej aktywności
};

export type ActivityEvent = {
  id: number;
  weekday: number;       // 0=niezaplanowane, 1=Poniedziałek, ..., 5=Piątek
  start_time: string;    // "HH:MM"
  end_time: string;      // "HH:MM" (start_time + length + break_length)
  length: string;        // czas trwania bez przerwy "HH:MM"
  break_length: string;  // czas przerwy "HH:MM"
  room_id: number;
  room: string;          // nazwa sali
  students_count: number;
  students_array: ActivityEventStudent[];
};

export type ActivityTeacher = {
  id: number;
  name: string;  // gotowy string: "tytuł imię nazwisko"
};

export type ActivityType = {
  id: number;
  name: string;
  shortcut: string;
};

export type Activity = {
  id: number;
  subject_id: number;
  subject: string;
  event_array: ActivityEvent[];
  teacher_array: ActivityTeacher[];
  teacher_count: number;
  type: ActivityType;
};
