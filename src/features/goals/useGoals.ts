import { useState } from 'react';
import { addGoal, dayNumber, localDay, projectDay, setProjectStart, updateGoal } from '../../data/domain';
import { objectiveCounts, recordObjectiveCheckIn, type ObjectiveId } from '../project180/objectives';
import { useSession } from '../../data/session';

export function useGoals() {
  const { value, error, change } = useSession();
  const [name, setName] = useState('');
  const [target, setTarget] = useState('');
  const [start, setStart] = useState('');
  const [issue, setIssue] = useState('');
  const [busy, setBusy] = useState(false);

  async function perform(task: () => Promise<void>) {
    setIssue(''); setBusy(true);
    try { await task(); }
    catch (cause) { setIssue(cause instanceof Error ? cause.message : 'The change could not be saved.'); }
    finally { setBusy(false); }
  }

  const projectStart = value?.projectStart;
  const today = localDay();
  const elapsed = projectStart ? projectDay(projectStart, today) : null;
  const checkIns = value?.projectCheckIns ?? [];
  const offset = projectStart ? dayNumber(today) - dayNumber(projectStart) : -1;
  return {
    projectStart, elapsed, canCheckIn: offset >= 0 && offset < 180,
    objectives: projectStart ? objectiveCounts(checkIns, projectStart, today).map((objective) => ({
      ...objective,
      checkedToday: checkIns.some((entry) => entry.objectiveId === objective.id && entry.day === today),
    })) : [],
    logObjective: (objectiveId: ObjectiveId) => void perform(() => change((state) => {
      if (!state.projectStart) throw new Error('Set a Project 180 start date first.');
      return { ...state, projectCheckIns: recordObjectiveCheckIn(state.projectCheckIns ?? [],
        { objectiveId, day: today }, state.projectStart) };
    })),
    goals: value?.goals ?? [], ready: Boolean(value),
    name, setName, target, setTarget, start, setStart, issue, error, busy,
    saveStart: () => void perform(() => change((state) => setProjectStart(state, start))),
    adjustGoal: (id: string, amount: number) => void perform(() => change((state) => updateGoal(state, id, amount))),
    saveGoal: () => void perform(async () => {
      const id = globalThis.crypto?.randomUUID?.() ?? `goal-${Date.now()}-${Math.random().toString(36).slice(2)}`;
      if (!/^\d+$/.test(target)) throw new Error('Enter a whole-number target.');
      await change((state) => addGoal(state, id, name, Number(target)));
      setName('');
      setTarget('');
    }),
  };
}

export type GoalsModel = ReturnType<typeof useGoals>;
