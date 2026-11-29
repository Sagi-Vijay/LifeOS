import { useState } from 'react';
import { agenda, localDay, planActivity, projectDay, setActivityStatus, type Activity, type ActivityStatus } from '../../data/domain';
import { useSession } from '../../data/session';
import { dailyNutrientEstimate } from '../nutrition/model';
import { testReminder } from '../reminders';
import { summarizeTrainingSession } from '../training/model';
import { weeklyWorkoutPlan, weekdayPlanIndex } from '../training/plan';

export function useToday() {
  const { value, error, change } = useSession();
  const [day, setDay] = useState(localDay);
  const [title, setTitle] = useState('');
  const [time, setTime] = useState('');
  const [editing, setEditing] = useState<string>();
  const [notice, setNotice] = useState('');
  const [issue, setIssue] = useState('');
  const [busy, setBusy] = useState(false);
  const entries = value ? agenda(value, day) : [];
  const complete = entries.filter((item) => item.status === 'completed').length;
  const today = localDay();
  const week = Array.from({ length: 7 }, (_, index) => {
    const date = new Date(`${today}T12:00:00`);
    date.setDate(date.getDate() - (6 - index));
    const dateKey = localDay(date);
    const activities = value ? agenda(value, dateKey) : [];
    return { day: dateKey, label: date.toLocaleDateString(undefined, { weekday: 'short' }),
      total: activities.length, done: activities.filter(({ status }) => status === 'completed').length };
  });
  const dayInProject = value?.projectStart ? projectDay(value.projectStart, today) : null;
  const daySessions = Object.values(value?.training?.sessions ?? {}).filter((session) => session.day === day);
  const workouts = daySessions.length;
  const loggedExercises = daySessions.reduce((sum, session) => sum + summarizeTrainingSession(session).completed, 0);
  const workoutPlan = weeklyWorkoutPlan[weekdayPlanIndex(day)] ?? weeklyWorkoutPlan[0];
  const nutrition = value?.nutrition;
  const validDay = /^\d{4}-\d{2}-\d{2}$/.test(day) && Number.isFinite(new Date(`${day}T12:00:00`).getTime());
  const hasNutrition = Boolean(validDay && nutrition && Object.values(nutrition.servings).some((item) => item.day === day && item.mg > 0));
  const dailyTotals = validDay && nutrition && hasNutrition ? dailyNutrientEstimate(nutrition, day) : null;
  const calories = dailyTotals ? Math.round(dailyTotals.energyKcal) : null;
  const proteinGrams = dailyTotals ? Math.round(dailyTotals.proteinG) : null;
  const next = entries.find(({ status }) => status === 'planned' || status === 'started');

  async function perform(task: () => Promise<void>) {
    setIssue('');
    setNotice('');
    setBusy(true);
    try { await task(); }
    catch (cause) { setIssue(cause instanceof Error ? cause.message : 'The action could not be completed.'); }
    finally { setBusy(false); }
  }

  function save() {
    const id = editing ?? globalThis.crypto?.randomUUID?.() ?? `activity-${Date.now()}-${Math.random().toString(36).slice(2)}`;
    void perform(async () => {
      await change((state) => planActivity(state, { id, title, day, time }));
      setTitle(''); setTime(''); setEditing(undefined); setNotice('Activity saved on this device.');
    });
  }

  function edit(activity: Activity) {
    setEditing(activity.id); setTitle(activity.title); setTime(activity.time);
  }

  return {
    day, setDay, title, setTitle, time, setTime, editing, notice, issue, busy, entries, complete,
    ready: Boolean(value), today, week, dayInProject, workouts, loggedExercises, workoutPlan,
    calories, proteinGrams, next,
    error, save, edit,
    cancelEdit() { setEditing(undefined); setTitle(''); setTime(''); },
    changeStatus(id: string, status: ActivityStatus) {
      void perform(() => change((state) => setActivityStatus(state, id, status)));
    },
    requestTestReminder() {
      void perform(async () => setNotice(await testReminder()));
    },
  };
}

export type TodayModel = ReturnType<typeof useToday>;
