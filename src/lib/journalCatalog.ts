import type { JournalCategory, JournalCategoryFilter } from "./journalTypes";

export const JOURNAL_CATEGORIES: readonly JournalCategory[] = [
  "daily-reflection",
  "gratitude",
  "quran-reflection",
  "dua",
  "personal-growth",
  "good-deeds",
  "other",
] as const;

export const JOURNAL_CATEGORY_SET = new Set<string>(JOURNAL_CATEGORIES);

export const JOURNAL_CATEGORY_LABEL_KEYS: Record<JournalCategoryFilter, string> = {
  all: "journalAllCategories",
  none: "journalNoCategory",
  "daily-reflection": "journalCategoryDailyReflection",
  gratitude: "journalCategoryGratitude",
  "quran-reflection": "journalCategoryQuranReflection",
  dua: "journalCategoryDua",
  "personal-growth": "journalCategoryPersonalGrowth",
  "good-deeds": "journalCategoryGoodDeeds",
  other: "journalCategoryOther",
};

export const JOURNAL_CATEGORY_FILTERS: readonly JournalCategoryFilter[] = [
  "all",
  "none",
  ...JOURNAL_CATEGORIES,
];
