import { useCallback, useEffect, useState } from "react";
import { useLang } from "@/contexts/langContext";
import { listAdminUsers, listAnalyticsEvents } from "@/lib/adminDataService";
import { calculateAnalytics, type AnalyticsSummary } from "@/lib/analyticsCalculations";
import { toDate } from "@/lib/adminParsers";
import { adminErrorMessage } from "@/lib/adminErrors";
import type { AdminUserSummary, AnalyticsEvent } from "@/lib/adminTypes";
import { AdminCard, AdminEmpty, AdminError, AdminHeader, MetricCard } from "@/components/AdminUi";

export default function AdminAnalyticsPage() {
  const { t, lang } = useLang();
  const [events, setEvents] = useState<AnalyticsEvent[]>([]);
  const [users, setUsers] = useState<AdminUserSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [eventRows, userRows] = await Promise.all([listAnalyticsEvents(), listAdminUsers()]);
      setEvents(eventRows);
      setUsers(userRows);
    } catch (loadError) {
      setError(adminErrorMessage(t, loadError));
    } finally {
      setLoading(false);
    }
  }, [t]);

  useEffect(() => { void load(); }, [load]);

  const summary: AnalyticsSummary = calculateAnalytics(
    events.map((event) => ({
      id: event.id,
      sessionId: event.sessionId,
      userId: event.userId,
      authState: event.authState,
      eventType: event.eventType,
      path: event.path,
      featureId: event.featureId,
      contentId: event.contentId,
      timestamp: toDate(event.timestamp),
    })),
    users.map((user) => ({ createdAt: toDate(user.createdAt) })),
    new Date(),
  );

  const maxDaily = Math.max(1, ...summary.dailyViews.map((item) => item.count));
  const dateFormatter = new Intl.DateTimeFormat(lang === "ar" ? "ar-EG" : "en-US", { month: "short", day: "numeric" });

  return (
    <div data-testid="admin-analytics">
      <AdminHeader title={t.adminNavAnalytics} subtitle={t.adminAnalyticsLimit} />
      {error ? <AdminCard><AdminError message={error} onRetry={() => void load()} testId="admin-analytics-error" /></AdminCard> : (
        <>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            <MetricCard label={t.adminMetricVisitors} value={summary.visitors} testId="metric-visitors" />
            <MetricCard label={t.adminMetricUniqueVisitors} value={summary.uniqueVisitors} testId="metric-unique-visitors" />
            <MetricCard label={t.adminMetricRegisteredUsers} value={summary.registeredUsers} testId="metric-registered-users" />
            <MetricCard label={t.adminMetricActiveUsers} value={summary.activeUsersToday} testId="metric-active-users" />
            <MetricCard label={t.adminMetricViewers} value={summary.viewers} testId="metric-viewers" />
            <MetricCard label={t.adminMetricPageViews} value={summary.pageViews} testId="metric-page-views" />
            <MetricCard label={t.adminMetricFeatureViews} value={summary.featureViews} testId="metric-feature-views" />
            <MetricCard label={t.adminMetricEngagement} value={summary.engagementEvents} testId="metric-engagement" />
          </div>

          <AdminCard className="mt-4" testId="admin-analytics-definitions">
            <h2 className="text-sm font-bold text-foreground mb-2">{t.adminDefinitions}</h2>
            <ul className="space-y-1 text-xs text-muted-foreground">
              <li>{t.adminVisitorDefinition}</li>
              <li>{t.adminUniqueDefinition}</li>
              <li>{t.adminRegisteredDefinition}</li>
              <li>{t.adminActiveDefinition}</li>
              <li>{t.adminViewerDefinition}</li>
              <li>{t.adminPageViewDefinition}</li>
              <li><strong>{t.adminNotMeasurable}</strong>: {t.adminTrafficNotMeasurable}</li>
              <li>{t.adminPrivateDataNotice}</li>
            </ul>
          </AdminCard>

          <div className="grid gap-4 md:grid-cols-2 mt-4">
            <AdminCard testId="admin-top-pages">
              <h2 className="text-sm font-bold text-foreground mb-3">{t.adminTopPages}</h2>
              {summary.topPages.length === 0
                ? <AdminEmpty message={t.adminNoAnalytics} />
                : summary.topPages.map((item) => (
                  <div key={item.id} className="flex items-center justify-between gap-2 py-1 text-xs">
                    <span className="truncate text-muted-foreground" dir="auto">{item.id}</span>
                    <span className="font-semibold text-foreground">{item.count}</span>
                  </div>
                ))}
            </AdminCard>
            <AdminCard testId="admin-top-features">
              <h2 className="text-sm font-bold text-foreground mb-3">{t.adminTopFeatures}</h2>
              {summary.topFeatures.length === 0
                ? <AdminEmpty message={t.adminNoAnalytics} />
                : summary.topFeatures.map((item) => (
                  <div key={item.id} className="flex items-center justify-between gap-2 py-1 text-xs">
                    <span className="truncate text-muted-foreground" dir="auto">{item.id}</span>
                    <span className="font-semibold text-foreground">{item.count}</span>
                  </div>
                ))}
            </AdminCard>
          </div>

          <AdminCard className="mt-4" testId="admin-daily-views">
            <h2 className="text-sm font-bold text-foreground mb-3">{t.adminDailyViews}</h2>
            {loading ? <p className="text-xs text-muted-foreground">{t.loading}</p> : (
              <div className="flex h-28 items-end gap-1">
                {summary.dailyViews.map((item) => (
                  <div key={item.date} className="flex flex-1 flex-col items-center gap-1" title={`${item.date}: ${item.count}`}>
                    <div
                      className="w-full rounded-t-md bg-emerald-deep/80"
                      style={{ height: `${Math.max(2, (item.count / maxDaily) * 100)}%` }}
                    />
                    <span className="text-[8px] text-muted-foreground">
                      {dateFormatter.format(new Date(`${item.date}T00:00:00Z`))}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </AdminCard>
        </>
      )}
    </div>
  );
}
