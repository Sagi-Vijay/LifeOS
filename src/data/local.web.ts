import type { LocalStore } from './contracts';
import type { LifeState } from './domain';

let connection: Promise<IDBDatabase> | undefined;

function database() {
  connection ??= new Promise<IDBDatabase>((resolve, reject) => {
    const request = indexedDB.open('lifeos-fictional', 1);
    request.onupgradeneeded = () => request.result.createObjectStore('snapshots');
    request.onsuccess = () => {
      const db = request.result;
      db.onversionchange = () => { db.close(); connection = undefined; };
      resolve(db);
    };
    request.onerror = () => reject(request.error);
  }).catch((error) => { connection = undefined; throw error; });
  return connection;
}

async function interact<T>(mode: IDBTransactionMode, run: (store: IDBObjectStore) => IDBRequest<T>) {
  const db = await database();
  return new Promise<T>((resolve, reject) => {
    const tx = db.transaction('snapshots', mode);
    const request = run(tx.objectStore('snapshots'));
    tx.oncomplete = () => resolve(request.result);
    tx.onabort = () => reject(tx.error ?? request.error ?? new Error('Storage transaction interrupted.'));
    tx.onerror = () => reject(tx.error ?? request.error);
  });
}

export const store: LocalStore = {
  load: () => interact<LifeState | undefined>('readonly', (table) => table.get('state')),
  save: async (value) => { await interact('readwrite', (table) => table.put(value, 'state')); },
};
