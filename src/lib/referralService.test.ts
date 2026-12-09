import { beforeEach, describe, expect, it, vi } from "vitest";

const { mockGetDocs, mockRunTransaction, mockDoc } = vi.hoisted(() => ({
  mockGetDocs: vi.fn(),
  mockRunTransaction: vi.fn(),
  mockDoc: vi.fn((_db, col: string, id: string) => ({ path: `${col}/${id}` })),
}));

vi.mock("@/lib/firebase", () => ({
  db: {},
}));

vi.mock("firebase/firestore", () => ({
  collection: vi.fn((_db, name: string) => ({ name })),
  doc: mockDoc,
  getDocs: mockGetDocs,
  limit: vi.fn(),
  query: vi.fn((...args) => args),
  runTransaction: mockRunTransaction,
  serverTimestamp: vi.fn(() => "SERVER_TS"),
  where: vi.fn((...args) => args),
}));

import {
  claimReferralInTransaction,
  clearPendingReferralCode,
  consumeReferralRewardDelta,
  countVerifiedReferrals,
  generateReferralCode,
  getPendingReferralCode,
  normalizeReferralCode,
  REFERRAL_REWARD_SAS,
  savePendingReferralCode,
} from "@/lib/referralService";

describe("referralService", () => {
  beforeEach(() => {
    localStorage.clear();
    vi.clearAllMocks();
  });

  it("normalizes and persists pending referral codes", () => {
    expect(normalizeReferralCode(" ab12cd ")).toBe("AB12CD");
    expect(normalizeReferralCode("bad!")).toBeNull();
    expect(savePendingReferralCode(" ref99x ")).toBe("REF99X");
    expect(getPendingReferralCode()).toBe("REF99X");
    clearPendingReferralCode();
    expect(getPendingReferralCode()).toBeNull();
  });

  it("generates a 6-character uppercase alphanumeric referral code", () => {
    const code = generateReferralCode();
    expect(code).toMatch(/^[A-Z0-9]{6}$/);
  });

  it("rejects self-referrals without touching Firestore", async () => {
    const res = await claimReferralInTransaction({
      newUserId: "user-1",
      referrerUserId: "user-1",
      referralCode: "ABC123",
    });
    expect(res).toEqual({ awarded: false, reason: "self_referral" });
    expect(mockRunTransaction).not.toHaveBeenCalled();
  });

  it("awards 100 SAS once via transaction and prevents duplicate claims", async () => {
    const txSet = vi.fn();
    mockRunTransaction.mockImplementationOnce(async (_db, fn) =>
      fn({
        get: vi.fn(async () => ({ exists: () => false })),
        set: txSet,
      }),
    );

    const first = await claimReferralInTransaction({
      newUserId: "new-user-1",
      referrerUserId: "referrer-1",
      referralCode: "ref123",
    });
    expect(first).toEqual({ awarded: true });
    expect(txSet).toHaveBeenCalledWith(
      { path: "referrals/new-user-1" },
      expect.objectContaining({
        referredUserId: "new-user-1",
        referrerUserId: "referrer-1",
        referralCode: "REF123",
        rewardPoints: REFERRAL_REWARD_SAS,
        status: "awarded",
        timestamp: "SERVER_TS",
        createdAt: "SERVER_TS",
      }),
    );

    // Second attempt for same user sees existing doc and does not award again
    const txSet2 = vi.fn();
    mockRunTransaction.mockImplementationOnce(async (_db, fn) =>
      fn({
        get: vi.fn(async () => ({ exists: () => true })),
        set: txSet2,
      }),
    );

    const second = await claimReferralInTransaction({
      newUserId: "new-user-1",
      referrerUserId: "referrer-1",
      referralCode: "REF123",
    });
    expect(second).toEqual({ awarded: false, reason: "already_claimed" });
    expect(txSet2).not.toHaveBeenCalled();
  });

  it("deduplicates referred user IDs across referrals and legacy user records", async () => {
    mockGetDocs
      .mockResolvedValueOnce({
        docs: [
          { id: "u2", data: () => ({ referredUserId: "u2" }) },
          { id: "dup", data: () => ({ referredUserId: "u2" }) },
          { id: "self", data: () => ({ referredUserId: "u1" }) },
        ],
      })
      .mockResolvedValueOnce({
        docs: [
          { id: "u2", data: () => ({}) },
          { id: "u3", data: () => ({}) },
        ],
      });

    const count = await countVerifiedReferrals("u1", "MYCODE");
    expect(count).toBe(2);
  });

  it("notifies referrer only when verified referral count increases", () => {
    // First observation initializes baseline without spurious toast
    expect(consumeReferralRewardDelta("u1", 1)).toBe(0);
    // Same count -> 0
    expect(consumeReferralRewardDelta("u1", 1)).toBe(0);
    // New referral arrives -> delta 1
    expect(consumeReferralRewardDelta("u1", 2)).toBe(1);
    // Refresh -> 0
    expect(consumeReferralRewardDelta("u1", 2)).toBe(0);
  });
});
