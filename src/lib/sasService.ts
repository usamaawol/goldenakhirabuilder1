import {
  collection, getCountFromServer, getDocs, query, where,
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
    const usersSnap = await getDocs(collection(db, "users"));

    let higherCount = 0;
    for (const userDoc of usersSnap.docs) {
      if (myUserId && userDoc.id === myUserId) continue;
      const points = userDoc.data()?.totalPoints;
      if (typeof points === "number" && Number.isFinite(points) && points > mySasPoints) {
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

/** Produces a transparent SAS summary from the user's source records. */
export async function loadDerivedSasSummary(
  userId: string,
  now: Date = new Date(),
  referralCode?: string | null,
): Promise<SasSummary> {
  const records = await loadSasSourceRecords(userId, referralCode);
  const summary = calculateSasSummary(deriveSasActivities(records, userId), now);
  return { ...summary, invitedCount: records.invitedCount ?? 0 };
}

/** Flushes any offline Azkar, Quran Goal, and Daily Challenge completions. */
export async function syncPendingSasActivities(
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
