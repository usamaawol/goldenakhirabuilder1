import { FIVE_PILLARS_LESSONS } from "./fivePillarsData";
import { ISLAMIC_LESSONS, LEARNING_TRACKS } from "./islamicLearningData";
import { QUIZ_CATEGORIES } from "./islamicQuizData";
import type { CatalogLesson, SubjectDefinition, SubjectId } from "./learningProgressTypes";

/** Subject IDs are stable keys; quizCategory links a subject to stored quiz attempts. */
export const SUBJECTS: SubjectDefinition[] = [
  {
    id: "five-pillars",
    title: "Five Pillars of Islam",
    titleAr: "أركان الإسلام",
    shortTitle: "Five Pillars",
    shortTitleAr: "أركان الإسلام",
    quizCategory: "five-pillars",
  },
  {
    id: "aqidah",
    title: "Aqidah",
    titleAr: "العقيدة",
    shortTitle: "Aqidah",
    shortTitleAr: "العقيدة",
    quizCategory: "aqidah",
  },
  {
    id: "quran",
    title: "Qur'an",
    titleAr: "القرآن الكريم",
    shortTitle: "Qur'an",
    shortTitleAr: "القرآن",
    quizCategory: "quran",
  },
  {
    id: "worship-fiqh",
    title: "Islamic Worship and Fiqh",
    titleAr: "العبادات والفقه",
    shortTitle: "Worship & Fiqh",
    shortTitleAr: "العبادات والفقه",
    quizCategory: "fiqh",
  },
  {
    id: "seerah",
    title: "Seerah",
    titleAr: "السيرة النبوية",
    shortTitle: "Seerah",
    shortTitleAr: "السيرة",
    quizCategory: "seerah",
  },
  {
    id: "manners-character",
    title: "Islamic Manners and Character",
    titleAr: "الأخلاق والآداب",
    shortTitle: "Manners & Character",
    shortTitleAr: "الأخلاق والآداب",
    quizCategory: "akhlaq",
  },
];

export const TRACK_TO_SUBJECT: Record<string, SubjectId> = {
  aqidah: "aqidah",
  "quran-guidance": "quran",
  "fiqh-worship": "worship-fiqh",
  seerah: "seerah",
  akhlaq: "manners-character",
};

/**
 * One canonical list of available lessons. Keys are namespaced by source so a
 * Five Pillars ID can never be mistaken for a structured lesson ID.
 */
export const LESSON_CATALOG: CatalogLesson[] = [
  ...FIVE_PILLARS_LESSONS.map((lesson) => ({
    key: `fp:${lesson.id}`,
    id: lesson.id,
    source: "five-pillars" as const,
    subjectId: "five-pillars" as SubjectId,
    order: lesson.order,
    title: lesson.title,
    route: "/five-pillars",
  })),
  ...ISLAMIC_LESSONS.map((lesson, index) => ({
    key: `sl:${lesson.id}`,
    id: lesson.id,
    source: "structured" as const,
    subjectId: TRACK_TO_SUBJECT[lesson.trackId] ?? "aqidah",
    order: index + 1,
    title: lesson.title,
    titleAr: lesson.titleAr,
    route: `/islamic-learning?track=${encodeURIComponent(lesson.trackId)}&lesson=${encodeURIComponent(lesson.id)}`,
    trackId: lesson.trackId,
  })),
];

export const LESSON_BY_KEY: Record<string, CatalogLesson> = Object.fromEntries(
  LESSON_CATALOG.map((lesson) => [lesson.key, lesson]),
);

export const SUBJECT_BY_ID: Record<SubjectId, SubjectDefinition> = Object.fromEntries(
  SUBJECTS.map((subject) => [subject.id, subject]),
) as Record<SubjectId, SubjectDefinition>;

export const QUIZ_CATEGORY_BY_ID = Object.fromEntries(
  QUIZ_CATEGORIES.map((category) => [category.id, category]),
);

/** Tracks used only for the "first completed track" achievement. */
export const ACHIEVEMENT_TRACKS: { id: string; lessonKeys: string[] }[] = [
  {
    id: "five-pillars",
    lessonKeys: LESSON_CATALOG.filter((l) => l.source === "five-pillars").map((l) => l.key),
  },
  ...LEARNING_TRACKS.map((track) => ({
    id: track.id,
    lessonKeys: LESSON_CATALOG.filter((l) => l.trackId === track.id).map((l) => l.key),
  })),
];
