export type JournalCategory =
  | "daily-reflection"
  | "gratitude"
  | "quran-reflection"
  | "dua"
  | "personal-growth"
  | "good-deeds"
  | "other";

export type JournalCategoryFilter = "all" | "none" | JournalCategory;
export type JournalSort = "newest" | "oldest";

export interface JournalEntry {
  /** Firestore document ID; the document also stores this value for clarity. */
  id: string;
  /** Owner UID. Always mirrored from the authenticated user, never from input. */
  userId: string;
  /** User-written title, stored exactly as entered after validation. */
  title: string;
  /** User-written body, stored exactly as entered after validation. */
  content: string;
  /** Optional category; null means the user chose no category. */
  category: JournalCategory | null;
  /** Device-local YYYY-MM-DD used for the date filter. */
  entryDate: string;
  /** Absolute UTC ISO instants. */
  createdAt: string;
  updatedAt: string;
  /** Monotonically increasing revision used for stale-edit protection. */
  revision: number;
}

export type JournalInput = Pick<JournalEntry, "title" | "content" | "category" | "entryDate">;

export interface JournalFilters {
  search: string;
  category: JournalCategoryFilter;
  dateKey: string;
  sort: JournalSort;
}
