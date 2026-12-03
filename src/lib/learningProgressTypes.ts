import type { QuizAttempt, QuizCategory } from "./islamicQuizTypes";

export type SubjectId =
  | "five-pillars"
  | "aqidah"
  | "quran"
  | "worship-fiqh"
  | "seerah"
  | "manners-character";

export type LessonSource = "five-pillars" | "structured";

export interface CatalogLesson {
  /** Namespaced key so IDs from different modules can never collide. */
  key: string;
  id: string;
  source: LessonSource;
  subjectId: SubjectId;
  order: number;
  title: string;
  titleAr?: string;
  route: string;
  trackId?: string;
}

export interface SubjectDefinition {
  id: SubjectId;
  title: string;
  titleAr: string;
  shortTitle: string;
  shortTitleAr: string;
  quizCategory: QuizCategory;
}

export interface LessonProgressRecord {
  key: string;
  id: string;
  source: LessonSource;
  completedAt?: string;
  lastUpdatedAt?: string;
  quizScore?: number;
  quizTotal?: number;
}

export interface StoredLessonEntry {
  lessonId?: string;
  completed?: boolean;
  completedAt?: unknown;
  updatedAt?: unknown;
  quizScore?: number;
  quizTotal?: number;
}

export interface StoredProgressDocument {
  lessons?: Record<string, StoredLessonEntry>;
  lastLessonId?: string;
  lastTrackId?: string;
  updatedAt?: unknown;
}

export interface ProgressSources {
  fivePillars?: StoredProgressDocument | null;
  structured?: StoredProgressDocument | null;
  attempts?: QuizAttempt[] | null;
}

export type ActivityType =
  | "five-pillars-completed"
  | "lesson-completed"
  | "quiz-completed"
  | "resumed";

export interface ActivityEvent {
  id: string;
  type: ActivityType;
  title: string;
  titleAr?: string;
  subjectId?: SubjectId;
  timestamp: string;
  score?: number;
  total?: number;
  percentage?: number;
  route?: string;
}

export interface LearningOverview {
  totalLessons: number;
  completedLessons: number;
  remainingLessons: number;
  lessonCompletionPercentage: number;
  totalQuizAttempts: number;
  averageQuizPercentage: number;
  lastActivityAt?: string;
}

export interface SubjectProgress {
  subjectId: SubjectId;
  totalLessons: number;
  completedLessons: number;
  percentage: number;
  quizAttempts: number;
  averageQuizPercentage: number;
  bestQuizPercentage: number;
  hasActivity: boolean;
}

export interface ContinueLearning {
  lastOpened?: CatalogLesson;
  nextLesson?: CatalogLesson;
  incompleteCount: number;
  /** Why the next lesson was selected, for honest presentation in the UI. */
  reason: "last-opened" | "next-in-sequence" | "first-incomplete";
}

export interface GroupedQuizPerformance {
  key: string;
  label: string;
  attempts: number;
  averagePercentage: number;
  bestPercentage: number;
}

export interface QuizPerformance {
  totalAttempts: number;
  averagePercentage: number;
  bestAttempt?: QuizAttempt;
  recentAttempts: QuizAttempt[];
  byCategory: GroupedQuizPerformance[];
  byDifficulty: GroupedQuizPerformance[];
  /** Attempts without a single attributable category/difficulty (e.g. mixed quizzes). */
  ungroupedAttempts: number;
}

export interface LearningGoal {
  userId: string;
  type: "weekly-lessons" | "total-lessons" | "weekly-quizzes";
  target: number;
  enabled: boolean;
  updatedAt?: unknown;
  createdAt?: unknown;
}

export interface GoalProgress {
  current: number;
  target: number;
  percentage: number;
  remaining: number;
}

export interface Achievement {
  id:
    | "first-lesson"
    | "first-quiz"
    | "five-lessons"
    | "first-track"
    | "ten-quizzes";
  earned: boolean;
  titleKey: string;
  descriptionKey: string;
}

export interface LearningDashboard {
  overview: LearningOverview;
  subjects: SubjectProgress[];
  continue: ContinueLearning;
  quizPerformance: QuizPerformance;
  history: ActivityEvent[];
  achievements: Achievement[];
}
