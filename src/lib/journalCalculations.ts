import { JOURNAL_CATEGORY_SET } from "./journalCatalog";
import { JournalValidationError } from "./journalErrors";
import type {
  JournalCategory,
  JournalEntry,
  JournalFilters,
  JournalInput,
  JournalSort,
} from "./journalTypes";
import { toIsoDate } from "./learningProgressCalculations";

export const JOURNAL_MAX_TITLE_LENGTH = 200;
export const JOURNAL_MAX_CONTENT_LENGTH = 200_000;

/** Device-local calendar date; absolute instants are kept as UTC ISO strings. */
export function getJournalLocalDateKey(date: Date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function isValidJournalDateKey(value: unknown): value is string {
  if (typeof value !== "string") return false;
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) return false;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  if (month < 1 || month > 12 || day < 1 || day > 31) return false;
  const date = new Date(Date.UTC(year, month - 1, day));
  return date.getUTCFullYear() === year
    && date.getUTCMonth() === month - 1
    && date.getUTCDate() === day;
}

export function validateJournalInput(input: JournalInput): void {
  if (typeof input.title !== "string" || input.title.trim().length === 0) {
    throw new JournalValidationError("titleRequired");
  }
  if (input.title.length > JOURNAL_MAX_TITLE_LENGTH) {
    throw new JournalValidationError("titleTooLong");
  }
  if (typeof input.content !== "string" || input.content.trim().length === 0) {
    throw new JournalValidationError("contentRequired");
  }
  if (input.content.length > JOURNAL_MAX_CONTENT_LENGTH) {
    throw new JournalValidationError("contentTooLong");
  }
  if (input.category !== null && !JOURNAL_CATEGORY_SET.has(input.category)) {
    throw new JournalValidationError("invalidCategory");
  }
  if (!isValidJournalDateKey(input.entryDate)) {
    throw new JournalValidationError("invalidDate");
  }
}

export function normalizeJournalEntry(raw: unknown, expectedUserId?: string): JournalEntry | null {
  if (!raw || typeof raw !== "object") return null;
  const data = raw as Record<string, unknown>;
  const id = typeof data.id === "string" ? data.id : "";
  const userId = typeof data.userId === "string" ? data.userId : "";
  if (!id || !userId) return null;
  if (expectedUserId && userId !== expectedUserId) return null;

  const title = typeof data.title === "string" ? data.title : "";
  const content = typeof data.content === "string" ? data.content : "";
  if (!title.trim() || !content.trim()) return null;

  const category = typeof data.category === "string" && JOURNAL_CATEGORY_SET.has(data.category)
    ? data.category as JournalCategory
    : null;
  const createdAt = toIsoDate(data.createdAt);
  const updatedAt = toIsoDate(data.updatedAt ?? data.createdAt);
  if (!createdAt || !updatedAt) return null;

  const entryDate = isValidJournalDateKey(data.entryDate)
    ? data.entryDate
    : createdAt.slice(0, 10);
  const revision = typeof data.revision === "number"
    && Number.isFinite(data.revision)
    && data.revision >= 1
    ? Math.floor(data.revision)
    : 1;

  return { id, userId, title, content, category, entryDate, createdAt, updatedAt, revision };
}

export function normalizeJournalEntries(raw: unknown, expectedUserId?: string): JournalEntry[] {
  if (!Array.isArray(raw)) return [];
  const seen = new Set<string>();
  const result: JournalEntry[] = [];
  raw.forEach((item) => {
    const entry = normalizeJournalEntry(item, expectedUserId);
    if (!entry || seen.has(entry.id)) return;
    seen.add(entry.id);
    result.push(entry);
  });
  return result;
}

export function sortJournalEntries(entries: JournalEntry[], sort: JournalSort): JournalEntry[] {
  return [...entries].sort((a, b) => {
    const primary = sort === "oldest"
      ? a.createdAt.localeCompare(b.createdAt)
      : b.createdAt.localeCompare(a.createdAt);
    if (primary !== 0) return primary;
    const secondary = sort === "oldest"
      ? a.updatedAt.localeCompare(b.updatedAt)
      : b.updatedAt.localeCompare(a.updatedAt);
    return secondary || a.id.localeCompare(b.id);
  });
}

export function filterJournalEntries(entries: JournalEntry[], filters: JournalFilters): JournalEntry[] {
  const needle = filters.search.trim().toLocaleLowerCase();
  return entries.filter((entry) => {
    if (filters.category === "none") {
      if (entry.category !== null) return false;
    } else if (filters.category !== "all" && entry.category !== filters.category) {
      return false;
    }
    if (filters.dateKey && entry.entryDate !== filters.dateKey) return false;
    if (needle && !`${entry.title}\n${entry.content}`.toLocaleLowerCase().includes(needle)) return false;
    return true;
  });
}

/** Short list preview only. Full entry content is never truncated in the viewer/editor. */
export function getJournalExcerpt(content: string, max = 140): string {
  const clean = content.replace(/\s+/g, " ").trim();
  return clean.length > max ? `${clean.slice(0, max).trimEnd()}…` : clean;
}

export function canEditJournalEntry(entry: JournalEntry, userId: string): boolean {
  return entry.userId === userId;
}
