import type { QuizAttempt } from "./islamicQuizTypes";
import {
  ACHIEVEMENT_TRACKS,
  LESSON_BY_KEY,
  LESSON_CATALOG,
  QUIZ_CATEGORY_BY_ID,
  SUBJECTS,
} from "./learningProgressCatalog";
import type {
  ActivityEvent,
  Achievement,
  ContinueLearning,
  GoalProgress,
  GroupedQuizPerformance,
  LearningDashboard,
  LearningGoal,
  LessonProgressRecord,
  ProgressSources,
  QuizPerformance,
  SubjectProgress,
} from "./learningProgressTypes";

/** Firestore Timestamp, JS Date, ISO string, or epoch milliseconds -> ISO string. */
export function toIsoDate(value: unknown): string | undefined {
  if (value == null) return undefined;
  if (typeof value === "string") {
    const time = Date.parse(value);
    return Number.isFinite(time) ? new Date(time).toISOString() : undefined;
  }
  if (typeof value === "number") {
    return Number.isFinite(value) ? new Date(value).toISOString() : undefined;
  }
  if (value instanceof Date) {
    return Number.isFinite(value.getTime()) ? value.toISOString() : undefined;
  }
  if (typeof value === "object") {
    const candidate = value as { toMillis?: () => number; seconds?: number; toDate?: () => Date };
    if (typeof candidate.toMillis === "function") {
      const millis = candidate.toMillis();
      return Number.isFinite(millis) ? new Date(millis).toISOString() : undefined;
    }
    if (typeof candidate.toDate === "function") {
      const date = candidate.toDate();
      return date && Number.isFinite(date.getTime()) ? date.toISOString() : undefined;
    }
    if (typeof candidate.seconds === "number") {
      return new Date(candidate.seconds * 1000).toISOString();
    }
  }
  return undefined;
}

/** Safe percentage: no division by zero, always clamped to 0-100. */
export function calculateCompletionRate(completed: number, available: number): number {
  if (!Number.isFinite(completed) || !Number.isFinite(available) || available <= 0) return 0;
  return Math.round(Math.min(100, Math.max(0, (completed / available) * 100)));
}

/**
 * Completed quiz attempts only: a real completion date and a real question
 * count are required. Undefined/incomplete attempts are never averaged.
 */
export function getCompletedAttempts(attempts: QuizAttempt[] | null | undefined): QuizAttempt[] {
  if (!Array.isArray(attempts)) return [];
  const seen = new Set<string>();
  return attempts.filter((attempt) => {
    if (!attempt || typeof attempt !== "object") return false;
    const timestamp = toIsoDate(attempt.completedAt);
    if (!timestamp) return false;
    if (!Number.isFinite(attempt.total) || attempt.total <= 0) return false;
    if (!Number.isFinite(attempt.percentage) || attempt.percentage < 0 || attempt.percentage > 100) return false;
    const fingerprint = attempt.id
      ? `id:${attempt.id}`
      : `row:${attempt.userId}|${timestamp}|${attempt.score}|${attempt.total}|${attempt.percentage}|${(attempt.questionIds || []).join(",")}`;
    if (seen.has(fingerprint)) return false;
    seen.add(fingerprint);
    return true;
  });
}

export function calculateQuizAverage(attempts: QuizAttempt[] | null | undefined): number {
  const completed = getCompletedAttempts(attempts);
  if (completed.length === 0) return 0;
  const total = completed.reduce((sum, attempt) => sum + attempt.percentage, 0);
  return Math.round(total / completed.length);
}

export function getBestAttempt(attempts: QuizAttempt[] | null | undefined): QuizAttempt | undefined {
  const completed = getCompletedAttempts(attempts);
  if (completed.length === 0) return undefined;
  return [...completed].sort((a, b) => {
    if (b.percentage !== a.percentage) return b.percentage - a.percentage;
    return (toIsoDate(b.completedAt) || "").localeCompare(toIsoDate(a.completedAt) || "");
  })[0];
}

/**
 * Authoritative lesson completions from the two existing progress documents.
 * Keys are namespaced, so the same logical lesson can never be counted twice.
 */
export function getCompletedLessons(sources: ProgressSources): Record<string, LessonProgressRecord> {
  const completed: Record<string, LessonProgressRecord> = {};
  const collect = (doc: ProgressSources["fivePillars"], source: "five-pillars" | "structured") => {
    Object.entries(doc?.lessons ?? {}).forEach(([entryId, entry]) => {
      if (!entry || entry.completed !== true) return;
      const id = entry.lessonId || entryId;
      const key = source === "five-pillars" ? `fp:${id}` : `sl:${id}`;
      if (!LESSON_BY_KEY[key] || completed[key]) return;
      completed[key] = {
        key,
        id,
        source,
        completedAt: toIsoDate(entry.completedAt),
        lastUpdatedAt: toIsoDate(entry.updatedAt) ?? toIsoDate(doc?.updatedAt),
        quizScore: Number.isFinite(entry.quizScore) ? entry.quizScore : undefined,
        quizTotal: Number.isFinite(entry.quizTotal) ? entry.quizTotal : undefined,
      };
    });
  };
  collect(sources.fivePillars, "five-pillars");
  collect(sources.structured, "structured");
  return completed;
}

function attemptTitle(attempt: QuizAttempt): string {
  const category = QUIZ_CATEGORY_BY_ID[attempt.category || ""] as { en?: string; ar?: string } | undefined;
  if (category?.en) return category.en;
  return "Mixed Islamic Quiz";
}

/**
 * Chronological history derived only from stored completion dates and the
 * stored last-opened lesson. No placeholder or fabricated events are added.
 */
export function buildActivityHistory(sources: ProgressSources): ActivityEvent[] {
  const events: ActivityEvent[] = [];
  const completedLessons = getCompletedLessons(sources);

  Object.values(completedLessons).forEach((lesson) => {
    const catalogLesson = LESSON_BY_KEY[lesson.key];
    if (!lesson.completedAt || !catalogLesson) return;
    events.push({
      id: `lesson:${lesson.key}`,
      type: lesson.source === "five-pillars" ? "five-pillars-completed" : "lesson-completed",
      title: catalogLesson.title,
      titleAr: catalogLesson.titleAr,
      subjectId: catalogLesson.subjectId,
      timestamp: lesson.completedAt,
      route: catalogLesson.route,
    });
  });

  getCompletedAttempts(sources.attempts).forEach((attempt, index) => {
    events.push({
      id: `quiz:${attempt.id ?? `row-${index}`}`,
      type: "quiz-completed",
      title: attemptTitle(attempt),
      subjectId: SUBJECTS.find((s) => s.quizCategory === attempt.category)?.id,
      timestamp: toIsoDate(attempt.completedAt)!,
      score: attempt.score,
      total: attempt.total,
      percentage: attempt.percentage,
      route: attempt.category && QUIZ_CATEGORY_BY_ID[attempt.category]
        ? `/islamic-quizzes?mode=category&category=${encodeURIComponent(attempt.category)}`
        : "/islamic-quizzes",
    });
  });

  const collectResume = (doc: ProgressSources["fivePillars"], source: "five-pillars" | "structured") => {
    const id = doc?.lastLessonId;
    if (!id) return;
    const key = source === "five-pillars" ? `fp:${id}` : `sl:${id}`;
    const catalogLesson = LESSON_BY_KEY[key];
    const timestamp = toIsoDate(doc?.updatedAt);
    // A completion write also updates lastLessonId; show only genuine resumes.
    if (!catalogLesson || !timestamp || completedLessons[key]) return;
    events.push({
      id: `resume:${source}:${key}:${timestamp}`,
      type: "resumed",
      title: catalogLesson.title,
      titleAr: catalogLesson.titleAr,
      subjectId: catalogLesson.subjectId,
      timestamp,
      route: catalogLesson.route,
    });
  };
  collectResume(sources.fivePillars, "five-pillars");
  collectResume(sources.structured, "structured");

  const seen = new Set<string>();
  return events
    .filter((event) => {
      if (seen.has(event.id)) return false;
      seen.add(event.id);
      return true;
    })
    .sort((a, b) => b.timestamp.localeCompare(a.timestamp) || a.id.localeCompare(b.id));
}

export function buildSubjectProgress(sources: ProgressSources): SubjectProgress[] {
  const completedLessons = getCompletedLessons(sources);
  const attempts = getCompletedAttempts(sources.attempts);
  return SUBJECTS.map((subject) => {
    const lessons = LESSON_CATALOG.filter((lesson) => lesson.subjectId === subject.id);
    const completed = lessons.filter((lesson) => completedLessons[lesson.key]).length;
    const subjectAttempts = attempts.filter((attempt) => attempt.category === subject.quizCategory);
    return {
      subjectId: subject.id,
      totalLessons: lessons.length,
      completedLessons: completed,
      percentage: calculateCompletionRate(completed, lessons.length),
      quizAttempts: subjectAttempts.length,
      averageQuizPercentage: calculateQuizAverage(subjectAttempts),
      bestQuizPercentage: getBestAttempt(subjectAttempts)?.percentage ?? 0,
      hasActivity: completed > 0 || subjectAttempts.length > 0,
    };
  });
}

function groupAttempts(
  attempts: QuizAttempt[],
  keys: string[],
  selector: (attempt: QuizAttempt) => string | undefined,
  labelFor: (key: string) => string,
): GroupedQuizPerformance[] {
  return keys
    .map((key) => {
      const group = attempts.filter((attempt) => selector(attempt) === key);
      return {
        key,
        label: labelFor(key),
        attempts: group.length,
        averagePercentage: calculateQuizAverage(group),
        bestPercentage: getBestAttempt(group)?.percentage ?? 0,
      };
    })
    .filter((group) => group.attempts > 0);
}

export function buildQuizPerformance(sources: ProgressSources): QuizPerformance {
  const attempts = getCompletedAttempts(sources.attempts);
  const sorted = [...attempts].sort((a, b) =>
    (toIsoDate(b.completedAt) || "").localeCompare(toIsoDate(a.completedAt) || ""),
  );
  const categories = SUBJECTS.map((subject) => subject.quizCategory);
  const difficulties = ["beginner", "intermediate", "advanced"];
  return {
    totalAttempts: attempts.length,
    averagePercentage: calculateQuizAverage(attempts),
    bestAttempt: getBestAttempt(attempts),
    recentAttempts: sorted.slice(0, 5),
    byCategory: groupAttempts(
      attempts,
      categories,
      (attempt) => attempt.category,
      (key) => (QUIZ_CATEGORY_BY_ID[key] as { en?: string } | undefined)?.en ?? key,
    ),
    byDifficulty: groupAttempts(
      attempts,
      difficulties,
      (attempt) => attempt.difficulty,
      (key) => key,
    ),
    ungroupedAttempts: attempts.filter((attempt) => !categories.some((category) => category === attempt.category)).length,
  };
}

export function selectContinueLesson(sources: ProgressSources, now?: number): ContinueLearning {
  const completedLessons = getCompletedLessons(sources);
  const incomplete = LESSON_CATALOG.filter((lesson) => !completedLessons[lesson.key]);

  const lastCandidates = (
    [
      { doc: sources.fivePillars, source: "five-pillars" as const },
      { doc: sources.structured, source: "structured" as const },
    ]
      .map(({ doc, source }) => {
        const key = source === "five-pillars" ? `fp:${doc?.lastLessonId}` : `sl:${doc?.lastLessonId}`;
        const timestamp = toIsoDate(doc?.updatedAt);
        const lesson = doc?.lastLessonId && timestamp ? LESSON_BY_KEY[key] : undefined;
        return lesson ? { lesson, timestamp } : undefined;
      })
      .filter((value): value is { lesson: (typeof LESSON_CATALOG)[number]; timestamp: string } => Boolean(value))
      .sort((a, b) => b.timestamp.localeCompare(a.timestamp))
  );
  const lastOpened = lastCandidates[0]?.lesson;

  if (!lastOpened || completedLessons[lastOpened.key]) {
    return {
      lastOpened: lastOpened && completedLessons[lastOpened.key] ? lastOpened : undefined,
      nextLesson: incomplete[0],
      incompleteCount: incomplete.length,
      reason: "first-incomplete",
    };
  }

  const inSequence = incomplete.find((lesson) => {
    if (lesson.source !== lastOpened.source) return false;
    if (lesson.source === "structured" && lesson.trackId !== lastOpened.trackId) return false;
    return lesson.order > lastOpened.order;
  });

  if (inSequence) {
    return { lastOpened, nextLesson: inSequence, incompleteCount: incomplete.length, reason: "next-in-sequence" };
  }
  return { lastOpened, nextLesson: incomplete[0], incompleteCount: incomplete.length, reason: "last-opened" };
}

export function evaluateAchievements(
  completedLessons: Record<string, LessonProgressRecord>,
  attempts: QuizAttempt[] | null | undefined,
): Achievement[] {
  const keys = new Set(Object.keys(completedLessons));
  const attemptCount = getCompletedAttempts(attempts).length;
  const hasTrack = ACHIEVEMENT_TRACKS.some(
    (track) => track.lessonKeys.length > 0 && track.lessonKeys.every((key) => keys.has(key)),
  );
  return [
    { id: "first-lesson", earned: keys.size >= 1, titleKey: "achievementFirstLesson", descriptionKey: "achievementFirstLessonDesc" },
    { id: "first-quiz", earned: attemptCount >= 1, titleKey: "achievementFirstQuiz", descriptionKey: "achievementFirstQuizDesc" },
    { id: "five-lessons", earned: keys.size >= 5, titleKey: "achievementFiveLessons", descriptionKey: "achievementFiveLessonsDesc" },
    { id: "first-track", earned: hasTrack, titleKey: "achievementFirstTrack", descriptionKey: "achievementFirstTrackDesc" },
    { id: "ten-quizzes", earned: attemptCount >= 10, titleKey: "achievementTenQuizzes", descriptionKey: "achievementTenQuizzesDesc" },
  ];
}

export function getGoalProgress(
  goal: LearningGoal,
  completedLessons: Record<string, LessonProgressRecord>,
  attempts: QuizAttempt[] | null | undefined,
  now: number = Date.now(),
): GoalProgress {
  const target = Math.max(1, Math.floor(Number(goal.target) || 0));
  const weekStart = now - 7 * 24 * 60 * 60 * 1000;
  const withinWeek = (iso?: string) => {
    if (!iso) return false;
    const time = Date.parse(iso);
    return Number.isFinite(time) && time >= weekStart && time <= now;
  };
  let current = 0;
  if (goal.type === "weekly-lessons") {
    current = Object.values(completedLessons).filter((lesson) => withinWeek(lesson.completedAt)).length;
  } else if (goal.type === "total-lessons") {
    current = Object.keys(completedLessons).length;
  } else if (goal.type === "weekly-quizzes") {
    current = getCompletedAttempts(attempts).filter((attempt) => withinWeek(toIsoDate(attempt.completedAt))).length;
  }
  return {
    current,
    target,
    percentage: calculateCompletionRate(current, target),
    remaining: Math.max(0, target - current),
  };
}

export function buildDashboard(sources: ProgressSources, goal?: LearningGoal | null, now?: number): LearningDashboard {
  const completedLessons = getCompletedLessons(sources);
  const attempts = getCompletedAttempts(sources.attempts);
  const history = buildActivityHistory(sources);
  const completedCount = Object.keys(completedLessons).length;

  return {
    overview: {
      totalLessons: LESSON_CATALOG.length,
      completedLessons: completedCount,
      remainingLessons: Math.max(0, LESSON_CATALOG.length - completedCount),
      lessonCompletionPercentage: calculateCompletionRate(completedCount, LESSON_CATALOG.length),
      totalQuizAttempts: attempts.length,
      averageQuizPercentage: calculateQuizAverage(attempts),
      lastActivityAt: history[0]?.timestamp,
    },
    subjects: buildSubjectProgress(sources),
    continue: selectContinueLesson(sources, now),
    quizPerformance: buildQuizPerformance(sources),
    history,
    achievements: evaluateAchievements(completedLessons, attempts),
  };
}
