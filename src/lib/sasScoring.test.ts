import { describe, expect, it } from "vitest";
import {
  AZKAR_CATEGORY_POINTS, calculateCurrentSasStreak, calculateLongestSasStreak,
  calculateSasSummary, deriveSasActivities, getRecentSasActivities, getSasDateKey,
  isValidSasDateKey, QURAN_GOAL_POINTS,
} from "./sasScoring";
import type { SasSourceRecords } from "./sasTypes";

const NOW = new Date(2026, 5, 15, 12, 0, 0);

function quranGoal(overrides: Record<string, unknown> = {}) {
  return {
    userId: "user-1",
    period: "daily",
    unit: "pages",
    target: 10,
    progress: 10,
    completed: true,
    createdAt: "2026-06-14T08:00:00.000Z",
    updatedAt: "2026-06-15T08:00:00.000Z",
    ...overrides,
  };
}

function dailyCompletion(overrides: Record<string, unknown> = {}) {
  return {
    id: "user-1_2026-06-15_quran-read",
    userId: "user-1",
    challengeId: "quran-read",
    dateKey: "2026-06-15",
    completedAt: "2026-06-15T08:00:00.000Z",
    timezoneOffsetMinutes: 0,
    ...overrides,
  };
}

function records(overrides: Partial<SasSourceRecords> = {}): SasSourceRecords {
  return {
    quranGoals: [],
    azkarProgress: null,
    dailyChallengeCompletions: [],
    ...overrides,
  };
}

describe("SAS scoring rules", () => {
  it("uses the documented reward values", () => {
    expect(QURAN_GOAL_POINTS).toEqual({ daily: 25, weekly: 35, monthly: 50 });
    expect(AZKAR_CATEGORY_POINTS).toEqual({ morning: 20, evening: 20, sleep: 15, salah: 15 });
  });

  it("counts only completed, valid Qur'an goals once per period", () => {
    const activities = deriveSasActivities(records({
      quranGoals: [
        quranGoal() as never,
        quranGoal({ period: "weekly", progress: 4 }) as never,
        quranGoal({ period: "monthly", completed: false }) as never,
        quranGoal({ userId: "user-2" }) as never,
        quranGoal() as never,
      ],
    }), "user-1");

    expect(activities).toHaveLength(1);
    expect(activities[0]).toMatchObject({
      id: "quran-goal:daily",
      points: 25,
      dateKey: expect.any(String),
    });
  });

  it("derives eligible Azkar days from the existing progress map", () => {
    const activities = deriveSasActivities(records({
      azkarProgress: {
        morning: "2026-06-15",
        evening: "2026-06-14",
        sleep: "2026-02-30",
        salah_2026_06_15: 2,
        "salah_2026-06-15": 5,
        "salah_2026-06-14": "5",
        unknown: "2026-06-15",
        lastUpdated: "2026-06-15T09:00:00.000Z",
      },
    }), "user-1");

    expect(activities.map((activity) => activity.id)).toEqual([
      "azkar:morning:2026-06-15",
      "azkar:salah:2026-06-15",
      "azkar:evening:2026-06-14",
      "azkar:salah:2026-06-14",
    ]);
    expect(activities.map((activity) => activity.points)).toEqual([20, 15, 20, 15]);
  });

  it("deduplicates daily challenge completions and rejects foreign or invalid records", () => {
    const activities = deriveSasActivities(records({
      dailyChallengeCompletions: [
        dailyCompletion() as never,
        dailyCompletion({ id: "duplicate" }) as never,
        dailyCompletion({ challengeId: "unknown", id: "invalid" }) as never,
        dailyCompletion({ userId: "user-2", id: "foreign" }) as never,
        dailyCompletion({ dateKey: "2026-06-31", id: "bad-date" }) as never,
      ],
    }), "user-1");

    expect(activities).toHaveLength(1);
    expect(activities[0].sourceId).toBe("user-1_2026-06-15_quran-read");
    expect(activities[0].points).toBe(5);
  });

  it("normalizes ISO strings and Firestore Timestamp-like values", () => {
    expect(getSasDateKey("2026-06-15T23:30:00.000Z")).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    expect(getSasDateKey({ toMillis: () => Date.parse("2026-06-15T12:00:00.000Z") })).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    expect(getSasDateKey({ seconds: Date.parse("2026-06-15T12:00:00.000Z") / 1000 })).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    expect(getSasDateKey("not-a-date")).toBeNull();
    expect(getSasDateKey(null)).toBeNull();
    expect(isValidSasDateKey("2026-02-30")).toBe(false);
  });
});

describe("SAS streaks", () => {
  it("counts consecutive days once, even with multiple activities per day", () => {
    const dates = ["2026-06-15", "2026-06-15", "2026-06-14", "2026-06-13"];
    expect(calculateCurrentSasStreak(dates, NOW)).toBe(3);
    expect(calculateLongestSasStreak(dates)).toBe(3);
  });

  it("handles a missing day and the yesterday grace period", () => {
    expect(calculateCurrentSasStreak(["2026-06-15", "2026-06-13"], NOW)).toBe(1);
    expect(calculateCurrentSasStreak(["2026-06-14", "2026-06-13"], NOW)).toBe(2);
    expect(calculateCurrentSasStreak(["2026-06-12"], NOW)).toBe(0);
    expect(calculateCurrentSasStreak([], NOW)).toBe(0);
  });

  it("calculates the best streak across non-consecutive history", () => {
    expect(calculateLongestSasStreak(["2026-06-10", "2026-06-11", "2026-06-14"])).toBe(2);
  });
});

describe("SAS summary", () => {
  it("totals points by type and exposes only unique active days", () => {
    const activities = deriveSasActivities(records({
      quranGoals: [quranGoal() as never],
      azkarProgress: { morning: "2026-06-15", "salah_2026-06-15": 5 },
      dailyChallengeCompletions: [dailyCompletion() as never],
    }), "user-1");

    const summary = calculateSasSummary(activities, NOW);
    expect(summary.points).toBe(25 + 20 + 15 + 5);
    expect(summary.pointsByType).toEqual({
      "quran-goal": 25,
      azkar: 35,
      "daily-challenge": 5,
      invite: 0,
    });
    expect(summary.activeDays).toBe(1);
    expect(summary.currentStreak).toBe(1);
    expect(getRecentSasActivities(summary.activities, 2)).toHaveLength(2);
  });

  it("keeps points from undated records while leaving streak at zero", () => {
    const summary = calculateSasSummary(deriveSasActivities(records({
      quranGoals: [quranGoal({ updatedAt: "invalid" }) as never],
    }), "user-1"), NOW);

    expect(summary.points).toBe(25);
    expect(summary.activeDays).toBe(0);
    expect(summary.currentStreak).toBe(0);
  });

  it("awards 100 SAS points per invited friend", () => {
    const summary = calculateSasSummary(deriveSasActivities(records({
      invitedCount: 2,
    }), "user-1"), NOW);

    expect(summary.pointsByType.invite).toBe(200);
    expect(summary.points).toBe(200);
    expect(summary.activeDays).toBe(0);
  });
});
