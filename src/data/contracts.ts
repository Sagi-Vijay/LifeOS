import type { LifeState } from './domain';

export interface LocalStore {
  load(): Promise<LifeState | undefined>;
  save(value: LifeState): Promise<void>;
}

export type SharePolicy = 'local-only' | 'authorized';
export type RecordKind = 'activity' | 'goal' | 'workout' | 'nutrition' | 'memory';

export interface SyncOperation {
  operationId: string;
  recordId: string;
  kind: RecordKind;
  baseRevision: number | null;
  mutation: { type: 'put'; fields: Readonly<Record<string, unknown>> } | { type: 'delete' };
  policy: 'authorized';
}

export interface SyncTransport {
  push(operation: SyncOperation): Promise<
    { status: 'applied' | 'duplicate'; revision: number } |
    { status: 'conflict'; revision: number; remote: unknown }
  >;
  pull(cursor: string | null): Promise<{ cursor: string; changes: readonly unknown[] }>;
}
