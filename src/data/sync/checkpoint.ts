import type { RecordKind, SyncOperation } from '../contracts';
import { reconcileRemote, type LocalReplicaRecord, type RemoteRecord } from './queue.ts';

export interface SyncCheckpoint {
  cursor: string | null;
  records: readonly LocalReplicaRecord[];
  pending: readonly SyncOperation[];
  pullConflicts: readonly RemoteRecord[];
}

export const emptyCheckpoint: SyncCheckpoint = { cursor: null, records: [], pending: [], pullConflicts: [] };

const kinds: ReadonlySet<unknown> = new Set(['activity', 'goal', 'workout', 'nutrition', 'memory']);

export function applyPullPage(
  checkpoint: SyncCheckpoint, page: { cursor: string; changes: readonly unknown[] }, approvedKinds: ReadonlySet<RecordKind>,
): SyncCheckpoint {
  if (!page.cursor.trim()) throw new Error('A sync page needs a cursor.');
  const remote = page.changes.map((raw): RemoteRecord => {
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) throw new Error('Malformed sync record.');
    const item = raw as Record<string, unknown>;
    if (!kinds.has(item.kind) || typeof item.recordId !== 'string' || !item.recordId.trim() ||
      typeof item.revision !== 'number' || !Number.isSafeInteger(item.revision) || item.revision < 1 ||
      (item.fields !== null && (!item.fields || typeof item.fields !== 'object' || Array.isArray(item.fields)))) {
      throw new Error('Malformed sync record.');
    }
    return { kind: item.kind as RecordKind, recordId: item.recordId, revision: item.revision, fields: item.fields as RemoteRecord['fields'] };
  });
  const { records, conflicts } = reconcileRemote(checkpoint.records, remote, checkpoint.pending, approvedKinds);
  const pullConflicts = new Map<string, RemoteRecord>();
  for (const item of [...checkpoint.pullConflicts, ...conflicts.map(({ remote }) => remote)]) {
    if (!approvedKinds.has(item.kind)) continue;
    const key = JSON.stringify([item.kind, item.recordId]);
    const prior = pullConflicts.get(key);
    if (!prior || prior.revision < item.revision) pullConflicts.set(key, item);
  }
  // Caller commits records, conflicts, and cursor in a single local transaction.
  return { ...checkpoint, cursor: page.cursor, records, pullConflicts: [...pullConflicts.values()] };
}
