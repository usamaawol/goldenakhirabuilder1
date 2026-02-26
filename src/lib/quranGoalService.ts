import { doc, getDoc, setDoc, updateDoc, increment, serverTimestamp } from "firebase/firestore";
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

export async function saveQuranGoal(
  userId: string,
  period: Period,
  unit: Unit,
  target: number
): Promise<void> {
  const goalRef = doc(db, "quranGoals", `${userId}_${period}`);
  
  try {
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
  } catch (error) {
    console.error("Error saving Quran goal:", error);
    throw error;
  }
}

export async function getQuranGoal(userId: string, period: Period): Promise<QuranGoal | null> {
  const goalRef = doc(db, "quranGoals", `${userId}_${period}`);
  
  try {
    const snap = await getDoc(goalRef);
    if (!snap.exists()) return null;
    
    return snap.data() as QuranGoal;
  } catch (error) {
    console.error("Error getting Quran goal:", error);
    return null;
  }
}

export async function updateQuranProgress(
  userId: string,
  period: Period,
  amount: number
): Promise<void> {
  const goalRef = doc(db, "quranGoals", `${userId}_${period}`);
  
  try {
    await updateDoc(goalRef, {
      progress: increment(amount),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    console.error("Error updating Quran progress:", error);
    throw error;
  }
}

export async function deleteQuranGoal(userId: string, period: Period): Promise<void> {
  const goalRef = doc(db, "quranGoals", `${userId}_${period}`);
  
  try {
    await setDoc(goalRef, {
      userId,
      period,
      unit: "pages",
      target: 0,
      progress: 0,
      updatedAt: serverTimestamp(),
    });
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
