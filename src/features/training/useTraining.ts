import { useState } from 'react';
import { localDay } from '../../data/domain';
import { changeTraining } from '../../data/feature-state';
import { useSession } from '../../data/session';
import {
  availableMovements,
  emptyTraining,
  movementRestrictions,
  saveTrainingSession,
  setRestriction,
  summarizeTrainingSession,
  type MovementLog,
} from './model';
import {
  ensurePlanMovements,
  latestMovementLog,
  mergeSessionEntry,
  mobilityProtocol,
  weeklyWorkoutPlan,
  weekdayPlanIndex,
  type PlannedExercise,
} from './plan';

const KNEE_TAG = 'knee-conscious';

export function useTraining() {
  const { value, error, change } = useSession();
  const today = localDay();
  const rawTraining = value?.training ?? emptyTraining;
  const training = ensurePlanMovements(rawTraining);

  const [selectedDayIndex, setSelectedDayIndex] = useState(() => weekdayPlanIndex(today));
  const [sessionDate, setSessionDate] = useState(today);
  const [activeExerciseId, setActiveExerciseId] = useState('');
  const [setsCount, setSetsCount] = useState('4');
  const [repsCount, setRepsCount] = useState('8');
  const [loadKg, setLoadKg] = useState('');
  const [durationMinutes, setDurationMinutes] = useState('7');
  const [note, setNote] = useState('');
  const [issue, setIssue] = useState('');
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(false);

  const dayPlan = weeklyWorkoutPlan[selectedDayIndex] ?? weeklyWorkoutPlan[0];
  const kneeRestriction = training.restrictions.find((item) => item.tag === KNEE_TAG);
  const isKneePaused = Boolean(kneeRestriction?.active);

  const existingDaySession = Object.values(training.sessions).find((item) => item.day === sessionDate.trim());
  const todaySession = Object.values(training.sessions).find((item) => item.day === today);
  const todaySummary = todaySession ? summarizeTrainingSession(todaySession) : null;
  const sessions = Object.values(training.sessions).sort((a, b) => b.day.localeCompare(a.day));

  async function perform(task: () => Promise<void>) {
    setIssue('');
    setNotice('');
    setBusy(true);
    try {
      await task();
    } catch (cause) {
      setIssue(cause instanceof Error ? cause.message : 'The workout log could not be saved.');
    } finally {
      setBusy(false);
    }
  }

  function selectExercise(ex: PlannedExercise) {
    setIssue('');
    setNotice('');
    setActiveExerciseId(ex.movementId);
    setSetsCount(String(ex.defaultSets));
    setRepsCount(String(ex.defaultReps));
    setDurationMinutes(String(ex.defaultDurationMinutes ?? 5));
    const prev = latestMovementLog(training, ex.movementId);
    if (prev?.log.status === 'completed' && prev.log.sets?.length) {
      setLoadKg(String(prev.log.sets[0].loadKg));
      setSetsCount(String(prev.log.sets.length));
      setRepsCount(String(prev.log.sets[0].reps));
    } else {
      setLoadKg('');
    }
    if (prev?.log.status === 'completed' && prev.log.durationSeconds) {
      setDurationMinutes(String(Math.max(1, Math.round(prev.log.durationSeconds / 60))));
    }
    setNote('');
  }

  function logStrengthOrMobility(movementId: string, category: 'strength' | 'mobility', exerciseName: string) {
    void perform(async () => {
      const day = sessionDate.trim();
      let entry: MovementLog;
      if (category === 'strength') {
        const sets = Number(setsCount.trim());
        const reps = Number(repsCount.trim());
        const weight = Number(loadKg.trim());
        if (!Number.isSafeInteger(sets) || sets < 1 || sets > 20) throw new Error('Enter 1–20 working sets.');
        if (!Number.isSafeInteger(reps) || reps < 1 || reps > 100) throw new Error('Enter a positive rep count.');
        if (!loadKg.trim() || !Number.isFinite(weight) || weight < 0) throw new Error('Enter a nonnegative weight in kg.');
        entry = {
          movementId,
          status: 'completed',
          sets: Array.from({ length: sets }, () => ({ reps, loadKg: weight })),
          ...(note.trim() ? { note: note.trim() } : {}),
        };
      } else {
        const mins = Number(durationMinutes.trim());
        if (!Number.isFinite(mins) || mins <= 0) throw new Error('Enter a positive duration in minutes.');
        entry = {
          movementId,
          status: 'completed',
          durationSeconds: Math.round(mins * 60),
          ...(note.trim() ? { note: note.trim() } : {}),
        };
      }
      await change((state) => changeTraining(state, (current) => {
        const seeded = ensurePlanMovements(current);
        const target = Object.values(seeded.sessions).find((item) => item.day === day);
        const sessionId = target?.id ?? `session-${day}`;
        return saveTrainingSession(seeded, mergeSessionEntry(target, sessionId, day, entry));
      }));
      setActiveExerciseId('');
      setNote('');
      setNotice(`Logged ${exerciseName} for ${day}.`);
    });
  }

  function logStatusOnly(movementId: string, status: 'skipped' | 'stopped', exerciseName: string) {
    void perform(async () => {
      const day = sessionDate.trim();
      const entry: MovementLog = {
        movementId,
        status,
        ...(note.trim() ? { note: note.trim() } : {}),
      };
      await change((state) => changeTraining(state, (current) => {
        const seeded = ensurePlanMovements(current);
        const target = Object.values(seeded.sessions).find((item) => item.day === day);
        const sessionId = target?.id ?? `session-${day}`;
        return saveTrainingSession(seeded, mergeSessionEntry(target, sessionId, day, entry));
      }));
      setActiveExerciseId('');
      setNote('');
      setNotice(`Marked ${exerciseName} as ${status} on ${day}.`);
    });
  }

  function toggleKneeRestriction() {
    void perform(async () => {
      const nextActive = !isKneePaused;
      await change((state) => changeTraining(state, (current) => setRestriction(ensurePlanMovements(current), {
        tag: KNEE_TAG,
        note: 'Pause knee-loading movements on sharp knee pain, instability, swelling, or gait change.',
        active: nextActive,
      })));
      setNotice(nextActive
        ? 'Knee-conscious hold activated: lower-body knee-loading movements are flagged.'
        : 'Knee-conscious hold cleared: proceed within pain-free range.');
    });
  }

  function movementAllowed(movementId: string) {
    const movement = training.movements[movementId];
    if (!movement) return true;
    return movementRestrictions(training, movement).length === 0;
  }

  return {
    ready: Boolean(value),
    busy,
    error,
    issue,
    notice,
    today,
    dayPlan,
    selectedDayIndex,
    setSelectedDayIndex(index: number) { setSelectedDayIndex(index); setActiveExerciseId(''); },
    sessionDate,
    setSessionDate,
    activeExerciseId,
    setActiveExerciseId,
    selectExercise,
    setsCount, setSetsCount,
    repsCount, setRepsCount,
    loadKg, setLoadKg,
    durationMinutes, setDurationMinutes,
    note, setNote,
    logStrengthOrMobility,
    logStatusOnly,
    isKneePaused,
    toggleKneeRestriction,
    movementAllowed,
    availableCount: availableMovements(training, []).length,
    mobilityItems: mobilityProtocol,
    training,
    existingDaySession,
    todaySummary,
    sessions,
    latestFor: (movementId: string) => latestMovementLog(training, movementId),
    summarize: summarizeTrainingSession,
  };
}

export type TrainingModel = ReturnType<typeof useTraining>;
