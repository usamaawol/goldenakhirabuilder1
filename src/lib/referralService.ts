import {
  collection,
  doc,
  getDocs,
  limit,
  query,
  runTransaction,
  serverTimestamp,
  where,
} from "firebase/firestore";
import { db } from "./firebase";

export const PENDING_REF_KEY = "golden-akhira-pending-ref";
export const REFERRAL_REWARD_SAS = 100;
export const CANONICAL_APP_URL = "https://goldenakhirabuilder1.vercel.app";
export const PLAY_STORE_LISTING_URL =
  "https://play.google.com/store/apps/details?id=io.github.usamaawol.goldenakhira";
const SEEN_REFERRALS_PREFIX = "golden-akhira-seen-referrals:";

export function buildReferralInviteUrl(referralCode: string): string {
  const normalized = normalizeReferralCode(referralCode);
  if (!normalized) return CANONICAL_APP_URL;
  return `${CANONICAL_APP_URL}/?ref=${encodeURIComponent(normalized)}`;
}

export function buildPlayStoreReferralUrl(referralCode: string): string {
  const normalized = normalizeReferralCode(referralCode);
  if (!normalized) return PLAY_STORE_LISTING_URL;
  return `${PLAY_STORE_LISTING_URL}&referrer=${encodeURIComponent(`ref=${normalized}`)}`;
}

export function normalizeReferralCode(raw: string | null | undefined): string | null {
  if (!raw) return null;
  const cleaned = raw.trim().toUpperCase();
  if (!/^[A-Z0-9]{4,16}$/.test(cleaned)) return null;
  return cleaned;
}

export function savePendingReferralCode(raw: string | null | undefined): string | null {
  const code = normalizeReferralCode(raw);
  if (!code) return null;
  try {
    localStorage.setItem(PENDING_REF_KEY, code);
  } catch {
    // Ignore storage restrictions
  }
  return code;
}

export function getPendingReferralCode(): string | null {
  try {
    return normalizeReferralCode(localStorage.getItem(PENDING_REF_KEY));
  } catch {
    return null;
  }
}

export function clearPendingReferralCode(): void {
  try {
    localStorage.removeItem(PENDING_REF_KEY);
  } catch {
    // Ignore storage restrictions
  }
}

export function generateReferralCode(): string {
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  if (typeof crypto !== "undefined" && typeof crypto.getRandomValues === "function") {
    const bytes = new Uint8Array(6);
    crypto.getRandomValues(bytes);
    return Array.from(bytes, (b) => alphabet[b % alphabet.length]).join("");
  }
  let code = "";
  for (let i = 0; i < 6; i += 1) {
    code += alphabet[Math.floor(Math.random() * alphabet.length)];
  }
  return code;
}

export async function resolveReferrerByCode(
  rawCode: string | null | undefined,
  excludeUserId?: string,
): Promise<{ uid: string; referralCode: string } | null> {
  const code = normalizeReferralCode(rawCode);
  if (!code) return null;

  const snap = await getDocs(
    query(collection(db, "users"), where("referralCode", "==", code), limit(1)),
  );
  if (snap.empty) return null;

  const referrerDoc = snap.docs[0];
  if (excludeUserId && referrerDoc.id === excludeUserId) {
    return null;
  }

  return {
    uid: referrerDoc.id,
    referralCode: code,
  };
}

export async function claimReferralInTransaction(params: {
  newUserId: string;
  referrerUserId: string;
  referralCode: string;
}): Promise<{ awarded: boolean; reason?: "self_referral" | "already_claimed" }> {
  const { newUserId, referrerUserId, referralCode } = params;
  if (!newUserId || !referrerUserId || newUserId === referrerUserId) {
    return { awarded: false, reason: "self_referral" };
  }

  const normalized = normalizeReferralCode(referralCode);
  if (!normalized) {
    return { awarded: false };
  }

  const refDoc = doc(db, "referrals", newUserId);
  return runTransaction(db, async (tx) => {
    const existing = await tx.get(refDoc);
    if (existing.exists()) {
      return { awarded: false, reason: "already_claimed" as const };
    }

    tx.set(refDoc, {
      referredUserId: newUserId,
      referrerUserId,
      referralCode: normalized,
      rewardPoints: REFERRAL_REWARD_SAS,
      status: "awarded",
      timestamp: serverTimestamp(),
      createdAt: serverTimestamp(),
    });
    return { awarded: true };
  });
}

/**
 * Counts unique users referred by `userId`, deduplicated across `referrals`
 * records and legacy `users.referredBy` records so each referred account
 * counts at most once toward the 100 SAS reward.
 */
export async function countVerifiedReferrals(
  userId: string,
  referralCode?: string | null,
): Promise<number> {
  if (!userId) return 0;
  const uniqueReferredIds = new Set<string>();

  try {
    const refSnap = await getDocs(
      query(collection(db, "referrals"), where("referrerUserId", "==", userId)),
    );
    for (const item of refSnap.docs) {
      const referredId = item.data()?.referredUserId;
      if (typeof referredId === "string" && referredId && referredId !== userId) {
        uniqueReferredIds.add(referredId);
      }
    }
  } catch (err) {
    console.warn("Referral records lookup failed:", err);
  }

  const normalized = normalizeReferralCode(referralCode);
  if (normalized) {
    try {
      const usersSnap = await getDocs(
        query(collection(db, "users"), where("referredBy", "==", normalized)),
      );
      for (const item of usersSnap.docs) {
        if (item.id && item.id !== userId) {
          uniqueReferredIds.add(item.id);
        }
      }
    } catch (err) {
      console.warn("Legacy referred users lookup failed:", err);
    }
  }

  return uniqueReferredIds.size;
}

export function consumeReferralRewardDelta(userId: string, currentCount: number): number {
  if (!userId || !Number.isFinite(currentCount) || currentCount < 0) return 0;
  const key = `${SEEN_REFERRALS_PREFIX}${userId}`;
  try {
    const raw = localStorage.getItem(key);
    if (raw === null) {
      localStorage.setItem(key, String(currentCount));
      return 0;
    }
    const previous = Number(raw);
    if (!Number.isFinite(previous)) {
      localStorage.setItem(key, String(currentCount));
      return 0;
    }
    if (currentCount > previous) {
      localStorage.setItem(key, String(currentCount));
      return currentCount - previous;
    }
    if (currentCount < previous) {
      localStorage.setItem(key, String(currentCount));
    }
    return 0;
  } catch {
    return 0;
  }
}
