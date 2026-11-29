import { dayNumber } from '../../data/domain.ts';

export const objectiveGroups = {
  Aesthetic: [
    ['face', 'Facial appearance'], ['fashion', 'Dressing and fashion'],
    ['posture', 'Posture and body language'], ['presence', 'Voice and overall presence'],
  ],
  Mental: [
    ['confidence', 'Confidence'], ['fluency', 'Communication and English fluency'],
    ['consistency', 'Discipline and consistency'], ['stability', 'Emotional stability'],
    ['social', 'Social skills'], ['learning', 'Intellectual development'],
  ],
  Physical: [
    ['physique', 'Athletic and muscular physique'], ['upper-body', 'Broad shoulders and chest'],
    ['waist', 'Reduced abdominal fat'], ['mobility', 'Flexibility and mobility'],
    ['strength', 'Strength and stamina'],
  ],
} as const;

type ObjectiveGroup = keyof typeof objectiveGroups;
export type ObjectiveId = (typeof objectiveGroups)[ObjectiveGroup][number][0];
export type ObjectiveCheckIn = { objectiveId: ObjectiveId; day: string; note?: string };
export const objectives = Object.entries(objectiveGroups).flatMap(([group, items]) =>
  items.map(([id, label]) => ({ group, id, label })));

export function recordObjectiveCheckIn(
  history: readonly ObjectiveCheckIn[], entry: ObjectiveCheckIn, projectStart: string,
): ObjectiveCheckIn[] {
  const offset = dayNumber(entry.day) - dayNumber(projectStart);
  if (offset < 0 || offset >= 180) throw new Error('Choose a date within the Project 180 horizon.');
  if (!objectives.some(({ id }) => id === entry.objectiveId)) throw new Error('Choose a confirmed objective.');
  const note = entry.note?.trim();
  if (note && note.length > 500) throw new Error('Use 500 characters or fewer.');
  return [
    ...history.filter((item) => item.day !== entry.day || item.objectiveId !== entry.objectiveId),
    { objectiveId: entry.objectiveId, day: entry.day, ...(note ? { note } : {}) },
  ];
}

export function objectiveCounts(history: readonly ObjectiveCheckIn[], projectStart: string, throughDay: string) {
  const start = dayNumber(projectStart);
  const through = Math.min(dayNumber(throughDay), start + 179);
  return objectives.map((objective) => ({
    ...objective,
    checkIns: history.filter((item) => {
      if (item.objectiveId !== objective.id) return false;
      const day = dayNumber(item.day);
      return day >= start && day <= through;
    }).length,
  }));
}
