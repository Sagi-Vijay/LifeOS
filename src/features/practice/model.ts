import { dayNumber } from '../../data/domain.ts';
import type { ObjectiveId } from '../project180/objectives';

export type PracticeEntry = {
  id: string;
  day: string;
  kind: 'communication' | 'reflection';
  prompt: string;
  observation: string;
  nextStep?: string;
  objectiveId?: ObjectiveId;
};

export function savePractice(entries: readonly PracticeEntry[], entry: PracticeEntry): PracticeEntry[] {
  dayNumber(entry.day);
  const prompt = entry.prompt.trim();
  const observation = entry.observation.trim();
  const nextStep = entry.nextStep?.trim();
  if (!entry.id || !prompt || prompt.length > 160 || !observation || observation.length > 500 ||
      (nextStep?.length ?? 0) > 250) throw new Error('Enter a prompt and observation within the length limits.');
  const { nextStep: _nextStep, ...fields } = entry;
  return [...entries.filter(({ id }) => id !== entry.id), { ...fields, prompt, observation, ...(nextStep ? { nextStep } : {}) }];
}

export function reviewPractice(entries: readonly PracticeEntry[], throughDay: string) {
  const end = dayNumber(throughDay);
  return entries.filter((entry) => {
    const date = dayNumber(entry.day);
    return date >= end - 6 && date <= end;
  }).sort((a, b) => b.day.localeCompare(a.day) || a.id.localeCompare(b.id));
}
