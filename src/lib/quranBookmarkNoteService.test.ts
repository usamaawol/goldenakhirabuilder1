import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  deleteBookmark,
  deleteNote,
  getBookmarks,
  getNotes,
  saveBookmark,
  saveNote,
} from "./quranBookmarkNoteService";

vi.mock("./firebase", () => ({
  db: {},
}));

vi.mock("firebase/firestore", () => ({
  collection: vi.fn(),
  deleteDoc: vi.fn().mockRejectedValue(new Error("permission-denied")),
  doc: vi.fn(),
  getDoc: vi.fn().mockRejectedValue(new Error("permission-denied")),
  getDocs: vi.fn().mockRejectedValue(new Error("permission-denied")),
  query: vi.fn(),
  serverTimestamp: vi.fn(),
  setDoc: vi.fn().mockRejectedValue(new Error("permission-denied")),
  updateDoc: vi.fn().mockRejectedValue(new Error("permission-denied")),
  where: vi.fn(),
}));

describe("quranBookmarkNoteService local fallback", () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it("saves, reads, and deletes bookmarks locally when Firestore fails", async () => {
    await saveBookmark("user-1", {
      surahId: 2,
      surahName: "البقرة",
      surahTransliteration: "Al-Baqarah",
      ayah: 255,
      textPreview: "اللَّهُ لَا إِلَٰهَ إِلَّا هُوَ",
    });

    const list = await getBookmarks("user-1");
    expect(list).toHaveLength(1);
    expect(list[0].surahId).toBe(2);
    expect(list[0].ayah).toBe(255);

    await deleteBookmark("user-1", 2, 255);
    const afterDelete = await getBookmarks("user-1");
    expect(afterDelete).toHaveLength(0);
  });

  it("saves, reads, and deletes notes locally when Firestore fails", async () => {
    await saveNote("user-1", {
      surahId: 1,
      surahName: "الفاتحة",
      surahTransliteration: "Al-Fatihah",
      ayah: 1,
      textPreview: "بِسْمِ اللَّهِ",
      note: "Reflection on Basmalah",
    });

    const notes = await getNotes("user-1");
    expect(notes).toHaveLength(1);
    expect(notes[0].note).toBe("Reflection on Basmalah");

    await deleteNote("user-1", 1, 1);
    const afterDelete = await getNotes("user-1");
    expect(afterDelete).toHaveLength(0);
  });
});
