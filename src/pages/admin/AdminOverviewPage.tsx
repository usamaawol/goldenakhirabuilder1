import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "@/contexts/authContext";
import { useLang } from "@/contexts/langContext";
import {
  listAdminUsers, listAnalyticsEvents, listAnnouncements, listReports,
} from "@/lib/adminDataService";
import { listAllContent } from "@/lib/educationalContentService";
import { listAllFeedback } from "@/lib/feedbackService";
import { adminErrorMessage } from "@/lib/adminErrors";
import { AdminCard, AdminHeader, MetricCard } from "@/components/AdminUi";

type OverviewSource = "users" | "events" | "reports" | "feedback" | "content" | "announcements";

interface OverviewState {
  loading: boolean;
  users: number;
  events: number;
  reports: number;
  feedback: number;
  content: number;
  publishedContent: number;
  announcements: number;
  errors: Partial<Record<OverviewSource, string>>;
}

const emptyState: OverviewState = {
  loading: true,
  users: 0,
  events: 0,
  reports: 0,
  feedback: 0,
  content: 0,
  publishedContent: 0,
  announcements: 0,
  errors: {},
};

export default function AdminOverviewPage() {
  const { userData } = useAuth();
  const { t } = useLang();
  const [state, setState] = useState<OverviewState>(emptyState);

  const load = useCallback(async () => {
    setState((prev) => ({ ...prev, loading: true, errors: {} }));
    const [users, events, reports, feedback, content, announcements] = await Promise.allSettled([
      listAdminUsers(), listAnalyticsEvents(), listReports(), listAllFeedback(),
      listAllContent(), listAnnouncements(),
    ]);

    const errorOf = (result: PromiseSettledResult<unknown>) =>
      result.status === "rejected" ? adminErrorMessage(t, result.reason) : undefined;
    const rows = <T,>(result: PromiseSettledResult<T[]>): T[] =>
      result.status === "fulfilled" ? result.value : [];

    setState({
      loading: false,
      users: rows(users).length,
      events: rows(events).length,
      reports: rows(reports).filter((item) => item.status === "open").length,
      feedback: rows(feedback).filter((item) => item.status === "new").length,
      content: rows(content).length,
      publishedContent: rows(content).filter((item) => item.status === "published").length,
      announcements: rows(announcements).filter((item) => item.status === "published").length,
      errors: {
        ...(users.status === "rejected" ? { users: errorOf(users) } : {}),
        ...(events.status === "rejected" ? { events: errorOf(events) } : {}),
        ...(reports.status === "rejected" ? { reports: errorOf(reports) } : {}),
        ...(feedback.status === "rejected" ? { feedback: errorOf(feedback) } : {}),
        ...(content.status === "rejected" ? { content: errorOf(content) } : {}),
        ...(announcements.status === "rejected" ? { announcements: errorOf(announcements) } : {}),
      },
    });
  }, [t]);

  useEffect(() => { void load(); }, [load]);

  const sourceLabels: Record<OverviewSource, string> = {
    users: t.adminMetricRegisteredUsers,
    events: t.adminMetricPageViews,
    reports: t.adminReports,
    feedback: t.adminNavFeedback,
    content: t.adminNavContent,
    announcements: t.adminPublishedAnnouncements,
  };
  const failedSources = Object.keys(state.errors) as OverviewSource[];
  const metricValue = (source: OverviewSource, value: number) =>
    state.loading ? t.loading : state.errors[source] ? t.adminUnavailable : value;

  return (
    <div data-testid="admin-overview">
      <AdminHeader title={t.adminWelcome} subtitle={t.adminTrustedRoleNotice} testId="admin-overview-header" />
      <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
        <MetricCard label={t.adminMetricRegisteredUsers} value={metricValue("users", state.users)} testId="admin-overview-users" />
        <MetricCard label={t.adminMetricPageViews} value={metricValue("events", state.events)} testId="admin-overview-events" />
        <MetricCard label={t.adminReports} value={metricValue("reports", state.reports)} testId="admin-overview-reports" />
        <MetricCard label={t.adminNavFeedback} value={metricValue("feedback", state.feedback)} testId="admin-overview-feedback" />
        <MetricCard label={t.adminPublished} value={metricValue("content", state.publishedContent)} testId="admin-overview-published" />
        <MetricCard label={t.adminPublishedAnnouncements} value={metricValue("announcements", state.announcements)} testId="admin-overview-announcements" />
      </div>
      {!state.loading && failedSources.length > 0 && (
        <AdminCard className="mt-4" testId="admin-overview-partial-error">
          <p className="text-xs font-semibold text-destructive" role="alert">{t.adminOverviewPartialError}</p>
          <ul className="mt-2 space-y-1">
            {failedSources.map((source) => (
              <li key={source} className="text-[10px] text-muted-foreground">
                <span className="font-medium text-foreground">{sourceLabels[source]}</span>: {state.errors[source]}
              </li>
            ))}
          </ul>
          <button
            type="button"
            onClick={() => void load()}
            className="mt-3 rounded-xl bg-primary px-3 py-1.5 text-[10px] font-medium text-primary-foreground"
            data-testid="admin-overview-retry"
          >
            {t.retry}
          </button>
        </AdminCard>
      )}
      <AdminCard className="mt-4">
        <p className="text-sm font-semibold text-foreground">{t.adminRole}: {userData?.role ?? t.adminUnknown}</p>
        <p className="text-xs text-muted-foreground mt-1">{t.adminPrivateDataNotice}</p>
        <div className="mt-4 grid grid-cols-2 gap-2 md:grid-cols-3">
          {[
            ["admin/analytics", t.adminNavAnalytics],
            ["admin/users", t.adminNavUsers],
            ["admin/feedback", t.adminNavFeedback],
            ["admin/content", t.adminNavContent],
            ["admin/moderation", t.adminNavModeration],
            ["admin/announcements", t.adminNavAnnouncements],
          ].map(([to, label]) => (
            <Link key={to} to={`/${to}`} className="rounded-xl bg-secondary/60 px-3 py-2 text-xs font-medium text-foreground hover:bg-secondary">
              {label}
            </Link>
          ))}
        </div>
      </AdminCard>
    </div>
  );
}
