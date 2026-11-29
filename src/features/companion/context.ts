import type { LifeState } from '../../data/domain';
import { relevantMemory, type Memory } from './memory.ts';

export type CompanionContext = {
  day: string;
  activities: Readonly<{ planned: number; started: number; completed: number; skipped: number }>;
  goals: Readonly<{ tracked: number; reached: number }>;
  memory: readonly Pick<Memory, 'summary' | 'sourceRecordId' | 'observedDay'>[];
};

export interface OnDeviceCompanionModel {
  suggest(prompt: string, context: CompanionContext): Promise<string>;
}

export function buildCompanionContext(
  state: LifeState, memory: readonly Memory[], prompt: string, day: string,
  visibility: { scope: 'local' } | { scope: 'shared'; activityIds: ReadonlySet<string>; goalIds: ReadonlySet<string> },
): CompanionContext {
  const activities = { planned: 0, started: 0, completed: 0, skipped: 0 };
  for (const item of state.activities) {
    if (item.day === day && (visibility.scope === 'local' || visibility.activityIds.has(item.id))) activities[item.status]++;
  }
  const goals = state.goals.filter((item) => visibility.scope === 'local' || visibility.goalIds.has(item.id));
  return {
    day,
    activities,
    goals: { tracked: goals.length, reached: goals.filter((item) => item.progress >= item.target).length },
    memory: relevantMemory(memory, prompt, day, visibility.scope).map(({ summary, sourceRecordId, observedDay }) =>
      ({ summary, sourceRecordId, observedDay })),
  };
}

export async function companionSummary(prompt: string, context: CompanionContext, model?: OnDeviceCompanionModel) {
  const { activities, goals } = context;
  const total = activities.planned + activities.started + activities.completed + activities.skipped;
  const facts = `${activities.completed} of ${total} scheduled activities completed; ${goals.reached} of ${goals.tracked} goals reached.`;
  let suggestion: string | null = null;
  if (model) {
    try { suggestion = (await model.suggest(prompt, context)).trim() || null; }
    catch { /* The factual summary works without a model. */ }
  }
  return { facts, suggestion, evidence: context.memory };
}
