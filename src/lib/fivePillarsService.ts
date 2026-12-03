import { doc, getDoc, serverTimestamp, setDoc } from "firebase/firestore";
import { db } from "./firebase";

export interface LessonProgress {
  lessonId: string;
  completed: boolean;
  quizScore: number;
  quizTotal: number;
  completedAt?: string;
  updatedAt?: string;
}

export interface FivePillarsProgress {
  userId: string;
  lessons: Record<string, LessonProgress>;
  lastLessonId?: string;
  updatedAt?: string;
}

const LOCAL_PREFIX = "golden-akhira-five-pillars:";

function readLocalFivePillars(userId: string): FivePillarsProgress | null {
  try {
    const raw = localStorage.getItem(`${LOCAL_PREFIX}${userId}`);
    if (!raw) return null;
    return JSON.parse(raw) as FivePillarsProgress;
  } catch {
    return null;
  }
}

function writeLocalFivePillars(userId: string, data: FivePillarsProgress): void {
  try {
    localStorage.setItem(`${LOCAL_PREFIX}${userId}`, JSON.stringify(data));
  } catch {
    // Ignore storage quota errors
  }
}

export async function getFivePillarsProgress(userId: string): Promise<FivePillarsProgress | null> {
  const local = readLocalFivePillars(userId);
  if (!userId || userId === "guest" || (typeof navigator !== "undefined" && !navigator.onLine)) {
    return local;
  }

  try {
    const ref = doc(db, "fivePillarsProgress", userId);
    const snap = await getDoc(ref);
    if (!snap.exists()) return local;
    const remote = snap.data() as FivePillarsProgress;
    const mergedLessons: Record<string, LessonProgress> = { ...(remote.lessons ?? {}) };
    for (const [id, entry] of Object.entries(local?.lessons ?? {})) {
      const r = mergedLessons[id];
      if (!r || (entry.completed && !r.completed) || (entry.quizScore ?? 0) > (r.quizScore ?? 0)) {
        mergedLessons[id] = entry;
      }
    }
    const combined: FivePillarsProgress = {
      ...remote,
      userId,
      lessons: mergedLessons,
      lastLessonId: local?.lastLessonId ?? remote.lastLessonId,
    };
    writeLocalFivePillars(userId, combined);
    return combined;
  } catch {
    return local;
  }
}

export async function saveFivePillarsProgress(
  userId: string,
  lessons: Record<string, LessonProgress>,
  lastLessonId?: string,
): Promise<void> {
  writeLocalFivePillars(userId, {
    userId,
    lessons,
    lastLessonId,
    updatedAt: new Date().toISOString(),
  });

  if (!userId || userId === "guest" || (typeof navigator !== "undefined" && !navigator.onLine)) {
    return;
  }

  try {
    const ref = doc(db, "fivePillarsProgress", userId);
    await setDoc(
      ref,
      {
        userId,
        lessons,
        lastLessonId: lastLessonId ?? null,
        updatedAt: serverTimestamp(),
      },
      { merge: true },
    );
  } catch (err) {
    console.warn("Saved Five Pillars progress offline; cloud sync deferred:", err);
  }
}
