import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  getQuranGoal: vi.fn(),
  getAzkarProgress: vi.fn(),
  getDailyChallengeCompletions: vi.fn(),
}));

vi.mock("./quranGoalService", () => ({ getQuranGoal: mocks.getQuranGoal }));
vi.mock("./azkarService", () => ({ getAzkarProgress: mocks.getAzkarProgress }));
vi.mock("./dailyChallengeService", () => ({ getDailyChallengeCompletions: mocks.getDailyChallengeCompletions }));

import { loadDerivedSasSummary, loadSasSourceRecords } from "./sasService";

beforeEach(() => {
  mocks.getQuranGoal.mockReset();
  mocks.getAzkarProgress.mockReset();
  mocks.getDailyChallengeCompletions.mockReset();
  mocks.getQuranGoal.mockResolvedValue(null);
  mocks.getAzkarProgress.mockResolvedValue(null);
  mocks.getDailyChallengeCompletions.mockResolvedValue([]);
});

describe("SAS source loading", () => {
  it("loads only the authenticated user's source records", async () => {
    const records = await loadSasSourceRecords("user-1");
    expect(mocks.getQuranGoal.mock.calls).toEqual([
      ["user-1", "daily"],
      ["user-1", "weekly"],
      ["user-1", "monthly"],
    ]);
    expect(mocks.getAzkarProgress).toHaveBeenCalledWith("user-1");
    expect(mocks.getDailyChallengeCompletions).toHaveBeenCalledWith("user-1", 300);
    expect(records.quranGoals).toEqual([]);
  });

  it("refuses to load a summary without an authenticated user", async () => {
    await expect(loadSasSourceRecords("")).rejects.toThrow();
    expect(mocks.getQuranGoal).not.toHaveBeenCalled();
  });

  it("derives a summary from the loaded records", async () => {
    mocks.getQuranGoal.mockImplementation(async (_userId: string, period: string) => (
      period === "daily"
        ? {
          userId: "user-1",
          period,
          unit: "pages",
          target: 10,
          progress: 10,
          completed: true,
          createdAt: "2026-06-14T08:00:00.000Z",
          updatedAt: "2026-06-15T08:00:00.000Z",
        }
        : null
    ));

    const summary = await loadDerivedSasSummary("user-1", new Date(2026, 5, 15, 12));
    expect(summary.points).toBe(25);
    expect(summary.pointsByType["quran-goal"]).toBe(25);
  });
});
