import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from "firebase/firestore";
import { db } from "./firebase";
import { enqueueSyncItem } from "./quranOfflineDb";

export interface QuranBookmark {
  id: string;
  userId: string;
  surahId: number;
  surahName: string;
  surahTransliteration: string;
  ayah: number;
  textPreview: string;
  label?: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface QuranNote {
  id: string;
  userId: string;
  surahId: number;
  surahName: string;
  surahTransliteration: string;
  ayah: number;
  textPreview: string;
  note: string;
  createdAt?: string;
  updatedAt?: string;
}

const LOCAL_BOOKMARKS_PREFIX = "golden-akhira-quran-bookmarks:";
const LOCAL_NOTES_PREFIX = "golden-akhira-quran-notes:";

function ayahDocId(userId: string, surahId: number, ayah: number) {
  return `${userId}_${surahId}_${ayah}`;
}

function previewText(text: string, max = 120) {
  const clean = text.replace(/\s+/g, " ").trim();
  return clean.length > max ? `${clean.slice(0, max).trim()}…` : clean;
}

function readLocalList<T>(prefix: string, userId: string): T[] {
  if (typeof window === "undefined" || !window.localStorage) return [];
  try {
    const raw = window.localStorage.getItem(`${prefix}${userId}`);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as T[]) : [];
  } catch {
    return [];
  }
}

function writeLocalList<T>(prefix: string, userId: string, items: T[]): void {
  if (typeof window === "undefined" || !window.localStorage) return;
  try {
    window.localStorage.setItem(`${prefix}${userId}`, JSON.stringify(items));
  } catch {
    // Ignore storage quota errors
  }
}

function mergeById<T extends { id: string; updatedAt?: string }>(remote: T[], local: T[]): T[] {
  const byId = new Map<string, T>();
  for (const r of remote) byId.set(r.id, r);
  for (const l of local) {
    const existing = byId.get(l.id);
    if (!existing || (l.updatedAt && (!existing.updatedAt || l.updatedAt > existing.updatedAt))) {
      byId.set(l.id, l);
    }
  }
  return Array.from(byId.values());
}

export async function getBookmarks(userId: string): Promise<QuranBookmark[]> {
  const local = readLocalList<QuranBookmark>(LOCAL_BOOKMARKS_PREFIX, userId);
  try {
    const ref = collection(db, "quranBookmarks");
    const snap = await getDocs(query(ref, where("userId", "==", userId)));
    const remote = snap.docs.map((d) => ({ id: d.id, ...d.data() } as QuranBookmark));
    return mergeById(remote, local).sort(
      (a, b) => a.surahId - b.surahId || a.ayah - b.ayah || (b.createdAt || "").localeCompare(a.createdAt || ""),
    );
  } catch (err) {
    console.warn("getBookmarks: Firestore read failed, using local storage.", err);
    return local.sort((a, b) => a.surahId - b.surahId || a.ayah - b.ayah);
  }
}

export async function saveBookmark(
  userId: string,
  input: Omit<QuranBookmark, "id" | "userId" | "createdAt" | "updatedAt">,
): Promise<void> {
  const id = ayahDocId(userId, input.surahId, input.ayah);
  const nowIso = new Date().toISOString();
  const preview = previewText(input.textPreview);

  const trimmedLabel = input.label?.trim() || undefined;

  // Always persist locally so bookmarks work offline and on all pages
  const local = readLocalList<QuranBookmark>(LOCAL_BOOKMARKS_PREFIX, userId);
  const existingLocal = local.find((b) => b.id === id);
  const nextLocal: QuranBookmark[] = [
    {
      id,
      userId,
      surahId: input.surahId,
      surahName: input.surahName,
      surahTransliteration: input.surahTransliteration,
      ayah: input.ayah,
      textPreview: preview,
      ...(trimmedLabel ? { label: trimmedLabel } : {}),
      createdAt: existingLocal?.createdAt ?? nowIso,
      updatedAt: nowIso,
    },
    ...local.filter((b) => b.id !== id),
  ];
  writeLocalList(LOCAL_BOOKMARKS_PREFIX, userId, nextLocal);

  try {
    const ref = doc(db, "quranBookmarks", id);
    const existing = await getDoc(ref);
    const payload = {
      id,
      userId,
      surahId: input.surahId,
      surahName: input.surahName,
      surahTransliteration: input.surahTransliteration,
      ayah: input.ayah,
      textPreview: preview,
      ...(trimmedLabel ? { label: trimmedLabel } : {}),
      updatedAt: serverTimestamp(),
    };
    if (existing.exists()) {
      await updateDoc(ref, payload);
    } else {
      await setDoc(ref, { ...payload, createdAt: serverTimestamp() });
    }
  } catch (err) {
    console.warn("saveBookmark: Firestore write failed, kept in local storage & queued for sync.", err);
    void enqueueSyncItem({
      userId,
      entity: "bookmark",
      operation: "upsert",
      collectionName: "quranBookmarks",
      docId: id,
      payload: {
        id,
        userId,
        surahId: input.surahId,
        surahName: input.surahName,
        surahTransliteration: input.surahTransliteration,
        ayah: input.ayah,
        textPreview: preview,
        ...(trimmedLabel ? { label: trimmedLabel } : {}),
      },
      updatedAt: nowIso,
    });
  }
}

export async function deleteBookmark(userId: string, surahId: number, ayah: number): Promise<void> {
  const id = ayahDocId(userId, surahId, ayah);
  const local = readLocalList<QuranBookmark>(LOCAL_BOOKMARKS_PREFIX, userId);
  writeLocalList(
    LOCAL_BOOKMARKS_PREFIX,
    userId,
    local.filter((b) => b.id !== id),
  );

  try {
    await deleteDoc(doc(db, "quranBookmarks", id));
  } catch (err) {
    console.warn("deleteBookmark: Firestore delete failed, queued for sync.", err);
    void enqueueSyncItem({
      userId,
      entity: "bookmark",
      operation: "delete",
      collectionName: "quranBookmarks",
      docId: id,
      updatedAt: new Date().toISOString(),
    });
  }
}

export async function getNotes(userId: string): Promise<QuranNote[]> {
  const local = readLocalList<QuranNote>(LOCAL_NOTES_PREFIX, userId);
  try {
    const ref = collection(db, "quranNotes");
    const snap = await getDocs(query(ref, where("userId", "==", userId)));
    const remote = snap.docs.map((d) => ({ id: d.id, ...d.data() } as QuranNote));
    return mergeById(remote, local).sort(
      (a, b) => a.surahId - b.surahId || a.ayah - b.ayah || (b.updatedAt || "").localeCompare(a.updatedAt || ""),
    );
  } catch (err) {
    console.warn("getNotes: Firestore read failed, using local storage.", err);
    return local.sort((a, b) => a.surahId - b.surahId || a.ayah - b.ayah);
  }
}

export async function saveNote(
  userId: string,
  input: Omit<QuranNote, "id" | "userId" | "createdAt" | "updatedAt">,
): Promise<void> {
  const id = ayahDocId(userId, input.surahId, input.ayah);
  const nowIso = new Date().toISOString();
  const preview = previewText(input.textPreview);
  const trimmedNote = input.note.trim();

  const local = readLocalList<QuranNote>(LOCAL_NOTES_PREFIX, userId);
  const existingLocal = local.find((n) => n.id === id);
  const nextLocal: QuranNote[] = [
    {
      id,
      userId,
      surahId: input.surahId,
      surahName: input.surahName,
      surahTransliteration: input.surahTransliteration,
      ayah: input.ayah,
      textPreview: preview,
      note: trimmedNote,
      createdAt: existingLocal?.createdAt ?? nowIso,
      updatedAt: nowIso,
    },
    ...local.filter((n) => n.id !== id),
  ];
  writeLocalList(LOCAL_NOTES_PREFIX, userId, nextLocal);

  try {
    const ref = doc(db, "quranNotes", id);
    const existing = await getDoc(ref);
    const payload = {
      id,
      userId,
      surahId: input.surahId,
      surahName: input.surahName,
      surahTransliteration: input.surahTransliteration,
      ayah: input.ayah,
      textPreview: preview,
      note: trimmedNote,
      updatedAt: serverTimestamp(),
    };

    if (existing.exists()) {
      await updateDoc(ref, payload);
    } else {
      await setDoc(ref, { ...payload, createdAt: serverTimestamp() });
    }
  } catch (err) {
    console.warn("saveNote: Firestore write failed, kept in local storage & queued for sync.", err);
    void enqueueSyncItem({
      userId,
      entity: "note",
      operation: "upsert",
      collectionName: "quranNotes",
      docId: id,
      payload: {
        id,
        userId,
        surahId: input.surahId,
        surahName: input.surahName,
        surahTransliteration: input.surahTransliteration,
        ayah: input.ayah,
        textPreview: preview,
        note: trimmedNote,
      },
      updatedAt: nowIso,
    });
  }
}

export async function deleteNote(userId: string, surahId: number, ayah: number): Promise<void> {
  const id = ayahDocId(userId, surahId, ayah);
  const local = readLocalList<QuranNote>(LOCAL_NOTES_PREFIX, userId);
  writeLocalList(
    LOCAL_NOTES_PREFIX,
    userId,
    local.filter((n) => n.id !== id),
  );

  try {
    await deleteDoc(doc(db, "quranNotes", id));
  } catch (err) {
    console.warn("deleteNote: Firestore delete failed, queued for sync.", err);
    void enqueueSyncItem({
      userId,
      entity: "note",
      operation: "delete",
      collectionName: "quranNotes",
      docId: id,
      updatedAt: new Date().toISOString(),
    });
  }
}
