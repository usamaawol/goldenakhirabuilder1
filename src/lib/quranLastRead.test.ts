import { beforeEach, describe, expect, it } from "vitest";
import { loadLastReadPosition, saveLastReadPosition } from "./quranLastRead";

describe("quranLastRead persistence", () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it("saves and restores the last read page and ayah per user", () => {
    expect(loadLastReadPosition("user-1")).toBeNull();

    saveLastReadPosition("user-1", {
      page: 201,
      surahId: 9,
      ayah: 93,
      surahName: "التوبة",
      transliteration: "At-Tawbah",
      updatedAt: "2026-12-03T10:30:00.000Z",
    });

    const restored = loadLastReadPosition("user-1");
    expect(restored).not.toBeNull();
    expect(restored?.page).toBe(201);
    expect(restored?.surahId).toBe(9);
    expect(restored?.ayah).toBe(93);
    expect(loadLastReadPosition("user-2")).toBeNull();
  });
});
