export type LearningLevel = "foundations" | "understanding" | "deeper";
export type SourceType = "quran" | "hadith" | "tafsir" | "fiqh" | "seerah" | "scholarly" | "reference";

export interface LessonSource {
  type: SourceType;
  label: string;
  reference: string;
  url?: string;
  arabic?: string;
  translation?: string;
  note?: string;
  attribution?: string;
}

export interface LessonSection {
  heading: string;
  paragraphs: string[];
  bullets?: string[];
}

export interface IslamicLesson {
  id: string;
  trackId: string;
  unitId: string;
  order: number;
  title: string;
  titleAr?: string;
  description: string;
  level: LearningLevel;
  objectives: string[];
  sections: LessonSection[];
  sources: LessonSource[];
  keyTakeaways: string[];
  practicalApplication: string[];
  furtherReading?: { label: string; reference: string; url?: string }[];
}

export interface LearningUnit {
  id: string;
  trackId: string;
  order: number;
  title: string;
  titleAr: string;
  description: string;
  lessonIds: string[];
}

export interface LearningTrack {
  id: string;
  order: number;
  title: string;
  titleAr: string;
  description: string;
  icon: "aqidah" | "quran" | "fiqh" | "seerah" | "akhlaq";
  unitIds: string[];
}

export interface LessonProgressEntry {
  lessonId: string;
  completed: boolean;
  completedAt?: string;
  updatedAt?: string;
}

export interface IslamicLearningProgress {
  userId: string;
  lessons: Record<string, LessonProgressEntry>;
  lastLessonId?: string;
  lastTrackId?: string;
  updatedAt?: string;
}
