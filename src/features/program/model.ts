import { dayNumber, planActivity, type LifeState } from '../../data/domain.ts';

export const phases = ['Foundation', 'Consistency', 'Development', 'Refinement', 'Expansion', 'Consolidation'];

export function phaseForDay(day: number) {
  return Number.isInteger(day) && day >= 1 && day <= 180 ? phases[Math.floor((day - 1) / 30)] : null;
}

export interface SchedulePreferences {
  wake: string;
  workStart: string;
  workEnd: string;
  bedtime: string;
  commuteMinutes: number;
}

type PlanKind = 'routine' | 'fitness' | 'mobility' | 'nutrition' | 'practice' | 'development' | 'review';
export interface PlannedBlock { slot: string; time: string; title: string; kind: PlanKind; }
export interface ProgramDay { day: string; blocks: PlannedBlock[]; workout: string; meals: readonly string[]; }

const menus = [
  ['Greek yogurt, oats and banana', 'Chicken curry, rice and mixed vegetables', 'Fruit and plain yogurt', 'Moong dal, rice and greens'],
  ['Eggs, oats and fruit', 'Moong dal, rice and greens', 'Fruit and plain yogurt', 'Fish, rice and roasted vegetables'],
  ['Greek yogurt, oats and fruit', 'Chicken and vegetable rice bowl', 'Fruit and plain yogurt', 'Paneer and vegetable rice bowl'],
] as const;

const practice = [
  'Explain a technical concept in 60–90 seconds', 'Practice a three-part daily standup',
  'Read aloud and pause between ideas', 'Explain a decision and one trade-off',
  'Tell a short story using situation, action and result', 'Practice introducing yourself and asking a follow-up question',
  'Compare two practice attempts and choose one improvement',
];

function minutes(value: string) {
  if (!/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(value)) throw new Error('Use 24-hour times in HH:MM format.');
  const [hours, mins] = value.split(':').map(Number);
  return hours * 60 + mins;
}

function clock(value: number) {
  return [Math.floor(value / 60), value % 60].map((part) => String(part).padStart(2, '0')).join(':');
}

export function previewWeek(start: string, preferences: SchedulePreferences): ProgramDay[] {
  const first = dayNumber(start);
  const { commuteMinutes } = preferences;
  if (!Number.isInteger(commuteMinutes) || commuteMinutes < 0 || commuteMinutes > 180) {
    throw new Error('Enter a one-way commute of 0–180 minutes.');
  }
  const wake = minutes(preferences.wake);
  const workStart = minutes(preferences.workStart);
  const workEnd = minutes(preferences.workEnd);
  const bed = minutes(preferences.bedtime);
  if (wake + 30 > workStart - commuteMinutes || workEnd - workStart < 60 || workEnd + commuteMinutes + 60 > bed) {
    throw new Error('Leave at least 30 minutes before the morning commute and 60 minutes after returning home.');
  }

  return Array.from({ length: 7 }, (_, index) => {
    const date = new Date((first + index) * 86_400_000);
    const weekday = date.getUTCDay();
    const day = date.toISOString().slice(0, 10);
    const weekend = weekday === 0 || weekday === 6;
    const trainingDay = weekday === 1 || weekday === 4;
    const meals = menus[index % menus.length];
    const blocks: PlannedBlock[] = [];
    const add = (slot: string, time: number, title: string, kind: PlanKind) =>
      blocks.push({ slot, time: clock(time), title, kind });
    add('wake', wake, 'Wake up and get ready', 'routine');
    add('breakfast', wake + 20, 'Breakfast and morning preparation', 'nutrition');
    if (!weekend) {
      if (commuteMinutes) add('departure', workStart - commuteMinutes, 'Leave for work', 'routine');
      add('work', workStart, 'Work', 'routine');
    }
    const midpoint = Math.floor((wake + bed) / 2);
    const lunch = weekend ? Math.min(wake + 360, midpoint) : Math.floor((workStart + workEnd) / 2);
    add('lunch', lunch, 'Lunch', 'nutrition');
    if (!weekend && commuteMinutes) add('return', workEnd, 'Leave work', 'routine');
    const evening = weekend ? midpoint : workEnd + commuteMinutes;
    add('dinner', evening + 10, 'Dinner', 'nutrition');
    add('practice', evening + 30, practice[weekday], 'practice');
    if (weekday === 0) add('review', bed - 15, 'Weekly review and next-week preparation', 'review');
    else add('close', bed - 15, 'Reflect and prepare for bed', 'development');
    return {
      day, meals, blocks: blocks.sort((a, b) => a.time.localeCompare(b.time)),
      workout: trainingDay ? 'Introductory strength session pending tolerance and exercise review'
        : weekend ? 'Rest or recovery review' : 'Recovery day with optional clinician-approved movement',
    };
  });
}

export function copyReviewedWeek(state: LifeState, week: readonly ProgramDay[]): LifeState {
  // Only user-reviewed routine blocks belong in Today. Training and meal suggestions stay in the plan preview.
  return week.reduce((result, { day, blocks }) => blocks.reduce((next, block) => {
    const id = `program-${day}-${block.slot}`;
    if (next.activities.some((activity) => activity.id === id)) return next;
    return planActivity(next, { id, day, time: block.time, title: block.title });
  }, result), state);
}

export function bmiEstimate(weight: number, height: number) {
  if (!Number.isFinite(weight) || !Number.isFinite(height) || weight <= 0 || height <= 0) {
    throw new Error('Use positive measured weight and height.');
  }
  const value = weight / (height / 100) ** 2;
  if (!Number.isFinite(value)) throw new Error('Use valid measured weight and height.');
  return Math.round(value * 10) / 10;
}
