import type { DailyChallengeCompletion } from "./dailyChallengeTypes";
import type { QuranGoal } from "./quranGoalService";

export type SasActivityType = "quran-goal" | "azkar" | "daily-challenge" | "invite";

export interface SasRankInfo {
  rank: number;
  totalRanked: number;
}

export interface SasActivity {
  /** Stable source ID. Duplicate source rows cannot create extra points. */
  id: string;
  type: SasActivityType;
  labelKey: string;
  points: number;
  /** Calendar day used for streaks; null when the source has no reliable date. */
  dateKey: string | null;
  /** Original source document ID, retained for transparency. */
  sourceId: string;
}

export interface SasSummary {
  points: number;
  currentStreak: number;
  longestStreak: number;
  activeDays: number;
  invitedCount?: number;
  pointsByType: Record<SasActivityType, number>;
  activityDates: string[];
  activities: SasActivity[];
}

export interface SasSourceRecords {
  quranGoals: QuranGoal[];
  azkarProgress: Record<string, unknown> | null;
  dailyChallengeCompletions: DailyChallengeCompletion[];
  invitedCount?: number;
}

/**
 * Backend-ready request shape. It is deliberately inert until a trusted,
 * authenticated server-side awarding endpoint exists.
 */
export interface SasAwardRequest {
  userId: string;
  activityId: string;
  activityType: SasActivityType;
  dateKey: string;
  points: number;
}

export type SasAwardStatus = "unavailable" | "rejected";

export interface SasAwardResult {
  status: SasAwardStatus;
  messageKey: string;
}
