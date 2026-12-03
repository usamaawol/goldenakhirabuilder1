export type QuizCategory = "five-pillars" | "aqidah" | "quran" | "fiqh" | "seerah" | "akhlaq";
export type QuizDifficulty = "beginner" | "intermediate" | "advanced";
export type QuizMode = "quick" | "category" | "mixed" | "difficulty" | "practice" | "assessment";

export interface QuizSource {
  type: "quran" | "hadith" | "tafsir" | "scholarly" | "reference";
  reference: string;
  url?: string;
  note?: string;
}

export interface QuizQuestion {
  id: string;
  category: QuizCategory;
  topic: string;
  difficulty: QuizDifficulty;
  question: string;
  options: [string, string, string, string];
  correctIndex: 0 | 1 | 2 | 3;
  explanation: string;
  whyOthers?: string[]; // optional brief notes for incorrect options
  sources: QuizSource[];
  status: "verified-draft"; // requires scholarly review
  language: "en";
}

export interface QuizConfig {
  mode: QuizMode;
  category?: QuizCategory;
  difficulty?: QuizDifficulty;
  count: number;
}

export interface QuizAttemptAnswer {
  questionId: string;
  selectedIndex: number | null;
  correct: boolean;
}

export interface QuizAttempt {
  id?: string;
  userId: string;
  mode: QuizMode;
  category?: QuizCategory | "mixed" | "all";
  difficulty?: QuizDifficulty | "mixed";
  questionIds: string[];
  answers: QuizAttemptAnswer[];
  score: number;
  total: number;
  percentage: number;
  completedAt: string;
  createdAt?: string;
}
