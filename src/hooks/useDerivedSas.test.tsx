import { act, renderHook, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const loadMock = vi.hoisted(() => vi.fn());
const rankMock = vi.hoisted(() => vi.fn().mockResolvedValue({ rank: 1, totalRanked: 1 }));

vi.mock("@/lib/sasService", () => ({
  loadDerivedSasSummary: loadMock,
  fetchUserSasRank: rankMock,
}));

import { useDerivedSas } from "./useDerivedSas";
import type { SasSummary } from "@/lib/sasTypes";

const summary: SasSummary = {
  points: 20,
  currentStreak: 1,
  longestStreak: 1,
  activeDays: 1,
  pointsByType: { "quran-goal": 0, azkar: 20, "daily-challenge": 0, invite: 0 },
  activityDates: ["2026-06-15"],
  activities: [],
};

beforeEach(() => {
  loadMock.mockReset();
});

describe("useDerivedSas", () => {
  it("does not query Firestore for guests", () => {
    const { result } = renderHook(() => useDerivedSas(null));
    expect(result.current.loading).toBe(false);
    expect(result.current.error).toBe(false);
    expect(result.current.summary).toBeNull();
    expect(loadMock).not.toHaveBeenCalled();
  });

  it("loads the authenticated user's derived summary", async () => {
    loadMock.mockResolvedValue(summary);
    const { result } = renderHook(() => useDerivedSas("user-1"));
    await waitFor(() => expect(result.current.summary).toEqual(summary));
    expect(loadMock).toHaveBeenCalledWith("user-1");
  });

  it("exposes a working retry after an unavailable summary", async () => {
    loadMock.mockRejectedValueOnce(new Error("unavailable")).mockResolvedValueOnce(summary);
    const { result } = renderHook(() => useDerivedSas("user-1"));
    await waitFor(() => expect(result.current.error).toBe(true));

    act(() => { void result.current.reload(); });
    await waitFor(() => expect(result.current.summary).toEqual(summary));
    expect(result.current.error).toBe(false);
  });
});
