import { describe, expect, it } from "vitest";
import {
  buildActivityHistory,
  buildDashboard,
  calculateCompletionRate,
  calculateQuizAverage,
  evaluateAchievements,
  getBestAttempt,
  getCompletedAttempts,
  getCompletedLessons,
  getGoalProgress,
  toIsoDate,
} from "./learningProgressCalculations";
import { ACHIEVEMENT_TRACKS, LESSON_CATALOG, SUBJECTS } from "./learningProgressCatalog";
import type { LearningGoal, ProgressSources } from "./learningProgressTypes";
import type { QuizAttempt } from "./islamicQuizTypes";

const NOW = Date.parse("2026-06-15T12:00:00.000Z");
const RECENT = "2026-06-14T10:00:00.000Z";
const OLD = "2026-05-01T10:00:00.000Z";

function attempt(overrides: Partial<QuizAttempt> = {}): QuizAttempt {
  return {
    id: `attempt-${Math.random().toString(36).slice(2)}`,
    userId: "user-1",
    mode: "category",
    category: "aqidah",
    difficulty: "beginner",
    questionIds: ["aqidah-1", "aqidah-2"],
    answers: [],
    score: 8,
    total: 10,
    percentage: 80,
    completedAt: RECENT,
    ...overrides,
  };
}

describe("safe percentage calculations", () => {
  it("handles empty and invalid data without division by zero", () => {
    expect(calculateCompletionRate(0, 0)).toBe(0);
    expect(calculateCompletionRate(5, 0)).toBe(0);
    expect(calculateCompletionRate(3, 4)).toBe(75);
    expect(calculateCompletionRate(200, 100)).toBe(100);
    expect(calculateQuizAverage([])).toBe(0);
    expect(calculateQuizAverage(null)).toBe(0);
    expect(getBestAttempt([])).toBeUndefined();
  });

  it("converts Firestore timestamps, dates, strings, numbers, and rejects invalid input", () => {
    expect(toIsoDate("2026-06-14T10:00:00.000Z")).toBe(RECENT);
    expect(toIsoDate(Date.parse(RECENT))).toBe(RECENT);
    expect(toIsoDate(new Date(RECENT))).toBe(RECENT);
    expect(toIsoDate({ toMillis: () => Date.parse(RECENT) })).toBe(RECENT);
    expect(toIsoDate({ toDate: () => new Date(RECENT) })).toBe(RECENT);
    expect(toIsoDate({ seconds: Math.floor(Date.parse(RECENT) / 1000) })).toBeDefined();
    expect(toIsoDate("not-a-date")).toBeUndefined();
    expect(toIsoDate(undefined)).toBeUndefined();
  });
});

describe("empty user", () => {
  it("builds a safe empty dashboard with no fabricated activity", () => {
    const dashboard = buildDashboard({}, undefined, NOW);
    expect(dashboard.overview.totalLessons).toBe(LESSON_CATALOG.length);
    expect(dashboard.overview.completedLessons).toBe(0);
    expect(dashboard.overview.remainingLessons).toBe(LESSON_CATALOG.length);
    expect(dashboard.overview.lessonCompletionPercentage).toBe(0);
    expect(dashboard.overview.totalQuizAttempts).toBe(0);
    expect(dashboard.overview.averageQuizPercentage).toBe(0);
    expect(dashboard.overview.lastActivityAt).toBeUndefined();
    expect(dashboard.history).toHaveLength(0);
    expect(dashboard.quizPerformance.byCategory).toHaveLength(0);
    expect(dashboard.subjects.every((subject) => !subject.hasActivity)).toBe(true);
    expect(dashboard.achievements.every((achievement) => !achievement.earned)).toBe(true);
    expect(dashboard.continue.lastOpened).toBeUndefined();
    expect(dashboard.continue.nextLesson?.key).toBe(LESSON_CATALOG[0].key);
  });
});

describe("lesson completion", () => {
  it("counts each lesson once, ignores unknown IDs and incomplete entries", () => {
    const sources: ProgressSources = {
      fivePillars: {
        lessons: {
          introduction: { lessonId: "introduction", completed: true, completedAt: RECENT },
          duplicate: { lessonId: "introduction", completed: true, completedAt: RECENT },
          salah: { lessonId: "salah", completed: false, completedAt: RECENT },
          unknown: { lessonId: "unknown-lesson", completed: true, completedAt: RECENT },
        },
      },
      structured: {
        lessons: {
          "aqidah-meaning": { lessonId: "aqidah-meaning", completed: true, completedAt: OLD },
        },
      },
    };
    const completed = getCompletedLessons(sources);
    expect(Object.keys(completed)).toEqual(["fp:introduction", "sl:aqidah-meaning"]);
    expect(buildDashboard(sources, undefined, NOW).overview.completedLessons).toBe(2);
  });

  it("separates Five Pillars from structured IDs with the same raw ID", () => {
    const sources: ProgressSources = {
      fivePillars: { lessons: { introduction: { completed: true, completedAt: RECENT } } },
      structured: { lessons: { introduction: { completed: true, completedAt: RECENT } } },
    };
    expect(Object.keys(getCompletedLessons(sources))).toEqual(["fp:introduction"]);
  });
});

describe("quiz attempts", () => {
  it("excludes incomplete attempts and duplicate IDs, keeps retries with unique IDs", () => {
    const attempts = [
      attempt({ id: "a1", percentage: 80 }),
      attempt({ id: "a2", percentage: 60 }),
      attempt({ id: "a1", percentage: 100 }), // duplicate document ID
      attempt({ id: "incomplete", completedAt: undefined }),
      attempt({ id: "zero-total", total: 0, percentage: 0 }),
      attempt({ id: "bad-percentage", percentage: Number.NaN }),
      attempt({ id: "retry", percentage: 90, questionIds: ["aqidah-1", "aqidah-2"] }),
    ];
    const completed = getCompletedAttempts(attempts);
    expect(completed.map((a) => a.id)).toEqual(["a1", "a2", "retry"]);
    expect(calculateQuizAverage(attempts)).toBe(77);
    expect(getBestAttempt(attempts)?.id).toBe("retry");
  });

  it("reports performance by category and difficulty without allocating mixed attempts twice", () => {
    const attempts = [
      attempt({ id: "a1", category: "aqidah", difficulty: "beginner", percentage: 80 }),
      attempt({ id: "a2", category: "aqidah", difficulty: "advanced", percentage: 60 }),
      attempt({ id: "a3", category: "seerah", difficulty: "beginner", percentage: 100 }),
      attempt({ id: "mixed", category: "mixed", difficulty: "mixed", percentage: 40 }),
    ];
    const performance = buildDashboard({ attempts }, undefined, NOW).quizPerformance;
    expect(performance.totalAttempts).toBe(4);
    expect(performance.averagePercentage).toBe(70);
    expect(performance.bestAttempt?.percentage).toBe(100);
    expect(performance.byCategory).toEqual([
      expect.objectContaining({ key: "aqidah", attempts: 2, averagePercentage: 70 }),
      expect.objectContaining({ key: "seerah", attempts: 1, averagePercentage: 100 }),
    ]);
    expect(performance.byDifficulty.map((group) => group.key)).toEqual(["beginner", "advanced"]);
    expect(performance.ungroupedAttempts).toBe(1);
    expect(performance.recentAttempts).toHaveLength(4);
  });

  it("never attributes quiz scores to lesson completion", () => {
    const dashboard = buildDashboard({ attempts: Array.from({ length: 10 }, () => attempt({ percentage: 100 })) }, undefined, NOW);
    expect(dashboard.overview.totalQuizAttempts).toBe(10);
    expect(dashboard.overview.averageQuizPercentage).toBe(100);
    expect(dashboard.overview.completedLessons).toBe(0);
    expect(dashboard.overview.lessonCompletionPercentage).toBe(0);
  });
});

describe("subject progress", () => {
  it("shows only recorded activity per subject", () => {
    const sources: ProgressSources = {
      fivePillars: { lessons: { introduction: { completed: true, completedAt: RECENT } } },
      structured: { lessons: { "aqidah-meaning": { completed: true, completedAt: RECENT } } },
      attempts: [attempt({ id: "a1", category: "aqidah", percentage: 70 })],
    };
    const subjects = buildDashboard(sources, undefined, NOW).subjects;
    expect(subjects.map((s) => s.subjectId)).toEqual(SUBJECTS.map((s) => s.id));
    const fivePillars = subjects.find((s) => s.subjectId === "five-pillars")!;
    const aqidah = subjects.find((s) => s.subjectId === "aqidah")!;
    const quran = subjects.find((s) => s.subjectId === "quran")!;
    expect(fivePillars.completedLessons).toBe(1);
    expect(fivePillars.quizAttempts).toBe(0);
    expect(aqidah.completedLessons).toBe(1);
    expect(aqidah.quizAttempts).toBe(1);
    expect(aqidah.averageQuizPercentage).toBe(70);
    expect(quran.hasActivity).toBe(false);
    expect(quran.averageQuizPercentage).toBe(0);
  });
});

describe("continue learning", () => {
  it("uses the last opened incomplete lesson and the next lesson in its sequence", () => {
    const sources: ProgressSources = {
      fivePillars: { lessons: { introduction: { completed: true, completedAt: OLD } }, lastLessonId: "salah", updatedAt: { toMillis: () => Date.parse(RECENT) } },
    };
    const continueState = buildDashboard(sources, undefined, NOW).continue;
    expect(continueState.lastOpened?.key).toBe("fp:salah");
    expect(continueState.reason).toBe("next-in-sequence");
    expect(continueState.nextLesson?.key).toBe("fp:zakah");
    expect(continueState.incompleteCount).toBe(LESSON_CATALOG.length - 1);
  });

  it("falls back to the first incomplete lesson when the last opened lesson is complete", () => {
    const sources: ProgressSources = {
      fivePillars: { lessons: { introduction: { completed: true, completedAt: RECENT } }, lastLessonId: "introduction", updatedAt: RECENT },
    };
    const continueState = buildDashboard(sources, undefined, NOW).continue;
    expect(continueState.reason).toBe("first-incomplete");
    expect(continueState.nextLesson?.key).not.toBe("fp:introduction");
    expect(sources.fivePillars?.lessons?.[continueState.nextLesson?.id ?? ""]?.completed).not.toBe(true);
  });

  it("keeps structured lesson sequence inside its track", () => {
    const sources: ProgressSources = {
      structured: { lastLessonId: "aqidah-meaning", lastTrackId: "aqidah", updatedAt: RECENT },
    };
    const continueState = buildDashboard(sources, undefined, NOW).continue;
    expect(continueState.nextLesson?.trackId).toBe("aqidah");
    expect(continueState.nextLesson?.key).toBe("sl:aqidah-knowledge");
  });
});

describe("history", () => {
  it("sorts real events, includes quiz results, and skips resumes of completed lessons", () => {
    const sources: ProgressSources = {
      fivePillars: {
        lessons: { introduction: { completed: true, completedAt: OLD } },
        lastLessonId: "introduction",
        updatedAt: RECENT,
      },
      structured: { lastLessonId: "aqidah-meaning", updatedAt: { toMillis: () => Date.parse(RECENT) - 1000 } },
      attempts: [attempt({ id: "a1", category: "seerah", score: 9, total: 10, percentage: 90, completedAt: RECENT })],
    };
    const history = buildActivityHistory(sources);
    expect(history[0].type).toBe("quiz-completed");
    expect(history[0].percentage).toBe(90);
    expect(history.map((event) => event.type)).toContain("resumed");
    expect(history.filter((event) => event.id.startsWith("resume:fp:"))).toHaveLength(0);
    expect(history.find((event) => event.type === "five-pillars-completed")?.title).toBe("Introduction to the Five Pillars");
    const ids = history.map((event) => event.id);
    expect(new Set(ids).size).toBe(ids.length);
  });
});

describe("goals", () => {
  const goal = (type: LearningGoal["type"], target: number): LearningGoal => ({
    userId: "user-1", type, target, enabled: true,
  });
  const completedLessons = {
    "fp:introduction": { key: "fp:introduction", id: "introduction", source: "five-pillars" as const, completedAt: RECENT },
    "sl:aqidah-meaning": { key: "sl:aqidah-meaning", id: "aqidah-meaning", source: "structured" as const, completedAt: OLD },
  };

  it("measures weekly lessons, total lessons, and weekly quiz practice separately", () => {
    const attempts = [attempt({ id: "a1", completedAt: RECENT }), attempt({ id: "a2", completedAt: OLD })];
    expect(getGoalProgress(goal("weekly-lessons", 3), completedLessons, attempts, NOW)).toEqual({
      current: 1, target: 3, percentage: 33, remaining: 2,
    });
    expect(getGoalProgress(goal("total-lessons", 2), completedLessons, attempts, NOW).current).toBe(2);
    expect(getGoalProgress(goal("weekly-quizzes", 2), completedLessons, attempts, NOW).current).toBe(1);
  });

  it("handles invalid targets and disabled goals safely", () => {
    expect(getGoalProgress(goal("total-lessons", 0), {}, [], NOW)).toEqual({
      current: 0, target: 1, percentage: 0, remaining: 1,
    });
    const disabled = { ...goal("weekly-lessons", 1), enabled: false };
    expect(getGoalProgress(disabled, completedLessons, [], NOW).current).toBe(1);
  });
});

describe("achievements", () => {
  it("awards only events backed by stored progress and never duplicates awards", () => {
    const none = evaluateAchievements({}, []);
    expect(none.filter((a) => a.earned)).toHaveLength(0);

    const fivePillarsTrack = ACHIEVEMENT_TRACKS.find((track) => track.id === "five-pillars")!;
    const allFivePillars = Object.fromEntries(
      fivePillarsTrack.lessonKeys.map((key) => [key, { key, id: key, source: "five-pillars" as const, completedAt: RECENT }]),
    );
    const earned = evaluateAchievements(allFivePillars, Array.from({ length: 10 }, () => attempt({ percentage: 50 })));
    const earnedIds = earned.filter((a) => a.earned).map((a) => a.id);
    expect(earnedIds).toEqual(["first-lesson", "first-quiz", "five-lessons", "first-track", "ten-quizzes"]);
    expect(new Set(earnedIds).size).toBe(earnedIds.length);
  });
});
