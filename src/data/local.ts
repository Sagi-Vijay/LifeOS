import { openDatabaseAsync } from 'expo-sqlite';
import type { LocalStore } from './contracts';
import { createSnapshots, readSnapshot, writeSnapshot } from './snapshot-sql';

async function open() {
  const database = await openDatabaseAsync('lifeos-fictional.db');
  await database.execAsync(createSnapshots);
  return database;
}

let connection: ReturnType<typeof open> | undefined;
const db = () => connection ??= open().catch((error) => { connection = undefined; throw error; });

export const store: LocalStore = {
  async load() {
    const row = await (await db()).getFirstAsync<{ payload: string }>(readSnapshot);
    return row ? JSON.parse(row.payload) : undefined;
  },
  async save(value) {
    await (await db()).runAsync(
      writeSnapshot,
      JSON.stringify(value),
    );
  },
};
