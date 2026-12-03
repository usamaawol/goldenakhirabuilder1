import { describe, expect, it } from "vitest";
import { calculateAnalytics } from "./analyticsCalculations";

const NOW = new Date("2026-06-10T12:00:00.000Z");

function event(overrides: Partial<Parameters<typeof calculateAnalytics>[0][number]> & { id: string; sessionId: string }) {
  return {
    userId: null,
    authState: "anonymous" as const,
    eventType: "page_view",
    path: "/",
    featureId: null,
    contentId: null,
    timestamp: NOW,
    ...overrides,
  };
}

describe("calculateAnalytics", () => {
  it("deduplicates events and distinguishes visitors, sessions, registered and active users", () => {
    const summary = calculateAnalytics([
      event({ id: "e1", sessionId: "s1", userId: "u1", authState: "authenticated" }),
      event({ id: "e1", sessionId: "s1", userId: "u1", authState: "authenticated" }),
      event({ id: "e2", sessionId: "s1", userId: "u1", authState: "authenticated", eventType: "feature_view", path: "/quran", featureId: "quran" }),
      event({ id: "e3", sessionId: "s2", path: "/education" }),
      event({ id: "e4", sessionId: "s2", path: "/education", eventType: "content_view", contentId: "c1", featureId: "education" }),
      event({ id: "e5", sessionId: "s3", userId: "u1", authState: "authenticated", path: "/education", timestamp: new Date("2026-06-09T10:00:00Z") }),
      event({ id: "e6", sessionId: "s4", userId: "u2", authState: "authenticated", path: "/community" }),
    ], [
      { createdAt: new Date("2026-06-10T11:00:00Z") },
      { createdAt: new Date("2026-06-01T11:00:00Z") },
      { createdAt: null },
    ], NOW);

    expect(summary.visitors).toBe(4);
    expect(summary.uniqueVisitors).toBe(3);
    expect(summary.registeredUsers).toBe(3);
    expect(summary.activeUsersToday).toBe(2);
    expect(summary.activeUsersMonth).toBe(2);
    expect(summary.returningUsers).toBe(1);
    expect(summary.viewers).toBe(1);
    expect(summary.pageViews).toBe(4);
    expect(summary.featureViews).toBe(1);
    expect(summary.newUsersToday).toBe(1);
    expect(summary.newUsersWeek).toBe(1);
    expect(summary.newUsersMonth).toBe(2);
    expect(summary.topPages[0]).toEqual({ id: "/education", count: 2 });
    expect(summary.dailyViews.at(-1)).toEqual({ date: "2026-06-10", count: 3 });
  });

  it("returns zero values rather than fabricated metrics for an empty dataset", () => {
    const summary = calculateAnalytics([], [], NOW);
    expect(summary.visitors).toBe(0);
    expect(summary.pageViews).toBe(0);
    expect(summary.registeredUsers).toBe(0);
    expect(summary.dailyViews).toHaveLength(14);
    expect(summary.dailyViews.every((item) => item.count === 0)).toBe(true);
  });

  it("ignores malformed events without timestamps", () => {
    const summary = calculateAnalytics([
      event({ id: "bad", sessionId: "s1", timestamp: null }),
      event({ id: "good", sessionId: "s2" }),
    ], [], NOW);
    expect(summary.visitors).toBe(1);
    expect(summary.pageViews).toBe(1);
  });
});
