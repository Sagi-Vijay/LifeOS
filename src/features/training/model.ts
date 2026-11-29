import { dayNumber } from '../../data/domain.ts';

export type Movement = {
  id: string;
  name: string;
  category: 'strength' | 'mobility';
  equipment: readonly string[];
  restrictionTags: readonly string[];
  tutorialUrl?: string;
};

export type Restriction = { tag: string; note: string; active: boolean };
type LoggedSet = { reps: number; loadKg: number };
export type MovementLog =
  | { movementId: string; status: 'completed'; sets?: readonly LoggedSet[]; durationSeconds?: number; note?: string }
  | { movementId: string; status: 'skipped' | 'stopped'; note?: string };

export interface TrainingSession {
  id: string;
  day: string;
  entries: readonly MovementLog[];
}

export interface TrainingState {
  movements: Readonly<Record<string, Movement>>;
  restrictions: readonly Restriction[];
  sessions: Readonly<Record<string, TrainingSession>>;
}

export const emptyTraining: TrainingState = { movements: {}, restrictions: [], sessions: {} };

function nonblank(value: string, label: string) {
  if (!value.trim() || value.length > 120) throw new Error(`Enter a valid ${label}.`);
}

export function saveMovement(state: TrainingState, movement: Movement): TrainingState {
  nonblank(movement.id, 'movement ID');
  nonblank(movement.name, 'movement name');
  if (movement.tutorialUrl && new URL(movement.tutorialUrl).protocol !== 'https:') {
    throw new Error('Tutorial links must use HTTPS.');
  }
  return { ...state, movements: { ...state.movements, [movement.id]: movement } };
}

export function setRestriction(state: TrainingState, restriction: Restriction): TrainingState {
  nonblank(restriction.tag, 'restriction tag');
  nonblank(restriction.note, 'restriction note');
  return {
    ...state,
    restrictions: [...state.restrictions.filter(({ tag }) => tag !== restriction.tag), restriction],
  };
}

export function movementRestrictions(state: TrainingState, movement: Movement) {
  return state.restrictions.filter(({ active, tag }) => active && movement.restrictionTags.includes(tag));
}

export function availableMovements(state: TrainingState, equipment: readonly string[]) {
  return Object.values(state.movements).filter((movement) =>
    movement.equipment.every((item) => equipment.includes(item)) && movementRestrictions(state, movement).length === 0);
}

export function saveTrainingSession(state: TrainingState, session: TrainingSession): TrainingState {
  nonblank(session.id, 'session ID');
  dayNumber(session.day);
  if (!session.entries.length) throw new Error('Log at least one movement.');
  for (const entry of session.entries) {
    const movement = Object.hasOwn(state.movements, entry.movementId) ? state.movements[entry.movementId] : undefined;
    if (!movement) throw new Error('Unknown movement.');
    // Actual historical observations remain loggable. Restrictions gate selection, not historical truth.
    if (entry.status !== 'completed') continue;
    if (movement.category === 'strength') {
      if (entry.durationSeconds !== undefined || !entry.sets?.length || entry.sets.some(({ reps, loadKg }) =>
        !Number.isSafeInteger(reps) || reps < 1 || !Number.isFinite(loadKg) || loadKg < 0)) {
        throw new Error('Record a positive rep count and a nonnegative load for each set.');
      }
    } else if (entry.sets !== undefined || !Number.isSafeInteger(entry.durationSeconds) || entry.durationSeconds! <= 0) {
      throw new Error('Record a positive duration for the mobility movement.');
    }
  }
  return { ...state, sessions: { ...state.sessions, [session.id]: session } };
}

export function summarizeTrainingSession(session: TrainingSession) {
  let completed = 0;
  let skipped = 0;
  let stopped = 0;
  let strengthSets = 0;
  let strengthReps = 0;
  let loggedLoadKgReps = 0;
  let mobilitySeconds = 0;
  for (const entry of session.entries) {
    if (entry.status !== 'completed') {
      if (entry.status === 'skipped') skipped++;
      else stopped++;
      continue;
    }
    completed++;
    mobilitySeconds += entry.durationSeconds ?? 0;
    for (const { reps, loadKg } of entry.sets ?? []) {
      strengthSets++;
      strengthReps += reps;
      loggedLoadKgReps += loadKg * reps;
    }
  }
  return { completed, skipped, stopped, strengthSets, strengthReps, loggedLoadKgReps, mobilitySeconds };
}
