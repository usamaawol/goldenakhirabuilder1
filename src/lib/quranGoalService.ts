import { deleteDoc, doc, getDoc, setDoc, updateDoc, increment, serverTimestamp } from "firebase/firestore";
import { db } from "./firebase";

export type Period = "daily" | "weekly" | "monthly";
export type Unit = "pages" | "surah" | "juz";

export interface QuranGoal {
  userId: string;
  period: Period;
  unit: Unit;
  target: number;
  progress: number;
  completed?: boolean;
  createdAt: string;
  updatedAt: string;
}

const LOCAL_GOAL_PREFIX = "golden-akhira-quran-goal:";

interface CachedQuranGoal extends QuranGoal {
  pendingSync?: boolean;
}

function readLocalGoal(userId: string, period: Period): CachedQuranGoal | null {
  if (typeof window === "undefined" || !window.localStorage) return null;
  try {
    const raw = window.localStorage.getItem(`${LOCAL_GOAL_PREFIX}${userId}:${period}`);
    return raw ? (JSON.parse(raw) as CachedQuranGoal) : null;
  } catch {
    return null;
  }
}

function writeLocalGoal(userId: string, period: Period, goal: CachedQuranGoal | null): void {
  if (typeof window === "undefined" || !window.localStorage) return;
  try {
    const key = `${LOCAL_GOAL_PREFIX}${userId}:${period}`;
    if (!goal) window.localStorage.removeItem(key);
    else window.localStorage.setItem(key, JSON.stringify(goal));
  } catch {
    // Ignore storage quota errors
  }
}

export async function saveQuranGoal(
  userId: string,
  period: Period,
  unit: Unit,
  target: number
): Promise<void> {
  const goalRef = doc(db, "quranGoals", `${userId}_${period}`);
  const nowIso = new Date().toISOString();
  const nextGoal: CachedQuranGoal = {
    userId,
    period,
    unit,
    target,
    progress: 0,
    completed: false,
    createdAt: readLocalGoal(userId, period)?.createdAt ?? nowIso,
    updatedAt: nowIso,
    pendingSync: false,
  };

  try {
    const existingGoal = await getDoc(goalRef);
    if (existingGoal.exists()) {
      await updateDoc(goalRef, {
        unit,
        target,
        progress: 0,
        completed: false,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(goalRef, {
        userId,
        period,
        unit,
        target,
        progress: 0,
        completed: false,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    writeLocalGoal(userId, period, nextGoal);
  } catch (error) {
    console.warn("Error saving Quran goal offline, queued for sync:", error);
    writeLocalGoal(userId, period, { ...nextGoal, pendingSync: true });
  }
}

export async function getQuranGoal(userId: string, period: Period): Promise<QuranGoal | null> {
  const goalRef = doc(db, "quranGoals", `${userId}_${period}`);
  const local = readLocalGoal(userId, period);

  try {
    const snap = await getDoc(goalRef);
    if (!snap.exists()) return local;
    const remote = snap.data() as QuranGoal;
    if (local?.pendingSync) return local;
    writeLocalGoal(userId, period, remote);
    return remote;
  } catch (error) {
    console.warn("Error getting Quran goal, using offline cache:", error);
    return local;
  }
}

export async function updateQuranProgress(
  userId: string,
  period: Period,
  amount: number
): Promise<void> {
  const goalRef = doc(db, "quranGoals", `${userId}_${period}`);
  const local = readLocalGoal(userId, period);
  if (local) {
    const nextProgress = Math.max(0, (local.progress ?? 0) + amount);
    writeLocalGoal(userId, period, {
      ...local,
      progress: nextProgress,
      completed: local.target > 0 ? nextProgress >= local.target : local.completed,
      updatedAt: new Date().toISOString(),
    });
  }

  try {
    await updateDoc(goalRef, {
      progress: increment(amount),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    console.warn("Error updating Quran progress offline, queued for sync:", error);
    if (local) {
      const nextProgress = Math.max(0, (local.progress ?? 0) + amount);
      writeLocalGoal(userId, period, {
        ...local,
        progress: nextProgress,
        completed: local.target > 0 ? nextProgress >= local.target : local.completed,
        updatedAt: new Date().toISOString(),
        pendingSync: true,
      });
    }
  }
}

export async function syncPendingQuranGoals(userId: string): Promise<void> {
  const periods: Period[] = ["daily", "weekly", "monthly"];
  for (const period of periods) {
    const local = readLocalGoal(userId, period);
    if (!local?.pendingSync) continue;
    try {
      const goalRef = doc(db, "quranGoals", `${userId}_${period}`);
      const snap = await getDoc(goalRef);
      if (snap.exists()) {
        await updateDoc(goalRef, {
          unit: local.unit,
          target: local.target,
          progress: local.progress,
          completed: Boolean(local.completed),
          updatedAt: serverTimestamp(),
        });
      } else {
        await setDoc(goalRef, {
          userId,
          period,
          unit: local.unit,
          target: local.target,
          progress: local.progress,
          completed: Boolean(local.completed),
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
      writeLocalGoal(userId, period, { ...local, pendingSync: false });
    } catch {
      return;
    }
  }
}

export async function deleteQuranGoal(userId: string, period: Period): Promise<void> {
  const goalRef = doc(db, "quranGoals", `${userId}_${period}`);
  
  try {
    await deleteDoc(goalRef);
  } catch (error) {
    console.error("Error deleting Quran goal:", error);
    throw error;
  }
}

export async function markGoalCompleted(userId: string, period: Period): Promise<void> {
  const goalRef = doc(db, "quranGoals", `${userId}_${period}`);
  
  try {
    await updateDoc(goalRef, {
      completed: true,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    console.error("Error marking goal as completed:", error);
    throw error;
  }
}
