import { addDoc, collection, serverTimestamp } from "firebase/firestore";
import { db } from "./firebase";
import type { AnalyticsEventType, FeatureId } from "./adminTypes";

export const ANALYTICS_SESSION_KEY = "goldenakhira-analytics-session-v1";
export const USER_INTERACTIONS_KEY_PREFIX = "goldenakhira-user-interactions:";

export interface UserInteractionStats {
  total: number;
  lastActiveAt: string | null;
  dailyCounts: Record<string, number>;
}

function getLocalDayKey(date: Date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function getUserInteractionStats(userId?: string | null): UserInteractionStats {
  if (typeof window === "undefined" || !window.localStorage) {
    return { total: 0, lastActiveAt: null, dailyCounts: {} };
  }
  try {
    const key = `${USER_INTERACTIONS_KEY_PREFIX}${userId || "guest"}`;
    const raw = window.localStorage.getItem(key);
    if (!raw) return { total: 0, lastActiveAt: null, dailyCounts: {} };
    const parsed = JSON.parse(raw) as Partial<UserInteractionStats>;
    return {
      total: typeof parsed.total === "number" && Number.isFinite(parsed.total) ? parsed.total : 0,
      lastActiveAt: typeof parsed.lastActiveAt === "string" ? parsed.lastActiveAt : null,
      dailyCounts:
        parsed.dailyCounts && typeof parsed.dailyCounts === "object" ? parsed.dailyCounts : {},
    };
  } catch {
    return { total: 0, lastActiveAt: null, dailyCounts: {} };
  }
}

export function recordUserInteraction(userId?: string | null): void {
  if (typeof window === "undefined" || !window.localStorage) return;
  try {
    const current = getUserInteractionStats(userId);
    const todayKey = getLocalDayKey();
    const nextDaily: Record<string, number> = {
      ...current.dailyCounts,
      [todayKey]: (current.dailyCounts[todayKey] ?? 0) + 1,
    };
    const sortedKeys = Object.keys(nextDaily).sort().slice(-30);
    const prunedDaily: Record<string, number> = {};
    sortedKeys.forEach((k) => {
      prunedDaily[k] = nextDaily[k];
    });
    const key = `${USER_INTERACTIONS_KEY_PREFIX}${userId || "guest"}`;
    window.localStorage.setItem(
      key,
      JSON.stringify({
        total: current.total + 1,
        lastActiveAt: new Date().toISOString(),
        dailyCounts: prunedDaily,
      }),
    );
  } catch {
    // Ignore storage quota errors
  }
}

export function getAnalyticsSessionId(): string {
  try {
    const existing = localStorage.getItem(ANALYTICS_SESSION_KEY);
    if (existing && existing.length <= 100) return existing;
    const generated = typeof crypto !== "undefined" && "randomUUID" in crypto
      ? crypto.randomUUID()
      : `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`;
    localStorage.setItem(ANALYTICS_SESSION_KEY, generated);
    return generated;
  } catch {
    return `memory-${Date.now().toString(36)}`;
  }
}

export function featureForPath(pathname: string): FeatureId | null {
  if (pathname.startsWith("/quran-challenge") || pathname.startsWith("/daily-challenges")) return "daily-challenges";
  if (pathname.startsWith("/quran")) return "quran";
  if (pathname.startsWith("/azkar")) return "azkar";
  if (pathname.startsWith("/prayer-times") || pathname.startsWith("/qibla")) return "prayer-times";
  if (pathname.startsWith("/community")) return "community";
  if (pathname.startsWith("/islamic-learning") || pathname.startsWith("/islamic-quizzes") ||
      pathname.startsWith("/learning-progress")) return "learning";
  if (pathname.startsWith("/journal")) return "journal";
  if (pathname.startsWith("/education")) return "education";
  if (pathname.startsWith("/feedback")) return "feedback";
  if (pathname.startsWith("/notifications")) return "notifications";
  if (pathname.startsWith("/profile")) return "profile";
  return null;
}

export interface TrackEventInput {
  userId?: string | null;
  eventType: AnalyticsEventType;
  path: string;
  featureId?: FeatureId | null;
  contentId?: string | null;
}

/** Best-effort only: analytics must never interrupt normal app navigation. */
export async function trackAnalyticsEvent(input: TrackEventInput): Promise<string | null> {
  if (input.eventType === "page_view") {
    recordUserInteraction(input.userId);
  }
  try {
    const authenticated = Boolean(input.userId);
    const docRef = await addDoc(collection(db, "analyticsEvents"), {
      sessionId: getAnalyticsSessionId(),
      userId: authenticated ? input.userId! : null,
      authState: authenticated ? "authenticated" : "anonymous",
      eventType: input.eventType,
      path: input.path.slice(0, 200),
      featureId: input.featureId ?? null,
      contentId: input.contentId ? input.contentId.slice(0, 200) : null,
      timestamp: serverTimestamp(),
    });
    return docRef.id;
  } catch {
    return null;
  }
}
