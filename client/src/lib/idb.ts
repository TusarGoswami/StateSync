import { openDB, type IDBPDatabase } from 'idb';

const DB_NAME = 'statesync-db';
const DB_VERSION = 1;
const STORE_NAME = 'kv';

let dbPromise: Promise<IDBPDatabase> | null = null;

function getDb(): Promise<IDBPDatabase> {
  if (!dbPromise) {
    dbPromise = openDB(DB_NAME, DB_VERSION, {
      upgrade(db) {
        if (!db.objectStoreNames.contains(STORE_NAME)) {
          db.createObjectStore(STORE_NAME);
        }
      },
    });
  }
  return dbPromise;
}

export async function idbGet<T>(key: string, namespace = 'default'): Promise<T | undefined> {
  const db = await getDb();
  return db.get(STORE_NAME, `${namespace}:${key}`) as Promise<T | undefined>;
}

export async function idbSet<T>(key: string, value: T, namespace = 'default'): Promise<void> {
  const db = await getDb();
  await db.put(STORE_NAME, value, `${namespace}:${key}`);
}

export async function idbDelete(key: string, namespace = 'default'): Promise<void> {
  const db = await getDb();
  await db.delete(STORE_NAME, `${namespace}:${key}`);
}

export async function idbClearNamespace(namespace = 'default'): Promise<void> {
  const db = await getDb();
  const keys = await db.getAllKeys(STORE_NAME);
  const prefix = `${namespace}:`;
  const tx = db.transaction(STORE_NAME, 'readwrite');
  for (const k of keys) {
    if (typeof k === 'string' && k.startsWith(prefix)) {
      await tx.store.delete(k);
    }
  }
  await tx.done;
}
