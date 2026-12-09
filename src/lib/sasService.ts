import {
  collection, doc, getCountFromServer, getDocs, query, serverTimestamp, setDoc, where,
} from "firebase/firestore";
import { db } from "./firebase";
import { getDailyChallengeCompletions, syncPendingDailyChallenges } from "./dailyChallengeService";
import { getQuranGoal, syncPendingQuranGoals, type Period } from "./quranGoalService";
import { getAzkarProgress, syncPendingAzkar } from "./azkarService";
import {
  calculateSasSummary, deriveSasActivities,
} from "./sasScoring";
import { countVerifiedReferrals } from "./referralService";
import type { SasRankInfo, SasSourceRecords, SasSummary } from "./sasTypes";

const QURAN_PERIODS: Period[] = ["daily", "weekly", "monthly"];

export async function countInvitedUsers(referralCode: string): Promise<number> {
  const code = referralCode.trim().toUpperCase();
  if (!code) return 0;
  try {
    const snap = await getCountFromServer(
      query(collection(db, "users"), where("referredBy", "==", code)),
    );
    return snap.data().count;
  } catch (err) {
    console.warn("Invite count load failed:", err);
    return 0;
  }
}

export async function syncUserSasScore(userId: string, sasPoints: number, streak: number): Promise<void> {
  if (!userId) return;
  try {
    await setDoc(
      doc(db, "quranProgress", userId),
      {
        sasPoints,
        streak,
        sasUpdatedAt: serverTimestamp(),
      },
      { merge: true },
    );
  } catch (err) {
    console.warn("SAS score sync failed:", err);
  }
}

/**
 * Compares the signed-in user's SAS against all registered users in Firestore
 * and returns ONLY that user's rank and total user count.
 * Never exposes other users' names, emails, or individual scores to the UI.
 */
export async function fetchUserSasRank(
  mySasPoints: number,
  myUserId?: string | null,
): Promise<SasRankInfo | null> {
  try {
    const [usersSnap, progressSnap] = await Promise.all([
      getDocs(collection(db, "users")),
      getDocs(collection(db, "quranProgress")).catch(() => null),
    ]);

    const progressScores = new Map<string, number>();
    if (progressSnap) {
      for (const item of progressSnap.docs) {
        const raw = item.data()?.sasPoints;
        if (typeof raw === "number" && Number.isFinite(raw)) {
          progressScores.set(item.id, raw);
        }
      }
    }

    let higherCount = 0;
    for (const userDoc of usersSnap.docs) {
      if (myUserId && userDoc.id === myUserId) continue;
      const profilePts = Number(userDoc.data()?.totalPoints) || 0;
      const progressPts = progressScores.get(userDoc.id) ?? 0;
      const effectivePts = Math.max(profilePts, progressPts);
      if (effectivePts > mySasPoints) {
        higherCount += 1;
      }
    }

    return {
      rank: higherCount + 1,
      totalRanked: Math.max(1, usersSnap.size),
    };
  } catch (err) {
    console.warn("SAS rank lookup failed:", err);
    return null;
  }
}

/** Reads only source records owned by the authenticated user.
 *  Each source is fetched independently so a Firestore permission error
 *  on one collection never blocks the others from loading. */
export async function loadSasSourceRecords(
  userId: string,
  referralCode?: string | null,
): Promise<SasSourceRecords> {
  if (!userId) throw new Error("An authenticated user is required to load SAS records");

  const safeGet = <T>(promise: Promise<T>, fallback: T): Promise<T> =>
    promise.catch((err) => {
      console.warn("SAS source load failed:", err);
      return fallback;
    });

  const [dailyGoal, weeklyGoal, monthlyGoal, azkarProgress, dailyChallengeCompletions, invitedCount] =
    await Promise.all([
      safeGet(getQuranGoal(userId, "daily"), null),
      safeGet(getQuranGoal(userId, "weekly"), null),
      safeGet(getQuranGoal(userId, "monthly"), null),
      safeGet(getAzkarProgress(userId), null),
      safeGet(getDailyChallengeCompletions(userId, 300), []),
      safeGet(countVerifiedReferrals(userId, referralCode), 0),
    ]);

  return {
    quranGoals: [dailyGoal, weeklyGoal, monthlyGoal].filter(
      (goal): goal is NonNullable<typeof goal> => Boolean(goal),
    ),
    azkarProgress,
    dailyChallengeCompletions,
    invitedCount,
  };
}

/** Produces a transparent, derived SAS and syncs the user's score for backend ranking. */
export async function loadDerivedSasSummary(
  userId: string,
  now: Date = new Date(),
  referralCode?: string | null,
): Promise<SasSummary> {
  const records = await loadSasSourceRecords(userId, referralCode);
  const summary = calculateSasSummary(deriveSasActivities(records, userId), now);
  void syncUserSasScore(userId, summary.points, summary.currentStreak);
  return summary;
}

/** Flushes any offline Azkar, Quran Goal, and Daily Challenge completions and updates backend SAS. */
export async function syncPendingSasActivityAndScore(
  userId: string,
  referralCode?: string | null,
): Promise<SasSummary | null> {
  if (!userId) return null;
  await Promise.all([
    syncPendingAzkar(userId),
    syncPendingQuranGoals(userId),
    syncPendingDailyChallenges(userId),
  ]);
  return loadDerivedSasSummary(userId, new Date(), referralCode);
}
