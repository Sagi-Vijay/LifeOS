import { dayNumber } from '../../data/domain.ts';

export interface Memory {
  id: string;
  kind: 'preference' | 'goal-context' | 'routine-context';
  summary: string;
  sourceRecordId: string;
  observedDay: string;
  expiresDay?: string;
  approved: boolean;
  sharing: 'local-only' | 'authorized';
}

export function saveLocalMemory(
  entries: readonly Memory[], proposal: Omit<Memory, 'approved' | 'sharing'>, approved = false,
): Memory[] {
  const observed = dayNumber(proposal.observedDay);
  if (proposal.expiresDay && dayNumber(proposal.expiresDay) < observed) throw new Error('Expiration precedes observation.');
  const summary = proposal.summary.trim();
  if (!proposal.id.trim() || !proposal.sourceRecordId.trim() || !summary || summary.length > 500) {
    throw new Error('A memory needs a source and a summary of at most 500 characters.');
  }
  const record: Memory = { ...proposal, summary, approved, sharing: 'local-only' };
  return [...entries.filter(({ id }) => id !== record.id), record];
}

export function forgetMemory(entries: readonly Memory[], id: string) {
  return entries.filter((entry) => entry.id !== id);
}

export function relevantMemory(records: readonly Memory[], query: string, day: string, context: 'local' | 'shared') {
  const words = [...new Set(query.toLowerCase().match(/[\p{L}\p{N}]+/gu) ?? [])];
  return records.filter((memory) => memory.approved && memory.observedDay <= day &&
    (!memory.expiresDay || memory.expiresDay >= day) && (context === 'local' || memory.sharing === 'authorized'))
    .map((memory) => {
      const tokens = new Set(memory.summary.toLowerCase().match(/[\p{L}\p{N}]+/gu) ?? []);
      return { memory, score: words.filter((word) => tokens.has(word)).length };
    })
    .filter(({ score }) => score > 0)
    .sort((a, b) => b.score - a.score || b.memory.observedDay.localeCompare(a.memory.observedDay) ||
      a.memory.id.localeCompare(b.memory.id))
    .slice(0, 5)
    .map(({ memory }) => memory);
}
