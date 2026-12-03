import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  deleteMemorizationRange,
  getMemorizationRanges,
  recordMemorizationSession,
  saveMemorizationRange,
  updateMemorizationStatus,
} from "./quranMemorizationService";

vi.mock("./firebase", () => ({
  db: {},
}));

vi.mock("firebase/firestore", () => ({
  collection: vi.fn(),
  deleteDoc: vi.fn().mockRejectedValue(new Error("permission-denied")),
  doc: vi.fn(),
  getDocs: vi.fn().mockRejectedValue(new Error("permission-denied")),
  query: vi.fn(),
  serverTimestamp: vi.fn(),
  setDoc: vi.fn().mockRejectedValue(new Error("permission-denied")),
  updateDoc: vi.fn().mockRejectedValue(new Error("permission-denied")),
  where: vi.fn(),
}));

describe("quranMemorizationService local fallback", () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it("saves, updates, records sessions, and deletes memorization ranges locally when Firestore fails", async () => {
    await saveMemorizationRange("user-1", {
      surahId: 1,
      surahName: "الفاتحة",
      surahTransliteration: "Al-Fatihah",
      fromAyah: 1,
      toAyah: 7,
    });

    let ranges = await getMemorizationRanges("user-1");
    expect(ranges).toHaveLength(1);
    expect(ranges[0].fromAyah).toBe(1);
    expect(ranges[0].toAyah).toBe(7);

    await recordMemorizationSession("user-1", ranges[0]);
    ranges = await getMemorizationRanges("user-1");
    expect(ranges[0].memorizedSessions).toBe(1);
    expect(ranges[0].status).toBe("in_progress");

    await updateMemorizationStatus("user-1", ranges[0], "memorized");
    ranges = await getMemorizationRanges("user-1");
    expect(ranges[0].status).toBe("memorized");

    await deleteMemorizationRange("user-1", ranges[0]);
    ranges = await getMemorizationRanges("user-1");
    expect(ranges).toHaveLength(0);
  });
});
