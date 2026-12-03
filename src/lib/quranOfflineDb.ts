import { deleteDoc, doc, serverTimestamp, setDoc, updateDoc } from "firebase/firestore";
import { db } from "./firebase";

const DB_NAME = "golden-akhira-quran-db";
const DB_VERSION = 1;

export type AudioDownloadStatus = "not_downloaded" | "downloading" | "paused" | "downloaded" | "failed";

export interface SurahAudioDownloadRecord {
  id: string; // `${reciterId}:${surahId}`
  reciterId: string;
  surahId: number;
  status: AudioDownloadStatus;
  downloadedAyahs: number;
  totalAyahs: number;
  bytesEstimated: number;
  updatedAt: string;
  error?: string;
}

export type SyncEntityType = "bookmark" | "note" | "memorization";
export type SyncOperation = "upsert" | "delete";

export interface SyncQueueItem {
  id: string; // `${entity}:${docId}`
  userId: string;
  entity: SyncEntityType;
  operation: SyncOperation;
  collectionName: "quranBookmarks" | "quranNotes" | "quranMemorization";
  docId: string;
  payload?: Record<string, unknown>;
  updatedAt: string;
}

const LOCAL_AUDIO_META_KEY = "golden-akhira-audio-downloads-v1";
const LOCAL_SYNC_QUEUE_KEY = "golden-akhira-quran-sync-queue-v1";

function isIndexedDbAvailable(): boolean {
  return typeof indexedDB !== "undefined";
}

function openQuranDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (!isIndexedDbAvailable()) {
      reject(new Error("IndexedDB unavailable"));
      return;
    }
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const database = req.result;
      if (!database.objectStoreNames.contains("audioDownloads")) {
        database.createObjectStore("audioDownloads", { keyPath: "id" });
      }
      if (!database.objectStoreNames.contains("syncQueue")) {
        database.createObjectStore("syncQueue", { keyPath: "id" });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error ?? new Error("Failed to open IndexedDB"));
  });
}

async function idbGetAll<T>(storeName: string): Promise<T[] | null> {
  try {
    const database = await openQuranDb();
    return await new Promise<T[]>((resolve, reject) => {
      const tx = database.transaction(storeName, "readonly");
      const store = tx.objectStore(storeName);
      const req = store.getAll();
      req.onsuccess = () => resolve((req.result as T[]) ?? []);
      req.onerror = () => reject(req.error);
    });
  } catch {
    return null;
  }
}

async function idbPut<T>(storeName: string, item: T): Promise<boolean> {
  try {
    const database = await openQuranDb();
    return await new Promise<boolean>((resolve, reject) => {
      const tx = database.transaction(storeName, "readwrite");
      const store = tx.objectStore(storeName);
      const req = store.put(item);
      req.onsuccess = () => resolve(true);
      req.onerror = () => reject(req.error);
    });
  } catch {
    return false;
  }
}

async function idbDelete(storeName: string, key: string): Promise<boolean> {
  try {
    const database = await openQuranDb();
    return await new Promise<boolean>((resolve, reject) => {
      const tx = database.transaction(storeName, "readwrite");
      const store = tx.objectStore(storeName);
      const req = store.delete(key);
      req.onsuccess = () => resolve(true);
      req.onerror = () => reject(req.error);
    });
  } catch {
    return false;
  }
}

function readLocalJson<T>(key: string, fallback: T): T {
  if (typeof window === "undefined" || !window.localStorage) return fallback;
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function writeLocalJson<T>(key: string, value: T): void {
  if (typeof window === "undefined" || !window.localStorage) return;
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore quota errors
  }
}

export async function getAllAudioDownloadRecords(): Promise<SurahAudioDownloadRecord[]> {
  const fromIdb = await idbGetAll<SurahAudioDownloadRecord>("audioDownloads");
  if (fromIdb !== null) return fromIdb;
  return readLocalJson<SurahAudioDownloadRecord[]>(LOCAL_AUDIO_META_KEY, []);
}

export async function saveAudioDownloadRecord(record: SurahAudioDownloadRecord): Promise<void> {
  const saved = await idbPut("audioDownloads", record);
  const current = readLocalJson<SurahAudioDownloadRecord[]>(LOCAL_AUDIO_META_KEY, []);
  const next = [record, ...current.filter((r) => r.id !== record.id)];
  writeLocalJson(LOCAL_AUDIO_META_KEY, next);
  if (!saved) {
    // Already persisted in localStorage fallback
  }
}

export async function deleteAudioDownloadRecord(reciterId: string, surahId: number): Promise<void> {
  const id = `${reciterId}:${surahId}`;
  await idbDelete("audioDownloads", id);
  const current = readLocalJson<SurahAudioDownloadRecord[]>(LOCAL_AUDIO_META_KEY, []);
  writeLocalJson(
    LOCAL_AUDIO_META_KEY,
    current.filter((r) => r.id !== id),
  );
}

export async function enqueueSyncItem(item: Omit<SyncQueueItem, "id">): Promise<void> {
  const full: SyncQueueItem = {
    ...item,
    id: `${item.entity}:${item.docId}`,
  };
  await idbPut("syncQueue", full);
  const current = readLocalJson<SyncQueueItem[]>(LOCAL_SYNC_QUEUE_KEY, []);
  writeLocalJson(LOCAL_SYNC_QUEUE_KEY, [full, ...current.filter((x) => x.id !== full.id)]);
  if (typeof window !== "undefined") {
    window.dispatchEvent(new Event("golden-akhira-sync-queue-changed"));
  }
}

export async function getPendingSyncItems(userId?: string): Promise<SyncQueueItem[]> {
  const idbItems = await idbGetAll<SyncQueueItem>("syncQueue");
  const all = idbItems !== null ? idbItems : readLocalJson<SyncQueueItem[]>(LOCAL_SYNC_QUEUE_KEY, []);
  return userId ? all.filter((i) => i.userId === userId) : all;
}

export async function removeSyncItem(id: string): Promise<void> {
  await idbDelete("syncQueue", id);
  const current = readLocalJson<SyncQueueItem[]>(LOCAL_SYNC_QUEUE_KEY, []);
  writeLocalJson(
    LOCAL_SYNC_QUEUE_KEY,
    current.filter((x) => x.id !== id),
  );
  if (typeof window !== "undefined") {
    window.dispatchEvent(new Event("golden-akhira-sync-queue-changed"));
  }
}

export async function syncPendingQuranData(userId?: string | null): Promise<{ synced: number; remaining: number }> {
  if (!userId || (typeof navigator !== "undefined" && !navigator.onLine)) {
    const pending = await getPendingSyncItems(userId ?? undefined);
    return { synced: 0, remaining: pending.length };
  }

  const pending = await getPendingSyncItems(userId);
  let synced = 0;

  for (const item of pending) {
    try {
      const ref = doc(db, item.collectionName, item.docId);
      if (item.operation === "delete") {
        await deleteDoc(ref);
      } else if (item.payload) {
        try {
          await updateDoc(ref, { ...item.payload, updatedAt: serverTimestamp() });
        } catch {
          await setDoc(ref, {
            ...item.payload,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        }
      }
      await removeSyncItem(item.id);
      synced += 1;
    } catch {
      // Keep item in queue for safe retry on next online event
    }
  }

  const remaining = (await getPendingSyncItems(userId)).length;
  return { synced, remaining };
}

export async function clearUserSyncQueue(userId: string): Promise<number> {
  if (!userId) return 0;
  const pending = await getPendingSyncItems(userId);
  for (const item of pending) {
    await removeSyncItem(item.id);
  }
  const current = readLocalJson<SyncQueueItem[]>(LOCAL_SYNC_QUEUE_KEY, []);
  const filtered = current.filter((x) => x.userId !== userId);
  if (filtered.length !== current.length) {
    writeLocalJson(LOCAL_SYNC_QUEUE_KEY, filtered);
  }
  return pending.length;
}
