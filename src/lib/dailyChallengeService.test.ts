import { beforeEach, describe, expect, it, vi } from "vitest";
import { completeDailyChallenge, getDailyChallengeCompletions } from "./dailyChallengeService";

vi.mock("./firebase", () => ({
  db: {},
}));

vi.mock("firebase/firestore", () => ({
  collection: vi.fn(),
  doc: vi.fn(),
  getDoc: vi.fn().mockRejectedValue(new Error("permission-denied")),
  getDocs: vi.fn().mockRejectedValue(new Error("failed-precondition")),
  limit: vi.fn(),
  orderBy: vi.fn(),
  query: vi.fn(),
  setDoc: vi.fn().mockRejectedValue(new Error("permission-denied")),
  where: vi.fn(),
}));

describe("dailyChallengeService local fallback", () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it("loads and completes daily challenges locally when Firestore fails", async () => {
    const initial = await getDailyChallengeCompletions("user-1");
    expect(initial).toEqual([]);

    const saved = await completeDailyChallenge("user-1", "read-quran", "2026-12-03");
    expect(saved.id).toBe("user-1_2026-12-03_read-quran");

    const loaded = await getDailyChallengeCompletions("user-1");
    expect(loaded).toHaveLength(1);
    expect(loaded[0].challengeId).toBe("read-quran");
  });
});
