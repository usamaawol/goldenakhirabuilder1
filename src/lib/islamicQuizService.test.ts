import { beforeEach, describe, expect, it, vi } from "vitest";
import { getQuizAttempts, saveQuizAttempt } from "./islamicQuizService";

vi.mock("./firebase", () => ({
  db: {},
}));

vi.mock("firebase/firestore", () => ({
  addDoc: vi.fn().mockRejectedValue(new Error("permission-denied")),
  collection: vi.fn(),
  getDocs: vi.fn().mockRejectedValue(new Error("permission-denied")),
  limit: vi.fn(),
  orderBy: vi.fn(),
  query: vi.fn(),
  serverTimestamp: vi.fn(),
  where: vi.fn(),
}));

describe("islamicQuizService local fallback", () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it("saves quiz attempts locally when Firestore write fails", async () => {
    const id = await saveQuizAttempt({
      userId: "user-123",
      mode: "quick",
      category: "mixed",
      difficulty: "mixed",
      questionIds: ["q1", "q2"],
      answers: [
        { questionId: "q1", selectedIndex: 0, correct: true },
        { questionId: "q2", selectedIndex: 1, correct: false },
      ],
      score: 1,
      total: 2,
      percentage: 50,
      completedAt: "2026-12-03T09:00:00.000Z",
    });

    expect(id).toMatch(/^local-/);
    const loaded = await getQuizAttempts("user-123");
    expect(loaded).toHaveLength(1);
    expect(loaded[0].score).toBe(1);
    expect(loaded[0].percentage).toBe(50);
  });
});
