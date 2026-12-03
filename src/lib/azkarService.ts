import { doc, getDoc, setDoc, serverTimestamp } from "firebase/firestore";
import { getLocalDateKey } from "./dailyChallengeCalculations";
import { db } from "./firebase";
import { requestSasAward } from "./sasAwardService";
import { AZKAR_CATEGORY_POINTS } from "./sasScoring";
import type { SasAwardResult } from "./sasTypes";

export interface AzkarCompletion {
  userId: string;
  categoryId: string;
  completedAt: string; // ISO date string
  reward: number;
}

/** All SAS day keys use the device-local calendar date; absolute times stay UTC. */
function getTodayKey() {
  return getLocalDateKey(new Date());
}

const LOCAL_AZKAR_PREFIX = "golden-akhira-azkar-progress:";
const PENDING_AZKAR_PREFIX = "golden-akhira-pending-azkar:";

interface PendingAzkarItem {
  categoryId: string;
  today: string;
}

function readLocalAzkar(userId: string): Record<string, unknown> | null {
  if (typeof window === "undefined" || !window.localStorage) return null;
  try {
    const raw = window.localStorage.getItem(`${LOCAL_AZKAR_PREFIX}${userId}`);
    return raw ? (JSON.parse(raw) as Record<string, unknown>) : null;
  } catch {
    return null;
  }
}

function writeLocalAzkar(userId: string, data: Record<string, unknown>): void {
  if (typeof window === "undefined" || !window.localStorage) return;
  try {
    window.localStorage.setItem(`${LOCAL_AZKAR_PREFIX}${userId}`, JSON.stringify(data));
  } catch {
    // Ignore storage quota errors
  }
}

function readPendingAzkar(userId: string): PendingAzkarItem[] {
  if (typeof window === "undefined" || !window.localStorage) return [];
  try {
    const raw = window.localStorage.getItem(`${PENDING_AZKAR_PREFIX}${userId}`);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? (parsed as PendingAzkarItem[]) : [];
  } catch {
    return [];
  }
}

function writePendingAzkar(userId: string, items: PendingAzkarItem[]): void {
  if (typeof window === "undefined" || !window.localStorage) return;
  try {
    window.localStorage.setItem(`${PENDING_AZKAR_PREFIX}${userId}`, JSON.stringify(items));
  } catch {
    // Ignore storage quota errors
  }
}

function applyAzkarToMap(
  base: Record<string, unknown>,
  categoryId: string,
  today: string,
): Record<string, unknown> {
  if (categoryId === "salah") {
    const salahKey = `${categoryId}_${today}`;
    const currentCount = Number(base[salahKey]) || 0;
    return { ...base, [salahKey]: Math.min(5, currentCount + 1) };
  }
  return { ...base, [categoryId]: today };
}

export async function getAzkarProgress(userId: string): Promise<Record<string, unknown> | null> {
  const local = readLocalAzkar(userId);
  try {
    const snap = await getDoc(doc(db, "azkarProgress", userId));
    const remote = snap.exists() ? (snap.data() as Record<string, unknown>) : null;
    if (!remote) return local;
    const merged = { ...remote, ...(local ?? {}) };
    writeLocalAzkar(userId, merged);
    return merged;
  } catch (err) {
    console.warn("getAzkarProgress: Firestore read failed, using local cache.", err);
    return local;
  }
}

/**
 * Persists Azkar completion locally first (so offline SAS stays up-to-date),
 * then writes to Firestore or queues for sync when back online.
 */
export async function markAzkarCompleted(userId: string, categoryId: string): Promise<SasAwardResult> {
  const today = getTodayKey();
  const completionRef = doc(db, "azkarProgress", userId);
  const localBase = readLocalAzkar(userId) ?? {};
  const nextLocal = applyAzkarToMap(localBase, categoryId, today);
  writeLocalAzkar(userId, nextLocal);

  try {
    const snap = await getDoc(completionRef);
    const remote = snap.exists() ? (snap.data() as Record<string, unknown>) : {};
    const nextRemote = applyAzkarToMap(remote, categoryId, today);
    await setDoc(completionRef, {
      ...nextRemote,
      lastUpdated: serverTimestamp(),
    }, { merge: true });
    writeLocalAzkar(userId, { ...nextLocal, ...nextRemote });
  } catch (error) {
    console.warn("markAzkarCompleted: Firestore write failed offline, queued for sync.", error);
    const pending = readPendingAzkar(userId);
    pending.push({ categoryId, today });
    writePendingAzkar(userId, pending);
  }

  return await requestSasAward({
    userId,
    activityId: `azkar:${userId}:${categoryId}:${today}`,
    activityType: "azkar",
    dateKey: today,
    points: AZKAR_CATEGORY_POINTS[categoryId] ?? 0,
  });
}

export async function syncPendingAzkar(userId: string): Promise<void> {
  const pending = readPendingAzkar(userId);
  if (pending.length === 0) return;
  try {
    const completionRef = doc(db, "azkarProgress", userId);
    const snap = await getDoc(completionRef);
    let merged = snap.exists() ? (snap.data() as Record<string, unknown>) : {};
    for (const item of pending) {
      merged = applyAzkarToMap(merged, item.categoryId, item.today);
    }
    await setDoc(completionRef, { ...merged, lastUpdated: serverTimestamp() }, { merge: true });
    writeLocalAzkar(userId, merged);
    writePendingAzkar(userId, []);
  } catch (err) {
    console.warn("syncPendingAzkar: will retry when online.", err);
  }
}

export async function isAzkarCompletedToday(userId: string, categoryId: string): Promise<boolean> {
  const today = getTodayKey();
  try {
    const data = await getAzkarProgress(userId);
    if (!data) return false;
    if (categoryId === "salah") {
      const salahKey = `${categoryId}_${today}`;
      const count = Number(data[salahKey]) || 0;
      return count >= 5;
    }
    return data[categoryId] === today;
  } catch (error) {
    console.error("Error checking azkar completion:", error);
    return false;
  }
}

export async function getSalahCompletionCount(userId: string): Promise<number> {
  const today = getTodayKey();
  const completionRef = doc(db, "azkarProgress", userId);
  
  try {
    const snap = await getDoc(completionRef);
    if (!snap.exists()) return 0;
    
    const data = snap.data();
    const salahKey = `salah_${today}`;
    return data[salahKey] || 0;
  } catch (error) {
    console.error("Error getting salah count:", error);
    return 0;
  }
}
