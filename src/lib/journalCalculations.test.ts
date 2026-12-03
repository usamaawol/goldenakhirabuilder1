import { describe, expect, it } from "vitest";
import {
  canEditJournalEntry, filterJournalEntries, getJournalExcerpt, getJournalLocalDateKey,
  isValidJournalDateKey, normalizeJournalEntries, sortJournalEntries, validateJournalInput,
} from "./journalCalculations";
import { JournalValidationError } from "./journalErrors";
import type { JournalEntry, JournalInput } from "./journalTypes";

function entry(overrides: Partial<JournalEntry> = {}): JournalEntry {
  return {
    id: `entry-${Math.random().toString(36).slice(2)}`,
    userId: "user-1",
    title: "Reflection",
    content: "Today I reflected on gratitude.",
    category: "gratitude",
    entryDate: "2026-06-15",
    createdAt: "2026-06-15T08:00:00.000Z",
    updatedAt: "2026-06-15T08:00:00.000Z",
    revision: 1,
    ...overrides,
  };
}

function input(overrides: Partial<JournalInput> = {}): JournalInput {
  return {
    title: "A title",
    content: "Some reflection",
    category: null,
    entryDate: "2026-06-15",
    ...overrides,
  };
}

describe("journal dates and validation", () => {
  it("uses device-local calendar dates and validates calendar day keys", () => {
    expect(getJournalLocalDateKey(new Date(2026, 5, 15, 23, 59))).toBe("2026-06-15");
    expect(getJournalLocalDateKey(new Date(2026, 5, 16, 0, 1))).toBe("2026-06-16");
    expect(isValidJournalDateKey("2026-06-15")).toBe(true);
    expect(isValidJournalDateKey("2026-02-30")).toBe(false);
    expect(isValidJournalDateKey("2026-6-15")).toBe(false);
    expect(isValidJournalDateKey(undefined)).toBe(false);
  });

  it("allows no category and never mutates user-written content", () => {
    const arabic = "الحمد لله\n   مساحة خاصة   ";
    const value = input({ title: "تأمل", content: arabic, category: null });
    expect(() => validateJournalInput(value)).not.toThrow();
    expect(value.content).toBe(arabic);
    expect(value.category).toBeNull();
  });

  it("rejects empty fields, invalid categories/dates, and excessive length", () => {
    expect(() => validateJournalInput(input({ title: "   " })))
      .toThrowError(expect.objectContaining({ code: "titleRequired" }));
    expect(() => validateJournalInput(input({ content: "\n\t " })))
      .toThrowError(expect.objectContaining({ code: "contentRequired" }));
    expect(() => validateJournalInput(input({ category: "unknown" as never })))
      .toThrowError(expect.objectContaining({ code: "invalidCategory" }));
    expect(() => validateJournalInput(input({ entryDate: "not-a-date" })))
      .toThrowError(expect.objectContaining({ code: "invalidDate" }));
    expect(() => validateJournalInput(input({ title: "a".repeat(201) })))
      .toThrowError(expect.objectContaining({ code: "titleTooLong" }));
    expect(() => validateJournalInput(input({ content: "a".repeat(200_001) })))
      .toThrowError(expect.objectContaining({ code: "contentTooLong" }));
    expect(new JournalValidationError("titleRequired").name).toBe("JournalValidationError");
  });
});

describe("journal normalization", () => {
  it("rejects malformed, foreign, and duplicate source records safely", () => {
    const normalized = normalizeJournalEntries([
      entry({ id: "one" }),
      entry({ id: "one", title: "Duplicate" }),
      entry({ id: "foreign", userId: "user-2" }),
      { id: "bad" },
      null,
    ], "user-1");

    expect(normalized).toHaveLength(1);
    expect(normalized[0].id).toBe("one");
    expect(normalizeJournalEntries(null, "user-1")).toEqual([]);
  });

  it("supports Firestore Timestamp-like values and preserves Arabic text exactly", () => {
    const content = "الحمد لله، تأمل اليوم.\nسطر ثانٍ";
    const normalized = normalizeJournalEntries([{
      id: "stamp",
      userId: "user-1",
      title: "تأمل",
      content,
      category: "quran-reflection",
      entryDate: "2026-06-15",
      createdAt: { toMillis: () => Date.parse("2026-06-15T08:00:00.000Z") },
      updatedAt: { seconds: Date.parse("2026-06-16T08:00:00.000Z") / 1000 },
      revision: 2,
    }], "user-1");

    expect(normalized).toHaveLength(1);
    expect(normalized[0].content).toBe(content);
    expect(normalized[0].createdAt).toBe("2026-06-15T08:00:00.000Z");
    expect(normalized[0].updatedAt).toBe("2026-06-16T08:00:00.000Z");
    expect(normalized[0].revision).toBe(2);
  });
});

describe("journal sorting, filtering, and previews", () => {
  const entries = [
    entry({ id: "old", title: "Gratitude", content: "شكرا", category: "gratitude", entryDate: "2026-06-14", createdAt: "2026-06-14T08:00:00.000Z" }),
    entry({ id: "new", title: "Quran", content: "تأمل قرآني", category: "quran-reflection", entryDate: "2026-06-16", createdAt: "2026-06-16T08:00:00.000Z" }),
    entry({ id: "none", title: "Uncategorised", content: "Free writing", category: null, entryDate: "2026-06-15", createdAt: "2026-06-15T08:00:00.000Z" }),
  ];

  it("sorts chronologically in both directions", () => {
    expect(sortJournalEntries(entries, "newest").map((item) => item.id)).toEqual(["new", "none", "old"]);
    expect(sortJournalEntries(entries, "oldest").map((item) => item.id)).toEqual(["old", "none", "new"]);
  });

  it("filters by title/content, category, no category, and date", () => {
    expect(filterJournalEntries(entries, { search: "QURAN", category: "all", dateKey: "", sort: "newest" }).map((item) => item.id))
      .toEqual(["new"]);
    expect(filterJournalEntries(entries, { search: "تأمل", category: "all", dateKey: "", sort: "newest" }).map((item) => item.id))
      .toEqual(["new"]);
    expect(filterJournalEntries(entries, { search: "", category: "gratitude", dateKey: "", sort: "newest" }).map((item) => item.id))
      .toEqual(["old"]);
    expect(filterJournalEntries(entries, { search: "", category: "none", dateKey: "", sort: "newest" }).map((item) => item.id))
      .toEqual(["none"]);
    expect(filterJournalEntries(entries, { search: "", category: "all", dateKey: "2026-06-16", sort: "newest" }).map((item) => item.id))
      .toEqual(["new"]);
  });

  it("previews long content without changing the stored entry", () => {
    const long = `${"word ".repeat(60).trim()}`;
    const item = entry({ content: long });
    expect(getJournalExcerpt(long, 20).endsWith("…")).toBe(true);
    expect(item.content).toBe(long);
    expect(canEditJournalEntry(item, "user-1")).toBe(true);
    expect(canEditJournalEntry(item, "user-2")).toBe(false);
  });
});
