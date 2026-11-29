import type { RecordKind, SharePolicy, SyncOperation, SyncTransport } from '../contracts';

export interface ShareCandidate {
  operationId: string;
  recordId: string;
  kind: RecordKind;
  baseRevision: number | null;
  mutation: SyncOperation['mutation'];
  policy: SharePolicy;
}

export interface Conflict {
  operation: SyncOperation;
  revision: number;
  remote: unknown;
}

export function prepareOperation(candidate: ShareCandidate, approvedKinds: ReadonlySet<RecordKind>): SyncOperation | null {
  if (candidate.policy !== 'authorized' || !approvedKinds.has(candidate.kind)) return null;
  return { ...candidate, policy: 'authorized' };
}

export function enqueue(outbox: readonly SyncOperation[], operation: SyncOperation) {
  if (!operation.operationId || !operation.recordId) throw new Error('Sync requires stable record and operation IDs.');
  const previous = outbox.find((item) => item.operationId === operation.operationId);
  if (!previous) return [...outbox, operation];
  if (JSON.stringify(previous) !== JSON.stringify(operation)) throw new Error('Sync operation ID was reused.');
  return outbox;
}

export async function flushQueue(outbox: readonly SyncOperation[], transport: Pick<SyncTransport, 'push'>, activeKinds: ReadonlySet<RecordKind>) {
  const remaining: SyncOperation[] = [];
  const conflicts: Conflict[] = [];
  const blocked = new Set<string>();
  for (const [index, operation] of outbox.entries()) {
    if (!activeKinds.has(operation.kind)) continue;
    const key = JSON.stringify([operation.kind, operation.recordId]);
    if (blocked.has(key)) { remaining.push(operation); continue; }
    try {
      const result = await transport.push(operation);
      if (result.status === 'conflict') {
        blocked.add(key);
        conflicts.push({ operation, revision: result.revision, remote: result.remote });
        remaining.push(operation);
      }
    } catch {
      remaining.push(...outbox.slice(index).filter(({ kind }) => activeKinds.has(kind)));
      return { remaining, conflicts, interrupted: true };
    }
  }
  return { remaining, conflicts, interrupted: false };
}

export type RemoteRecord = {
  kind: RecordKind;
  recordId: string;
  revision: number;
  fields: Readonly<Record<string, unknown>> | null;
};

export type LocalReplicaRecord = RemoteRecord & { policy: SharePolicy };

export function reconcileRemote(
  current: readonly LocalReplicaRecord[],
  incoming: readonly RemoteRecord[],
  pending: readonly SyncOperation[],
  approvedKinds: ReadonlySet<RecordKind>,
) {
  const keyOf = (record: Pick<RemoteRecord, 'kind' | 'recordId'>) => JSON.stringify([record.kind, record.recordId]);
  const records = new Map(current.map((record) => [keyOf(record), record]));
  const pendingKeys = new Set(pending.map(keyOf));
  const conflicts: { local: LocalReplicaRecord | undefined; remote: RemoteRecord }[] = [];
  for (const remote of incoming) {
    if (!approvedKinds.has(remote.kind)) continue;
    if (!remote.recordId || !Number.isSafeInteger(remote.revision) || remote.revision < 1) {
      throw new Error('Invalid remote record revision.');
    }
    const key = keyOf(remote);
    const local = records.get(key);
    if (local?.policy === 'local-only' || (local && remote.revision <= local.revision)) continue;
    if (pendingKeys.has(key)) {
      conflicts.push({ local, remote });
      continue;
    }
    // A null payload retains a tombstone and its revision, blocking stale replay.
    records.set(key, { ...remote, policy: 'authorized' });
  }
  return { records: [...records.values()], conflicts };
}
