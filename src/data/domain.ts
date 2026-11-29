import type { SyncCheckpoint } from './sync/checkpoint';
import type { Memory } from '../features/companion/memory';
import type { ObjectiveCheckIn } from '../features/project180/objectives';
import type { PracticeEntry } from '../features/practice/model';
import type { TrainingState } from '../features/training/model';
import type { NutritionState } from '../features/nutrition/model';

export type ActivityStatus = 'planned' | 'started' | 'completed' | 'skipped';

export interface Activity {
  id: string;
  title: string;
  day: string;
  time: string;
  status: ActivityStatus;
}

export interface Goal {
  id: string;
  title: string;
  target: number;
  progress: number;
}

export interface LifeState {
  activities: Activity[];
  goals: Goal[];
  projectStart: string | null;
  projectCheckIns?: ObjectiveCheckIn[];
  practice?: PracticeEntry[];
  memoryEntries?: Memory[];
  syncCheckpoint?: SyncCheckpoint;
  training?: TrainingState;
  nutrition?: NutritionState;
}

export const emptyState: LifeState = { activities: [], goals: [], projectStart: null };

export function localDay(date = new Date()) {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

export function dayNumber(value: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) throw new Error('Enter a valid date as YYYY-MM-DD.');
  const date = new Date(value + 'T00:00:00Z');
  if (!Number.isFinite(date.getTime()) || date.toISOString().slice(0, 10) !== value) {
    throw new Error('Enter a valid calendar date.');
  }
  return date.getTime() / 86_400_000;
}

function title(value: string) {
  const normalized = value.trim();
  if (!normalized || normalized.length > 100) throw new Error('Enter a title of 1–100 characters.');
  return normalized;
}

export function planActivity(state: LifeState, input: Pick<Activity, 'id' | 'title' | 'day' | 'time'>) {
  dayNumber(input.day);
  if (!/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(input.time)) throw new Error('Enter a time in 24-hour HH:MM format.');
  const existing = state.activities.find((activity) => activity.id === input.id);
  const activity: Activity = { ...input, title: title(input.title), status: existing?.status ?? 'planned' };
  return { ...state, activities: [...state.activities.filter((item) => item.id !== activity.id), activity] };
}

export function setActivityStatus(state: LifeState, id: string, status: ActivityStatus) {
  return { ...state, activities: state.activities.map((item) => item.id === id ? { ...item, status } : item) };
}

export function agenda(state: LifeState, day: string) {
  return state.activities.filter((item) => item.day === day).sort((a, b) => a.time.localeCompare(b.time));
}

export function addGoal(state: LifeState, id: string, name: string, target: number) {
  if (!Number.isSafeInteger(target) || target < 1 || target > 9999) throw new Error('Enter a target from 1 to 9999.');
  if (state.goals.some((goal) => goal.id === id)) return state;
  return { ...state, goals: [...state.goals, { id, title: title(name), target, progress: 0 }] };
}

export function updateGoal(state: LifeState, id: string, amount: number) {
  if (!Number.isSafeInteger(amount)) throw new Error('Enter a whole number.');
  return { ...state, goals: state.goals.map((goal) => goal.id === id
    ? { ...goal, progress: Math.max(0, Math.min(goal.target, goal.progress + amount)) }
    : goal) };
}

export function projectDay(start: string, day: string) {
  return Math.max(0, Math.min(180, dayNumber(day) - dayNumber(start) + 1));
}

export function setProjectStart(state: LifeState, start: string) {
  dayNumber(start);
  return { ...state, projectStart: start };
}

export function fictionalState(day = localDay()): LifeState {
  return {
    projectStart: null,
    activities: [
      { id: 'demo-plan', title: 'Plan the day', day, time: '08:00', status: 'completed' },
      { id: 'demo-walk', title: 'Take a short walk', day, time: '12:30', status: 'planned' },
      { id: 'demo-review', title: 'Reflect and review', day, time: '18:00', status: 'planned' },
    ],
    goals: [{ id: 'demo-goal', title: 'Complete five practice sessions', target: 5, progress: 1 }],
  };
}
