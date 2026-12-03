export type DailyChallengeCategory =
  | "quran"
  | "salah"
  | "dhikr"
  | "dua"
  | "learning"
  | "character";

export type DailyChallengeEvidenceType = "quran" | "hadith" | "suggested-activity";

export interface DailyChallengeDefinition {
  id: string;
  category: DailyChallengeCategory;
  titleKey: string;
  descriptionKey: string;
  evidenceType: DailyChallengeEvidenceType;
  /** Reference label only; no fabricated quotation or translation is stored. */
  referenceKey?: string;
  /** Deep link to the existing app area that supports this challenge. */
  route?: string;
  routeLabelKey?: string;
}

export interface DailyChallengeCompletion {
  id: string;
  userId: string;
  challengeId: string;
  /** Local calendar day in YYYY-MM-DD form. See PHASE_5_1 docs. */
  dateKey: string;
  /** Absolute completion instant in UTC ISO form. */
  completedAt: string;
  /** Minutes west of UTC at completion (JS getTimezoneOffset()). */
  timezoneOffsetMinutes: number;
}

export type DailyChallengeStatus = "completed" | "active" | "available";

export interface DailyChallengeCard {
  definition: DailyChallengeDefinition;
  status: DailyChallengeStatus;
  isFocus: boolean;
}

export interface DailyChallengeState {
  dateKey: string;
  focusChallengeId: string;
  total: number;
  completedCount: number;
  percentage: number;
  cards: DailyChallengeCard[];
}

export interface DailyChallengeHistoryEvent {
  id: string;
  challengeId: string;
  titleKey: string;
  category: DailyChallengeCategory;
  dateKey: string;
  completedAt: string;
}
