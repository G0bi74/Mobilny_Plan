import { getISOWeek, startOfWeek } from 'date-fns';
import { pl } from 'date-fns/locale';

export const DAYS_PL = ['Poniedziałek', 'Wtorek', 'Środa', 'Czwartek', 'Piątek'];
export const DAYS_SHORT = ['Pn', 'Wt', 'Śr', 'Cz', 'Pt'];

export function getWeekStart(date: Date): Date {
  return startOfWeek(date, { weekStartsOn: 1, locale: pl });
}

export function getWeekParity(date: Date): 'even' | 'odd' {
  return getISOWeek(date) % 2 === 0 ? 'even' : 'odd';
}

export function timeToMinutes(time: string): number {
  const [h, m] = time.split(':').map(Number);
  return h * 60 + m;
}

export function minutesToTime(minutes: number): string {
  const h = Math.floor(minutes / 60).toString().padStart(2, '0');
  const m = (minutes % 60).toString().padStart(2, '0');
  return `${h}:${m}`;
}

export function formatDateKey(date: Date): string {
  return date.toISOString().split('T')[0];
}

export function addDays(date: Date, days: number): Date {
  const d = new Date(date);
  d.setDate(d.getDate() + days);
  return d;
}

// 0=Pon … 6=Niedz (zgodne z `day` w ScrapedEvent)
export function getTodayWeekday(date = new Date()): number {
  return (date.getDay() + 6) % 7;
}

export function getNowMinutes(date = new Date()): number {
  return date.getHours() * 60 + date.getMinutes();
}

export function formatTimeUntil(diffMinutes: number): string {
  if (diffMinutes < 1) return 'Za chwilę';
  if (diffMinutes < 60) return `za ${diffMinutes} min`;
  const h = Math.floor(diffMinutes / 60);
  const m = diffMinutes % 60;
  if (m === 0) return `za ${h} h`;
  return `za ${h} h ${m} min`;
}
