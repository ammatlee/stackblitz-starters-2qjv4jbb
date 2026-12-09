import type { QueueItem, QueueStorage } from './offlineQueue';

/**
 * Penyimpanan antrean offline di IndexedDB peramban, terpisah per akun (supaya HP bersama tidak mencampur data).
 * Basis data tersendiri ("rdk-queue"), tidak menyentuh cache bacaan di lib/offlineFetch.ts.
 * Hanya dipakai di peramban; mesin antreannya (lib/offlineQueue.ts) tidak bergantung padanya.
 */
const DB_NAME = 'rdk-queue';
const STORE = 'queue';

function open(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const r = indexedDB.open(DB_NAME, 1);
    r.onupgradeneeded = () => {
      r.result.createObjectStore(STORE);
    };
    r.onsuccess = () => resolve(r.result);
    r.onerror = () => reject(r.error);
  });
}

function run<T>(mode: IDBTransactionMode, fn: (s: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  return open().then(
    (db) =>
      new Promise<T>((resolve, reject) => {
        const q = fn(db.transaction(STORE, mode).objectStore(STORE));
        q.onsuccess = () => resolve(q.result);
        q.onerror = () => reject(q.error);
      })
  );
}

export function idbQueueStorage(userId: string): QueueStorage {
  const key = `user:${userId}`;
  return {
    load: async () => ((await run<QueueItem[] | undefined>('readonly', (s) => s.get(key) as IDBRequest<QueueItem[] | undefined>)) ?? []),
    save: async (items) => {
      await run<IDBValidKey>('readwrite', (s) => (items.length ? s.put(items, key) : (s.delete(key) as unknown as IDBRequest<IDBValidKey>)));
    },
  };
}
