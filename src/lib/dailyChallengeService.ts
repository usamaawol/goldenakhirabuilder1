import {
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  setDoc,
  where,
} from "firebase/firestore";
import { db } from "./firebase";
import { getCompletionId } from "./dailyChallengeCalculations";
import type { DailyChallengeCompletion } from "./dailyChallengeTypes";

const COLLECTION = "dailyChallengeCompletions";
const MAX_HISTORY = 100;
const LOCAL_CHALLENGES_PREFIX = "golden-akhira-daily-challenges:";

function readLocalCompletions(userId: string): DailyChallengeCompletion[] {
  if (typeof window === "undefined" || !window.localStorage) return [];
  try {
    const raw = window.localStorage.getItem(`${LOCAL_CHALLENGES_PREFIX}${userId}`);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as DailyChallengeCompletion[]) : [];
  } catch {
    return [];
  }
}

function writeLocalCompletions(userId: string, items: DailyChallengeCompletion[]): void {
  if (typeof window === "undefined" || !window.localStorage) return;
  try {
    window.localStorage.setItem(
      `${LOCAL_CHALLENGES_PREFIX}${userId}`,
      JSON.stringify(items.slice(0, MAX_HISTORY)),
    );
  } catch {
    // Ignore storage quota errors
  }
}

export async function getDailyChallengeCompletions(
  userId: string,
  max = MAX_HISTORY,
): Promise<DailyChallengeCompletion[]> {
  const local = readLocalCompletions(userId);
  try {
    const q = query(
      collectionRef(),
      where("userId", "==", userId),
      orderBy("completedAt", "desc"),
      limit(max),
    );
    const snap = await getDocs(q);
    const remote = snap.docs.map((document) => ({ ...document.data(), id: document.id } as DailyChallengeCompletion));
    const seen = new Set(remote.map((item) => item.id));
    const merged = [...remote, ...local.filter((item) => !seen.has(item.id))];
    merged.sort((a, b) => (b.completedAt ?? "").localeCompare(a.completedAt ?? ""));
    return merged.slice(0, max);
  } catch (err) {
    console.warn("getDailyChallengeCompletions: Firestore read failed, using local storage.", err);
    return local
      .sort((a, b) => (b.completedAt ?? "").localeCompare(a.completedAt ?? ""))
      .slice(0, max);
  }
}

function collectionRef() {
  // Kept in a helper so the collection name has one source of truth.
  return collection(db, COLLECTION);
}

export async function completeDailyChallenge(
  userId: string,
  challengeId: string,
  dateKey: string,
  now: Date = new Date(),
): Promise<DailyChallengeCompletion> {
  const id = getCompletionId(userId, dateKey, challengeId);
  const local = readLocalCompletions(userId);
  const existingLocal = local.find((c) => c.id === id);
  if (existingLocal) return existingLocal;

  const completion: DailyChallengeCompletion = {
    id,
    userId,
    challengeId,
    dateKey,
    completedAt: now.toISOString(),
    timezoneOffsetMinutes: now.getTimezoneOffset(),
  };

  writeLocalCompletions(userId, [completion, ...local]);

  void (async () => {
    try {
      const ref = doc(db, COLLECTION, id);
      const existing = await getDoc(ref);
      if (!existing.exists()) {
        await setDoc(ref, completion);
      }
    } catch (err) {
      console.warn("completeDailyChallenge: Firestore write failed, kept in local storage.", err);
    }
  })();

  return completion;
}

export async function syncPendingDailyChallenges(userId: string): Promise<void> {
  const local = readLocalCompletions(userId);
  if (local.length === 0) return;
  for (const completion of local) {
    try {
      const ref = doc(db, COLLECTION, completion.id);
      const existing = await getDoc(ref);
      if (!existing.exists()) {
        await setDoc(ref, completion);
      }
    } catch {
      // Stop on network error and retry on next online event
      return;
    }
  }
}
