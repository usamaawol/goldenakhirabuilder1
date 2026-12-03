import { doc, getDoc, serverTimestamp, setDoc } from "firebase/firestore";
import { db } from "./firebase";
import type { IslamicLearningProgress, LessonProgressEntry } from "./islamicLearningTypes";

const COLLECTION = "islamicLearningProgress";
const LOCAL_PREFIX = "golden-akhira-islamic-learning:";

function readLocalProgress(userId: string): IslamicLearningProgress | null {
  try {
    const raw = localStorage.getItem(`${LOCAL_PREFIX}${userId}`);
    if (!raw) return null;
    return JSON.parse(raw) as IslamicLearningProgress;
  } catch {
    return null;
  }
}

function writeLocalProgress(userId: string, data: IslamicLearningProgress): void {
  try {
    localStorage.setItem(`${LOCAL_PREFIX}${userId}`, JSON.stringify(data));
  } catch {
    // Ignore storage quota errors
  }
}

function mergeLessonEntries(
  localLessons: Record<string, LessonProgressEntry>,
  remoteLessons: Record<string, LessonProgressEntry>,
): Record<string, LessonProgressEntry> {
  const merged: Record<string, LessonProgressEntry> = { ...remoteLessons };
  for (const [id, entry] of Object.entries(localLessons)) {
    const remote = merged[id];
    if (!remote) {
      merged[id] = entry;
      continue;
    }
    const localCompleted = Boolean(entry.completed);
    const remoteCompleted = Boolean(remote.completed);
    if (localCompleted && !remoteCompleted) {
      merged[id] = entry;
    } else if (localCompleted === remoteCompleted && (entry.updatedAt || "") > (remote.updatedAt || "")) {
      merged[id] = entry;
    }
  }
  return merged;
}

export async function getIslamicLearningProgress(userId: string): Promise<IslamicLearningProgress | null> {
  const local = readLocalProgress(userId);
  if (!userId || userId === "guest" || (typeof navigator !== "undefined" && !navigator.onLine)) {
    return local;
  }

  try {
    const ref = doc(db, COLLECTION, userId);
    const snap = await getDoc(ref);
    if (!snap.exists()) return local;
    const remote = snap.data() as IslamicLearningProgress;
    const mergedLessons = mergeLessonEntries(local?.lessons ?? {}, remote.lessons ?? {});
    const combined: IslamicLearningProgress = {
      ...remote,
      userId,
      lessons: mergedLessons,
      lastLessonId: local?.lastLessonId ?? remote.lastLessonId,
      lastTrackId: local?.lastTrackId ?? remote.lastTrackId,
    };
    writeLocalProgress(userId, combined);
    return combined;
  } catch {
    return local;
  }
}

export async function saveIslamicLearningProgress(
  userId: string,
  lessons: Record<string, LessonProgressEntry>,
  lastLessonId?: string,
  lastTrackId?: string,
): Promise<void> {
  const nowIso = new Date().toISOString();
  const localData: IslamicLearningProgress = {
    userId,
    lessons,
    lastLessonId: lastLessonId ?? undefined,
    lastTrackId: lastTrackId ?? undefined,
    updatedAt: nowIso,
  };
  writeLocalProgress(userId, localData);

  if (!userId || userId === "guest" || (typeof navigator !== "undefined" && !navigator.onLine)) {
    return;
  }

  try {
    const ref = doc(db, COLLECTION, userId);
    await setDoc(
      ref,
      {
        userId,
        lessons,
        lastLessonId: lastLessonId ?? null,
        lastTrackId: lastTrackId ?? null,
        updatedAt: serverTimestamp(),
      },
      { merge: true },
    );
  } catch (err) {
    console.warn("Saved Islamic learning progress offline; cloud sync deferred:", err);
  }
}
