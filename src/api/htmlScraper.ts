import axios from 'axios';
import { ScrapedEvent } from '../types/schedule';

const BASE_WEB = 'https://moria.umcs.lublin.pl';

const DAY_MAP: Record<string, number> = {
  'poniedziałek': 0,
  'wtorek': 1,
  'środa': 2,
  'czwartek': 3,
  'piątek': 4,
};

function parseHtml(html: string, targetHref: string): ScrapedEvent[] {
  const events: ScrapedEvent[] = [];

  // Split by each activity block start
  const parts = html.split('<div class="activity_block"');

  for (let i = 1; i < parts.length; i++) {
    const segment = parts[i];

    const weekdayText = segment.match(/data-weekdaytext="([^"]*)"/)?.[1] ?? '';
    const startTime   = segment.match(/data-starttime="([^"]*)"/)?.[1] ?? '';
    const endTime     = segment.match(/data-endtime="([^"]*)"/)?.[1] ?? '';
    const typeName    = segment.match(/data-typename="([^"]*)"/)?.[1] ?? '';

    const day = DAY_MAP[weekdayText];
    if (day === undefined) continue; // pomijamy sobotę/niedzielę

    const subject = segment.match(/class="subject"[^>]*title="([^"]*)"/)?.[1] ?? '';
    if (!subject || !startTime || !endTime) continue;

    const teacher = segment.match(/href="\/teacher\/\d+"[^>]*title="([^"]*)"/)?.[1];
    const room    = segment.match(/href="\/room\/\d+"[^>]*title="([^"]*)"/)?.[1];

    // Znajdź wpis dla targetHref (tego studenta/prowadzącego/sali)
    // format: (group/totalGroups) w activity_students_group tuż po odpowiednim href
    // Przykład: href="/students/840" ... (4/7)
    const targetPattern = new RegExp(
      `href="${targetHref}"[^<]*</a>\\s*<a class="activity_students_group">\\s*\\((\\d+)/(\\d+)\\)`
    );
    const groupMatch = segment.match(targetPattern);

    // Dla prowadzącego i sali — nie ma (group/total), traktujemy jako 1 grupa
    const group       = groupMatch ? parseInt(groupMatch[1], 10) : 1;
    const totalGroups = groupMatch ? parseInt(groupMatch[2], 10) : 1;

    const id = `${subject}::${typeName}::${day}::${startTime}::${group}`;
    events.push({ id, subject, typeName, startTime, endTime, day, group, totalGroups, teacher, room });
  }

  return events;
}

export async function scrapeStudentPlan(studentYearId: number): Promise<ScrapedEvent[]> {
  const { data: html } = await axios.get<string>(
    `${BASE_WEB}/students/${studentYearId}`,
    { responseType: 'text', timeout: 15000 }
  );
  return parseHtml(html, `/students/${studentYearId}`);
}

export async function scrapeTeacherPlan(teacherId: number): Promise<ScrapedEvent[]> {
  const { data: html } = await axios.get<string>(
    `${BASE_WEB}/teacher/${teacherId}`,
    { responseType: 'text', timeout: 15000 }
  );
  // Dla prowadzącego nie ma (group/total) — każde zajęcie to 1 opcja
  return parseHtml(html, `/teacher/${teacherId}`);
}

export async function scrapeRoomPlan(roomId: number): Promise<ScrapedEvent[]> {
  const { data: html } = await axios.get<string>(
    `${BASE_WEB}/room/${roomId}`,
    { responseType: 'text', timeout: 15000 }
  );
  return parseHtml(html, `/room/${roomId}`);
}
