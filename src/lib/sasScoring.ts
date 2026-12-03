import { DAILY_CHALLENGE_BY_ID } from "./dailyChallengeCatalog";
import { getCompletionId, getLocalDateKey } from "./dailyChallengeCalculations";
import type { Period } from "./quranGoalService";
import type { SasActivity, SasActivityType, SasSourceRecords, SasSummary } from "./sasTypes";

/**
 * Points are derived from existing completion records that were already
 * intended to carry rewards. Values are preserved from the prior UI:
 * daily/weekly/monthly Qur'an goals 25/35/50 and Azkar 20/20/15/15.
 * Daily challenges receive a small 5-point completion credit; this is a new,
 * documented rule with a deterministic per-user/day/challenge record as its
 * deduplication key. No points are awarded for page visits or journal entries.
 */
export const QURAN_GOAL_POINTS: Record<Period, number> = {
  daily: 25,
  weekly: 35,
  monthly: 50,
};

export const AZKAR_CATEGORY_POINTS: Record<string, number> = {
  morning: 20,
  evening: 20,
  sleep: 15,
  salah: 15,
};

export const DAILY_CHALLENGE_POINTS = 5;
export const INVITE_SAS_POINTS = 100;

const QURAN_LABEL_KEYS: Record<Period, string> = {
  daily: "sasQuranGoalDaily",
  weekly: "sasQuranGoalWeekly",
  monthly: "sasQuranGoalMonthly",
};

const AZKAR_LABEL_KEYS: Record<string, string> = {
  morning: "sasAzkarMorning",
  evening: "sasAzkarEvening",
  sleep: "sasAzkarSleep",
  salah: "sasAzkarSalah",
};

function asRecord(value: unknown): Record<string, unknown> | null {
  return value && typeof value === "object" && !Array.isArray(value)
    ? value as Record<string, unknown>
    : null;
}

export function isValidSasDateKey(value: unknown): value is string {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const [year, month, day] = value.split("-").map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  return date.getUTCFullYear() === year
    && date.getUTCMonth() === month - 1
    && date.getUTCDate() === day;
}

export function getPreviousSasDateKey(dateKey: string): string {
  if (!isValidSasDateKey(dateKey)) return "";
  const [year, month, day] = dateKey.split("-").map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  date.setUTCDate(date.getUTCDate() - 1);
  return date.toISOString().slice(0, 10);
}

/** Converts existing ISO strings or Firestore Timestamp-like values to a local day key. */
export function getSasDateKey(value: unknown): string | null {
  if (typeof value === "string") {
    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? null : getLocalDateKey(date);
  }
  const record = asRecord(value);
  if (!record) return null;
  const millis = typeof record.toMillis === "function"
    ? record.toMillis()
    : typeof record.seconds === "number"
      ? record.seconds * 1000
      : Number.NaN;
  if (!Number.isFinite(millis)) return null;
  const date = new Date(millis);
  return Number.isNaN(date.getTime()) ? null : getLocalDateKey(date);
}

function normalizePoints(points: unknown, fallback: number): number {
  return typeof points === "number" && Number.isFinite(points) && points >= 0
    ? points
    : fallback;
}

function normalizeActivities(activities: SasActivity[] | null | undefined): SasActivity[] {
  if (!Array.isArray(activities)) return [];
  const seen = new Set<string>();
  const result: SasActivity[] = [];
  for (const raw of activities) {
    const item = asRecord(raw);
    if (!item || typeof item.id !== "string" || seen.has(item.id)) continue;
    const type = item.type;
    if (type !== "quran-goal" && type !== "azkar" && type !== "daily-challenge" && type !== "invite") continue;
    const dateKey = isValidSasDateKey(item.dateKey) ? item.dateKey : null;
    seen.add(item.id);
    result.push({
      id: item.id,
      type,
      labelKey: typeof item.labelKey === "string" ? item.labelKey : "sasActivity",
      points: normalizePoints(item.points, 0),
      dateKey,
      sourceId: typeof item.sourceId === "string" ? item.sourceId : item.id,
    });
  }
  return result;
}

function deriveQuranGoalActivities(
  goals: unknown,
  expectedUserId: string | null,
): SasActivity[] {
  if (!Array.isArray(goals)) return [];
  const activities: SasActivity[] = [];
  for (const raw of goals) {
    const goal = asRecord(raw);
    if (!goal || goal.completed !== true) continue;
    if (expectedUserId && goal.userId !== expectedUserId) continue;
    const period = goal.period;
    if (period !== "daily" && period !== "weekly" && period !== "monthly") continue;
    const target = Number(goal.target);
    const progress = Number(goal.progress);
    if (!Number.isFinite(target) || target <= 0 || !Number.isFinite(progress) || progress < target) continue;
    activities.push({
      id: `quran-goal:${period}`,
      type: "quran-goal",
      labelKey: QURAN_LABEL_KEYS[period],
      points: QURAN_GOAL_POINTS[period],
      dateKey: getSasDateKey(goal.updatedAt),
      sourceId: `${expectedUserId ?? "user"}_${period}`,
    });
  }
  return activities;
}

function deriveAzkarActivities(progress: unknown): SasActivity[] {
  const data = asRecord(progress);
  if (!data) return [];
  const activities: SasActivity[] = [];

  for (const [key, value] of Object.entries(data)) {
    const salahMatch = /^salah_(\d{4}-\d{2}-\d{2})$/.exec(key);
    if (salahMatch) {
      const dateKey = salahMatch[1];
      const count = Number(value);
      if (isValidSasDateKey(dateKey) && Number.isFinite(count) && count >= 5) {
        activities.push({
          id: `azkar:salah:${dateKey}`,
          type: "azkar",
          labelKey: AZKAR_LABEL_KEYS.salah,
          points: AZKAR_CATEGORY_POINTS.salah,
          dateKey,
          sourceId: `${key}:${count}`,
        });
      }
      continue;
    }

    if (key === "salah" || !Object.prototype.hasOwnProperty.call(AZKAR_CATEGORY_POINTS, key)) continue;
    if (!isValidSasDateKey(value)) continue;
    activities.push({
      id: `azkar:${key}:${value}`,
      type: "azkar",
      labelKey: AZKAR_LABEL_KEYS[key],
      points: AZKAR_CATEGORY_POINTS[key],
      dateKey: value,
      sourceId: `${key}:${value}`,
    });
  }

  return activities;
}

function deriveDailyChallengeActivities(
  completions: unknown,
  expectedUserId: string | null,
): SasActivity[] {
  if (!Array.isArray(completions)) return [];
  const activities: SasActivity[] = [];
  for (const raw of completions) {
    const completion = asRecord(raw);
    if (!completion) continue;
    if (expectedUserId && completion.userId !== expectedUserId) continue;
    if (typeof completion.challengeId !== "string" || !DAILY_CHALLENGE_BY_ID[completion.challengeId]) continue;
    if (!isValidSasDateKey(completion.dateKey)) continue;
    const sourceId = getCompletionId(
      expectedUserId ?? String(completion.userId ?? "user"),
      completion.dateKey,
      completion.challengeId,
    );
    activities.push({
      id: `daily-challenge:${sourceId}`,
      type: "daily-challenge",
      labelKey: "sasDailyChallenge",
      points: DAILY_CHALLENGE_POINTS,
      dateKey: completion.dateKey,
      sourceId,
    });
  }
  return activities;
}

function deriveInviteActivities(invitedCount: unknown): SasActivity[] {
  if (typeof invitedCount !== "number" || !Number.isFinite(invitedCount) || invitedCount <= 0) return [];
  const count = Math.floor(invitedCount);
  const activities: SasActivity[] = [];
  for (let i = 1; i <= count; i++) {
    activities.push({
      id: `invite:${i}`,
      type: "invite",
      labelKey: "sasInviteFriend",
      points: INVITE_SAS_POINTS,
      dateKey: null,
      sourceId: `invite:${i}`,
    });
  }
  return activities;
}

/** Derives owner-scoped, deduplicated eligible activities from existing records. */
export function deriveSasActivities(
  records: SasSourceRecords | null | undefined,
  expectedUserId: string | null = null,
): SasActivity[] {
  if (!records) return [];
  const activities = [
    ...deriveQuranGoalActivities(records.quranGoals, expectedUserId),
    ...deriveAzkarActivities(records.azkarProgress),
    ...deriveDailyChallengeActivities(records.dailyChallengeCompletions, expectedUserId),
    ...deriveInviteActivities(records.invitedCount),
  ];
  return normalizeActivities(activities).sort((a, b) => {
    const dateOrder = (b.dateKey ?? "").localeCompare(a.dateKey ?? "");
    return dateOrder !== 0 ? dateOrder : a.id.localeCompare(b.id);
  });
}

export function calculateCurrentSasStreak(activityDates: string[], now: Date = new Date()): number {
  const dates = new Set(activityDates.filter(isValidSasDateKey));
  if (dates.size === 0) return 0;

  const today = getLocalDateKey(now);
  const yesterday = getPreviousSasDateKey(today);
  let cursor = dates.has(today) ? today : dates.has(yesterday) ? yesterday : "";
  if (!cursor) return 0;

  let streak = 0;
  while (dates.has(cursor)) {
    streak += 1;
    cursor = getPreviousSasDateKey(cursor);
    if (!cursor) break;
  }
  return streak;
}

export function calculateLongestSasStreak(activityDates: string[]): number {
  const dates = [...new Set(activityDates.filter(isValidSasDateKey))].sort();
  let longest = 0;
  let current = 0;
  let previous = "";

  for (const dateKey of dates) {
    current = previous && getPreviousSasDateKey(dateKey) === previous ? current + 1 : 1;
    longest = Math.max(longest, current);
    previous = dateKey;
  }
  return longest;
}

export function calculateSasSummary(
  activities: SasActivity[],
  now: Date = new Date(),
): SasSummary {
  const normalized = normalizeActivities(activities);
  const pointsByType: Record<SasActivityType, number> = {
    "quran-goal": 0,
    azkar: 0,
    "daily-challenge": 0,
    invite: 0,
  };

  for (const activity of normalized) {
    pointsByType[activity.type] += activity.points;
  }

  const activityDates = [...new Set(
    normalized.map((activity) => activity.dateKey).filter((key): key is string => Boolean(key)),
  )].sort();

  return {
    points: normalized.reduce((total, activity) => total + activity.points, 0),
    currentStreak: calculateCurrentSasStreak(activityDates, now),
    longestStreak: calculateLongestSasStreak(activityDates),
    activeDays: activityDates.length,
    pointsByType,
    activityDates,
    activities: normalized,
  };
}

export function getRecentSasActivities(activities: SasActivity[], limit = 5): SasActivity[] {
  return normalizeActivities(activities)
    .sort((a, b) => {
      const dateOrder = (b.dateKey ?? "").localeCompare(a.dateKey ?? "");
      return dateOrder !== 0 ? dateOrder : a.id.localeCompare(b.id);
    })
    .slice(0, Math.max(0, limit));
}
