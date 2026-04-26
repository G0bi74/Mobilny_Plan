import { useQuery } from '@tanstack/react-query';
import { scrapeStudentPlan } from '../api/htmlScraper';
import { useGroupSelectionsStore } from '../store/groupSelectionsStore';
import { ScrapedEvent } from '../types/schedule';
import { buildSubjectKey, groupEventsBySubject } from '../utils/scheduleBuilder';

export type GroupOption = {
  groupNumber: number;
  timeLabel: string;  // "Wt 09:00–10:45"
  teacher?: string;
};

export type SubjectGroup = {
  subjectKey: string;
  subjectName: string;
  activityType: string;
  options: GroupOption[];
  needsSelection: boolean;  // true gdy totalGroups > 1
};

export function useGroupPicker(studentYearId: number) {
  const { selections, setSelection } = useGroupSelectionsStore();

  const { data: events = [], isLoading, isError } = useQuery({
    queryKey: ['activities', 'student', studentYearId],
    queryFn: () => scrapeStudentPlan(studentYearId),
    staleTime: 1000 * 60 * 30,
  });

  const grouped = groupEventsBySubject(events);

  const subjectGroups: SubjectGroup[] = Array.from(grouped.entries()).map(([key, evs]) => {
    // Zbierz unikalne numery grup
    const groupMap = new Map<number, ScrapedEvent[]>();
    for (const ev of evs) {
      if (!groupMap.has(ev.group)) groupMap.set(ev.group, []);
      groupMap.get(ev.group)!.push(ev);
    }

    const options: GroupOption[] = Array.from(groupMap.entries())
      .sort(([a], [b]) => a - b)
      .map(([groupNum, groupEvs]) => {
        const days = ['Pn', 'Wt', 'Śr', 'Cz', 'Pt'];
        const timeLabel = groupEvs
          .sort((a, b) => a.day - b.day || a.startTime.localeCompare(b.startTime))
          .map((e) => `${days[e.day]} ${e.startTime}–${e.endTime}`)
          .join(', ');
        return { groupNumber: groupNum, timeLabel, teacher: groupEvs[0].teacher };
      });

    const sampleEv = evs[0];
    const needsSelection = sampleEv.totalGroups > 1;

    return {
      subjectKey: key,
      subjectName: sampleEv.subject,
      activityType: sampleEv.typeName,
      options,
      needsSelection,
    };
  });

  const subjectsNeedingSelection = subjectGroups.filter((sg) => sg.needsSelection);
  const totalNeeded    = subjectsNeedingSelection.length;
  const totalSelected  = subjectsNeedingSelection.filter((sg) => selections[sg.subjectKey]).length;

  function selectGroup(subjectKey: string, option: GroupOption, sg: SubjectGroup) {
    setSelection({
      subjectKey,
      groupNumber: option.groupNumber,
      subjectName: sg.subjectName,
      activityType: sg.activityType,
      selectedGroupLabel: `${option.timeLabel}${option.teacher ? ` — ${option.teacher}` : ''}`,
    });
  }

  return {
    subjectGroups,
    subjectsNeedingSelection,
    totalNeeded,
    totalSelected,
    selections,
    selectGroup,
    isLoading,
    isError,
  };
}
