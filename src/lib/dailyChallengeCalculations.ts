import { DAILY_CHALLENGES, DAILY_CHALLENGE_BY_ID } from "./dailyChallengeCatalog";
import { calculateCompletionRate } from "./learningProgressCalculations";
import type {
  DailyChallengeCard,
  DailyChallengeCompletion,
  DailyChallengeHistoryEvent,
  DailyChallengeState,
} from "./dailyChallengeTypes";

/**
 * Day key uses the user's device-local calendar date. Absolute instants remain
 * UTC ISO strings. This matches the existing app's "today" convention while
 * making day transitions explicit in one documented function.
 */
export function getLocalDateKey(date: Date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function getCompletionId(userId: string, dateKey: string, challengeId: string): string {
  return `${userId}_${dateKey}_${challengeId}`;
}

/** Stable, date-derived focus; no random rotation or stored state required. */
export function getFocusChallengeId(dateKey: string): string {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateKey) || DAILY_CHALLENGES.length === 0) {
    return DAILY_CHALLENGES[0]?.id ?? "";
  }
  const sum = [...dateKey].reduce((total, char) => total + char.charCodeAt(0), 0);
  return DAILY_CHALLENGES[sum % DAILY_CHALLENGES.length].id;
}

/**
 * Guards against duplicate documents with the same user/day/challenge, even if
 * a malformed source returns more than one ID for the same logical completion.
 */
export function normalizeCompletions(
  completions: DailyChallengeCompletion[] | null | undefined,
): DailyChallengeCompletion[] {
  if (!Array.isArray(completions)) return [];
  const seen = new Set<string>();
  const result: DailyChallengeCompletion[] = [];

  completions.forEach((completion) => {
    if (!completion || typeof completion !== "object") return;
    if (!completion.userId || !completion.dateKey || !completion.challengeId) return;
    if (!DAILY_CHALLENGE_BY_ID[completion.challengeId]) return;

    const id = completion.id || getCompletionId(completion.userId, completion.dateKey, completion.challengeId);
    const fingerprint = `${completion.userId}|${completion.dateKey}|${completion.challengeId}`;
    if (seen.has(fingerprint)) return;
    seen.add(fingerprint);
    result.push({ ...completion, id });
  });

  return result;
}

export function buildDailyChallengeState(
  dateKey: string,
  completions: DailyChallengeCompletion[] | null | undefined,
): DailyChallengeState {
  const todayIds = new Set(
    normalizeCompletions(completions)
      .filter((completion) => completion.dateKey === dateKey)
      .map((completion) => completion.challengeId),
  );
  const focusChallengeId = getFocusChallengeId(dateKey);
  const total = DAILY_CHALLENGES.length;
  const completedCount = DAILY_CHALLENGES.filter((challenge) => todayIds.has(challenge.id)).length;

  const cards: DailyChallengeCard[] = DAILY_CHALLENGES.map((definition) => {
    const isFocus = definition.id === focusChallengeId;
    const status = todayIds.has(definition.id) ? "completed" : isFocus ? "active" : "available";
    return { definition, status, isFocus };
  });

  return {
    dateKey,
    focusChallengeId,
    total,
    completedCount,
    percentage: calculateCompletionRate(completedCount, total),
    cards,
  };
}

export function buildChallengeHistory(
  completions: DailyChallengeCompletion[] | null | undefined,
  max = 10,
): DailyChallengeHistoryEvent[] {
  const events: DailyChallengeHistoryEvent[] = normalizeCompletions(completions).map((completion) => {
    const definition = DAILY_CHALLENGE_BY_ID[completion.challengeId];
    return {
      id: completion.id,
      challengeId: completion.challengeId,
      titleKey: definition.titleKey,
      category: definition.category,
      dateKey: completion.dateKey,
      completedAt: completion.completedAt,
    };
  });

  return events
    .sort((a, b) => {
      const byTime = (b.completedAt || "").localeCompare(a.completedAt || "");
      return byTime || a.id.localeCompare(b.id);
    })
    .slice(0, Math.max(0, max));
}

export function isCompletedToday(
  completions: DailyChallengeCompletion[] | null | undefined,
  dateKey: string,
  challengeId: string,
): boolean {
  return normalizeCompletions(completions).some(
    (completion) => completion.dateKey === dateKey && completion.challengeId === challengeId,
  );
}
