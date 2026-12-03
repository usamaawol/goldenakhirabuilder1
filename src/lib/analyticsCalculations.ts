export interface AnalyticsEventLike {
  id?: string;
  sessionId: string;
  userId: string | null;
  authState: "authenticated" | "anonymous";
  eventType: string;
  path: string;
  featureId: string | null;
  contentId: string | null;
  timestamp: Date | null;
}

export interface AnalyticsUserLike {
  createdAt: Date | null;
}

export interface AnalyticsSummary {
  visitors: number;
  uniqueVisitors: number;
  registeredUsers: number;
  activeUsersToday: number;
  activeUsersMonth: number;
  returningUsers: number;
  viewers: number;
  pageViews: number;
  featureViews: number;
  engagementEvents: number;
  newUsersToday: number;
  newUsersWeek: number;
  newUsersMonth: number;
  topPages: Array<{ id: string; count: number }>;
  topFeatures: Array<{ id: string; count: number }>;
  dailyViews: Array<{ date: string; count: number }>;
}

const DAY_MS = 86_400_000;
const ENGAGEMENT_TYPES = new Set([
  "feedback_submitted", "post_created", "comment_added", "challenge_completion", "lesson_completion", "quiz_attempt",
]);

function dedupeEvents(events: AnalyticsEventLike[]): AnalyticsEventLike[] {
  const seen = new Set<string>();
  return events.filter((event) => {
    if (!event.sessionId || !event.timestamp) return false;
    const key = event.id ?? `${event.sessionId}|${event.eventType}|${event.path}|${event.timestamp.getTime()}`;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

function countBy(items: string[]): Array<{ id: string; count: number }> {
  const counts = new Map<string, number>();
  for (const item of items) {
    if (!item) continue;
    counts.set(item, (counts.get(item) ?? 0) + 1);
  }
  return [...counts.entries()]
    .map(([id, count]) => ({ id, count }))
    .sort((a, b) => b.count - a.count || a.id.localeCompare(b.id));
}

function utcDay(timestamp: Date): string {
  return timestamp.toISOString().slice(0, 10);
}

function utcMonth(timestamp: Date): string {
  return timestamp.toISOString().slice(0, 7);
}

function identityOf(event: AnalyticsEventLike): string {
  return event.authState === "authenticated" && event.userId ? `uid:${event.userId}` : `session:${event.sessionId}`;
}

export function calculateAnalytics(
  events: AnalyticsEventLike[],
  users: AnalyticsUserLike[],
  now: Date = new Date(),
): AnalyticsSummary {
  const cleanEvents = dedupeEvents(events);
  const nowMs = now.getTime();
  const pageViews = cleanEvents.filter((event) => event.eventType === "page_view");
  const featureViews = cleanEvents.filter((event) => event.eventType === "feature_view");
  const contentViews = cleanEvents.filter((event) => event.eventType === "content_view");
  const activeUsersToday = new Set(
    cleanEvents.filter((event) =>
      event.userId && nowMs - event.timestamp!.getTime() <= DAY_MS && nowMs >= event.timestamp!.getTime(),
    ).map((event) => event.userId!),
  ).size;
  const activeUsersMonth = new Set(
    cleanEvents.filter((event) =>
      event.userId && utcMonth(event.timestamp!) === utcMonth(now),
    ).map((event) => event.userId!),
  ).size;

  const activityDaysByUser = new Map<string, Set<string>>();
  for (const event of cleanEvents) {
    if (!event.userId) continue;
    const days = activityDaysByUser.get(event.userId) ?? new Set<string>();
    days.add(utcDay(event.timestamp!));
    activityDaysByUser.set(event.userId, days);
  }
  const returningUsers = [...activityDaysByUser.values()].filter((days) => days.size >= 2).length;

  const dailyCounts = new Map<string, number>();
  for (const event of pageViews) {
    const key = utcDay(event.timestamp!);
    dailyCounts.set(key, (dailyCounts.get(key) ?? 0) + 1);
  }
  const dailyViews: Array<{ date: string; count: number }> = [];
  for (let offset = 13; offset >= 0; offset -= 1) {
    const date = new Date(nowMs - offset * DAY_MS).toISOString().slice(0, 10);
    dailyViews.push({ date, count: dailyCounts.get(date) ?? 0 });
  }

  const validCreatedAt = users
    .map((user) => user.createdAt)
    .filter((value): value is Date => value !== null && !Number.isNaN(value.getTime()));

  return {
    visitors: new Set(cleanEvents.map((event) => event.sessionId)).size,
    uniqueVisitors: new Set(cleanEvents.map(identityOf)).size,
    registeredUsers: users.length,
    activeUsersToday,
    activeUsersMonth,
    returningUsers,
    viewers: new Set(contentViews.map((event) => event.sessionId)).size,
    pageViews: pageViews.length,
    featureViews: featureViews.length,
    engagementEvents: cleanEvents.filter((event) => ENGAGEMENT_TYPES.has(event.eventType)).length,
    newUsersToday: validCreatedAt.filter((date) => nowMs - date.getTime() <= DAY_MS && nowMs >= date.getTime()).length,
    newUsersWeek: validCreatedAt.filter((date) => nowMs - date.getTime() <= 7 * DAY_MS && nowMs >= date.getTime()).length,
    newUsersMonth: validCreatedAt.filter((date) => utcMonth(date) === utcMonth(now)).length,
    topPages: countBy(pageViews.map((event) => event.path)).slice(0, 8),
    topFeatures: countBy(featureViews.map((event) => event.featureId ?? "")).slice(0, 8),
    dailyViews,
  };
}
