import { beforeEach, describe, expect, it, vi } from "vitest";

const state = vi.hoisted(() => ({
  docs: new Map<string, Record<string, unknown>>(),
  calls: [] as Array<{ type: string; refId: string; data?: Record<string, unknown> }>,
}));

vi.mock("./firebase", () => ({ db: { name: "mock-db" } }));

vi.mock("firebase/firestore", () => ({
  doc: (_db: unknown, collectionName: string, id: string) => ({
    id,
    path: `${collectionName}/${id}`,
  }),
  getDoc: async (ref: { id: string }) => {
    const data = state.docs.get(ref.id);
    return { exists: () => Boolean(data), data: () => data };
  },
  setDoc: async (ref: { id: string }, data: Record<string, unknown>) => {
    state.calls.push({ type: "setDoc", refId: ref.id, data: { ...data } });
    state.docs.set(ref.id, data);
  },
  updateDoc: async (ref: { id: string }, patch: Record<string, unknown>) => {
    state.calls.push({ type: "updateDoc", refId: ref.id, data: { ...patch } });
    state.docs.set(ref.id, { ...state.docs.get(ref.id), ...patch });
  },
  deleteDoc: async (ref: { id: string }) => {
    state.calls.push({ type: "deleteDoc", refId: ref.id });
    state.docs.delete(ref.id);
  },
  increment: (amount: number) => ({ __increment: amount }),
  serverTimestamp: () => ({ __serverTimestamp: true }),
}));

import { deleteQuranGoal, saveQuranGoal } from "./quranGoalService";

const createdAt = "2026-01-01T00:00:00.000Z";
const updatedAt = "2026-01-02T00:00:00.000Z";

function existingGoal(period: string) {
  return {
    userId: "user-1",
    period,
    unit: "pages",
    target: 30,
    progress: 10,
    completed: true,
    createdAt,
    updatedAt,
  };
}

beforeEach(() => {
  state.docs.clear();
  state.calls = [];
});

describe("Quran goal service rules compatibility", () => {
  it("creates a new goal with all fields required by the rules", async () => {
    await saveQuranGoal("user-1", "daily", "pages", 30);

    const setCall = state.calls.find((call) => call.type === "setDoc");
    expect(setCall).toBeDefined();
    expect(setCall?.refId).toBe("user-1_daily");
    expect(setCall?.data).toEqual({
      userId: "user-1",
      period: "daily",
      unit: "pages",
      target: 30,
      progress: 0,
      completed: false,
      createdAt: { __serverTimestamp: true },
      updatedAt: { __serverTimestamp: true },
    });
    expect(state.calls.some((call) => call.type === "updateDoc")).toBe(false);
  });

  it("updates an existing goal with only rule-allowed fields and preserves createdAt", async () => {
    const goalId = "user-1_weekly";
    state.docs.set(goalId, existingGoal("weekly"));

    await saveQuranGoal("user-1", "weekly", "surah", 7);

    const updateCall = state.calls.find((call) => call.type === "updateDoc");
    expect(updateCall).toBeDefined();
    expect(updateCall?.refId).toBe(goalId);
    expect(Object.keys(updateCall?.data ?? {}).sort()).toEqual([
      "completed",
      "progress",
      "target",
      "unit",
      "updatedAt",
    ]);
    expect(state.calls.some((call) => call.type === "setDoc")).toBe(false);
    expect(state.docs.get(goalId)).toMatchObject({
      userId: "user-1",
      period: "weekly",
      createdAt,
      unit: "surah",
      target: 7,
      progress: 0,
      completed: false,
    });
  });

  it("deletes the goal document instead of replacing it with an incomplete object", async () => {
    const goalId = "user-1_monthly";
    state.docs.set(goalId, existingGoal("monthly"));

    await deleteQuranGoal("user-1", "monthly");

    expect(state.calls).toEqual([{ type: "deleteDoc", refId: goalId }]);
    expect(state.docs.has(goalId)).toBe(false);
  });
});
