import { describe, expect, it } from "vitest";
import {
  buildChallengeHistory,
  buildDailyChallengeState,
  getCompletionId,
  getFocusChallengeId,
  getLocalDateKey,
  isCompletedToday,
  normalizeCompletions,
} from "./dailyChallengeCalculations";
import { DAILY_CHALLENGES } from "./dailyChallengeCatalog";
import type { DailyChallengeCompletion } from "./dailyChallengeTypes";

const DATE_KEY = "2026-06-15";

function completion(
  challengeId: string,
  overrides: Partial<DailyChallengeCompletion> = {},
): DailyChallengeCompletion {
  return {
    id: getCompletionId("user-1", DATE_KEY, challengeId),
    userId: "user-1",
    challengeId,
    dateKey: DATE_KEY,
    completedAt: "2026-06-15T10:00:00.000Z",
    timezoneOffsetMinutes: 0,
    ...overrides,
  };
}

describe("local date and deterministic IDs", () => {
  it("uses device-local calendar days and pads month/day", () => {
    expect(getLocalDateKey(new Date(2026, 5, 15, 23, 59))).toBe("2026-06-15");
    expect(getLocalDateKey(new Date(2026, 5, 16, 0, 1))).toBe("2026-06-16");
    expect(getLocalDateKey(new Date(2026, 0, 3, 12, 0))).toBe("2026-01-03");
  });

  it("creates one stable ID per user/day/challenge and a stable daily focus", () => {
    expect(getCompletionId("user-1", DATE_KEY, "quran-read"))
      .toBe("user-1_2026-06-15_quran-read");
    expect(getCompletionId("user-1", DATE_KEY, "quran-read"))
      .not.toBe(getCompletionId("user-2", DATE_KEY, "quran-read"));
    expect(getFocusChallengeId(DATE_KEY)).toBe(getFocusChallengeId(DATE_KEY));
    expect(DAILY_CHALLENGES.some((challenge) => challenge.id === getFocusChallengeId(DATE_KEY))).toBe(true);
  });
});

describe("daily challenge state", () => {
  it("is empty-safe and marks one challenge active as today's focus", () => {
    const state = buildDailyChallengeState(DATE_KEY, []);
    expect(state.total).toBe(DAILY_CHALLENGES.length);
    expect(state.completedCount).toBe(0);
    expect(state.percentage).toBe(0);
    expect(state.cards.filter((card) => card.status === "active")).toHaveLength(1);
    expect(state.cards.filter((card) => card.status === "available")).toHaveLength(DAILY_CHALLENGES.length - 1);
    expect(state.cards.find((card) => card.isFocus)?.definition.id).toBe(state.focusChallengeId);
  });

  it("counts only today's completions and reports completed status", () => {
    const state = buildDailyChallengeState(DATE_KEY, [
      completion("quran-read"),
      completion("dhikr-short", { dateKey: "2026-06-14" }),
      completion("unknown-challenge"),
    ]);
    expect(state.completedCount).toBe(1);
    expect(state.percentage).toBe(17);
    expect(state.cards.find((card) => card.definition.id === "quran-read")?.status).toBe("completed");
    expect(state.cards.find((card) => card.definition.id === "dhikr-short")?.status).not.toBe("completed");
    expect(isCompletedToday([completion("quran-read")], DATE_KEY, "quran-read")).toBe(true);
  });

  it("deduplicates repeat completions for the same user/day/challenge", () => {
    const normalized = normalizeCompletions([
      completion("quran-read"),
      completion("quran-read", { id: "duplicate-doc", completedAt: "2026-06-15T11:00:00.000Z" }),
    ]);
    expect(normalized).toHaveLength(1);
    expect(buildDailyChallengeState(DATE_KEY, normalized).completedCount).toBe(1);
    expect(buildChallengeHistory(normalized)).toHaveLength(1);
  });

  it("rejects malformed completions without throwing", () => {
    expect(normalizeCompletions(null)).toEqual([]);
    expect(normalizeCompletions([null as never, {} as never, completion("dua-personal", { userId: "" })])).toEqual([]);
  });
});

describe("challenge history", () => {
  it("sorts actual completions newest first and caps results safely", () => {
    const history = buildChallengeHistory([
      completion("quran-read", { completedAt: "2026-06-15T08:00:00.000Z" }),
      completion("dhikr-short", { completedAt: "2026-06-15T12:00:00.000Z" }),
      completion("dua-personal", { completedAt: "2026-06-15T10:00:00.000Z" }),
    ], 2);
    expect(history.map((event) => event.challengeId)).toEqual(["dhikr-short", "dua-personal"]);
    expect(buildChallengeHistory([], 5)).toEqual([]);
  });
});

describe("catalog integrity", () => {
  it("keeps religious evidence as references rather than fabricated quotations", () => {
    expect(DAILY_CHALLENGES).toHaveLength(6);
    DAILY_CHALLENGES.forEach((challenge) => {
      expect(challenge.titleKey).toBeTruthy();
      expect(challenge.descriptionKey).toBeTruthy();
      expect(challenge).not.toHaveProperty("quote");
      if (challenge.evidenceType === "suggested-activity") {
        expect(challenge.referenceKey).toBeUndefined();
      } else {
        expect(challenge.referenceKey).toBeTruthy();
      }
    });
  });
});
