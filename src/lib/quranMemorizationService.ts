import {
  collection,
  deleteDoc,
  doc,
  getDocs,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from "firebase/firestore";
import { db } from "./firebase";
import { enqueueSyncItem } from "./quranOfflineDb";

export type MemorizationStatus = "not_started" | "in_progress" | "memorized";

export interface MemorizationRange {
  id: string;
  userId: string;
  surahId: number;
  surahName: string;
  surahTransliteration: string;
  fromAyah: number;
  toAyah: number;
  status: MemorizationStatus;
  memorizedSessions: number;
  revisionSessions: number;
  lastMemorizedAt?: string | null;
  lastRevisedAt?: string | null;
  createdAt?: string;
  updatedAt?: string;
}

export interface MemorizationRangeInput {
  surahId: number;
  surahName: string;
  surahTransliteration: string;
  fromAyah: number;
  toAyah: number;
}

const LOCAL_MEMORIZATION_PREFIX = "golden-akhira-quran-memorization:";

function rangeId(userId: string, surahId: number, fromAyah: number, toAyah: number) {
  return `${userId}_${surahId}_${fromAyah}_${toAyah}`;
}

function readLocalRanges(userId: string): MemorizationRange[] {
  if (typeof window === "undefined" || !window.localStorage) return [];
  try {
    const raw = window.localStorage.getItem(`${LOCAL_MEMORIZATION_PREFIX}${userId}`);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as MemorizationRange[]) : [];
  } catch {
    return [];
  }
}

function writeLocalRanges(userId: string, ranges: MemorizationRange[]): void {
  if (typeof window === "undefined" || !window.localStorage) return;
  try {
    window.localStorage.setItem(`${LOCAL_MEMORIZATION_PREFIX}${userId}`, JSON.stringify(ranges));
  } catch {
    // Ignore storage quota errors
  }
}

function sortRanges(ranges: MemorizationRange[]): MemorizationRange[] {
  return [...ranges].sort((a, b) => {
    if (a.surahId !== b.surahId) return a.surahId - b.surahId;
    if (a.fromAyah !== b.fromAyah) return a.fromAyah - b.fromAyah;
    return a.toAyah - b.toAyah;
  });
}

export async function getMemorizationRanges(userId: string): Promise<MemorizationRange[]> {
  const local = readLocalRanges(userId);
  try {
    const ref = collection(db, "quranMemorization");
    const q = query(ref, where("userId", "==", userId));
    const snap = await getDocs(q);
    const remote = snap.docs.map((d) => ({ id: d.id, ...d.data() } as MemorizationRange));
    const byId = new Map<string, MemorizationRange>();
    for (const r of remote) byId.set(r.id, r);
    for (const l of local) {
      const existing = byId.get(l.id);
      if (!existing || (l.updatedAt && (!existing.updatedAt || l.updatedAt > existing.updatedAt))) {
        byId.set(l.id, l);
      }
    }
    return sortRanges(Array.from(byId.values()));
  } catch (err) {
    console.warn("getMemorizationRanges: Firestore read failed, using local storage.", err);
    return sortRanges(local);
  }
}

export async function saveMemorizationRange(
  userId: string,
  input: MemorizationRangeInput,
): Promise<void> {
  const fromAyah = Math.min(input.fromAyah, input.toAyah);
  const toAyah = Math.max(input.fromAyah, input.toAyah);
  const id = rangeId(userId, input.surahId, fromAyah, toAyah);
  const nowIso = new Date().toISOString();

  const local = readLocalRanges(userId);
  const existingLocal = local.find((r) => r.id === id);
  const nextLocal: MemorizationRange[] = existingLocal
    ? local.map((r) =>
        r.id === id
          ? {
              ...r,
              surahName: input.surahName,
              surahTransliteration: input.surahTransliteration,
              updatedAt: nowIso,
            }
          : r,
      )
    : [
        ...local,
        {
          id,
          userId,
          surahId: input.surahId,
          surahName: input.surahName,
          surahTransliteration: input.surahTransliteration,
          fromAyah,
          toAyah,
          status: "not_started",
          memorizedSessions: 0,
          revisionSessions: 0,
          lastMemorizedAt: null,
          lastRevisedAt: null,
          createdAt: nowIso,
          updatedAt: nowIso,
        },
      ];
  writeLocalRanges(userId, nextLocal);

  void (async () => {
    try {
      const ref = doc(db, "quranMemorization", id);
      const existing = await getDocs(query(collection(db, "quranMemorization"), where("userId", "==", userId)));
      const found = existing.docs.find((d) => d.id === id);

      if (found) {
        await updateDoc(ref, {
          surahName: input.surahName,
          surahTransliteration: input.surahTransliteration,
          updatedAt: serverTimestamp(),
        });
        return;
      }

      await setDoc(ref, {
        id,
        userId,
        surahId: input.surahId,
        surahName: input.surahName,
        surahTransliteration: input.surahTransliteration,
        fromAyah,
        toAyah,
        status: "not_started" satisfies MemorizationStatus,
        memorizedSessions: 0,
        revisionSessions: 0,
        lastMemorizedAt: null,
        lastRevisedAt: null,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      console.warn("saveMemorizationRange: Firestore write failed, kept in local storage & queued.", err);
      void enqueueSyncItem({
        userId,
        entity: "memorization",
        operation: "upsert",
        collectionName: "quranMemorization",
        docId: id,
        payload: {
          id,
          userId,
          surahId: input.surahId,
          surahName: input.surahName,
          surahTransliteration: input.surahTransliteration,
          fromAyah,
          toAyah,
          status: existingLocal?.status ?? "not_started",
        },
        updatedAt: nowIso,
      });
    }
  })();
}

export async function updateMemorizationStatus(
  userId: string,
  range: Pick<MemorizationRange, "surahId" | "fromAyah" | "toAyah">,
  status: MemorizationStatus,
): Promise<void> {
  const id = rangeId(userId, range.surahId, range.fromAyah, range.toAyah);
  const local = readLocalRanges(userId);
  writeLocalRanges(
    userId,
    local.map((r) => (r.id === id ? { ...r, status, updatedAt: new Date().toISOString() } : r)),
  );

  void updateDoc(doc(db, "quranMemorization", id), {
    status,
    updatedAt: serverTimestamp(),
  }).catch((err) => {
    console.warn("updateMemorizationStatus: Firestore update failed, queued for sync.", err);
    void enqueueSyncItem({
      userId,
      entity: "memorization",
      operation: "upsert",
      collectionName: "quranMemorization",
      docId: id,
      payload: { status },
      updatedAt: new Date().toISOString(),
    });
  });
}

export async function recordMemorizationSession(
  userId: string,
  range: Pick<MemorizationRange, "surahId" | "fromAyah" | "toAyah" | "memorizedSessions">,
): Promise<void> {
  const id = rangeId(userId, range.surahId, range.fromAyah, range.toAyah);
  const nowIso = new Date().toISOString();
  const local = readLocalRanges(userId);
  writeLocalRanges(
    userId,
    local.map((r) =>
      r.id === id
        ? {
            ...r,
            memorizedSessions: (r.memorizedSessions || 0) + 1,
            lastMemorizedAt: nowIso,
            status: "in_progress",
            updatedAt: nowIso,
          }
        : r,
    ),
  );

  void updateDoc(doc(db, "quranMemorization", id), {
    memorizedSessions: (range.memorizedSessions || 0) + 1,
    lastMemorizedAt: nowIso,
    status: "in_progress",
    updatedAt: serverTimestamp(),
  }).catch((err) => {
    console.warn("recordMemorizationSession: Firestore update failed, kept in local storage.", err);
  });
}

export async function recordRevisionSession(
  userId: string,
  range: Pick<MemorizationRange, "surahId" | "fromAyah" | "toAyah" | "revisionSessions">,
): Promise<void> {
  const id = rangeId(userId, range.surahId, range.fromAyah, range.toAyah);
  const nowIso = new Date().toISOString();
  const local = readLocalRanges(userId);
  writeLocalRanges(
    userId,
    local.map((r) =>
      r.id === id
        ? {
            ...r,
            revisionSessions: (r.revisionSessions || 0) + 1,
            lastRevisedAt: nowIso,
            updatedAt: nowIso,
          }
        : r,
    ),
  );

  void updateDoc(doc(db, "quranMemorization", id), {
    revisionSessions: (range.revisionSessions || 0) + 1,
    lastRevisedAt: nowIso,
    updatedAt: serverTimestamp(),
  }).catch((err) => {
    console.warn("recordRevisionSession: Firestore update failed, kept in local storage.", err);
  });
}

export async function deleteMemorizationRange(
  userId: string,
  range: Pick<MemorizationRange, "surahId" | "fromAyah" | "toAyah">,
): Promise<void> {
  const id = rangeId(userId, range.surahId, range.fromAyah, range.toAyah);
  const local = readLocalRanges(userId);
  writeLocalRanges(
    userId,
    local.filter((r) => r.id !== id),
  );

  void deleteDoc(doc(db, "quranMemorization", id)).catch((err) => {
    console.warn("deleteMemorizationRange: Firestore delete failed, removed from local storage.", err);
  });
}
