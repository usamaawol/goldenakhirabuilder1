import { useCallback, useEffect, useMemo, useState } from "react";
import { useAuth } from "@/contexts/authContext";
import { useLang } from "@/contexts/langContext";
import {
  listPostsForModeration, listReports, moderateReport, removeReportedPost,
} from "@/lib/adminDataService";
import type { Translations } from "@/contexts/LanguageContext";
import { adminErrorMessage } from "@/lib/adminErrors";
import type { CommunityPost, CommunityReport, CommunityReportReason, CommunityReportStatus } from "@/lib/communityTypes";
import { adminInputClass, AdminCard, AdminEmpty, AdminError, AdminField, AdminHeader } from "@/components/AdminUi";

function reasonLabel(t: Translations, reason: CommunityReportReason): string {
  switch (reason) {
    case "spam": return t.communityReportReasonSpam;
    case "abuse": return t.communityReportReasonAbuse;
    case "inappropriate": return t.communityReportReasonInappropriate;
    case "other": return t.communityReportReasonOther;
  }
}

function statusLabel(t: Translations, status: CommunityReportStatus): string {
  switch (status) {
    case "open": return t.adminNew;
    case "reviewed": return t.adminReview;
    case "dismissed": return t.adminDismiss;
    case "actioned": return t.adminActioned;
  }
}

export default function AdminModerationPage() {
  const { user } = useAuth();
  const { t } = useLang();
  const [reports, setReports] = useState<CommunityReport[]>([]);
  const [posts, setPosts] = useState<CommunityPost[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [resolution, setResolution] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | CommunityReportStatus>("all");
  const [confirmPostId, setConfirmPostId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [actionError, setActionError] = useState("");
  const [notice, setNotice] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [reportRows, postRows] = await Promise.all([listReports(), listPostsForModeration()]);
      setReports(reportRows);
      setPosts(postRows);
      setSelectedId((current) => current && reportRows.some((item) => item.id === current) ? current : reportRows[0]?.id ?? null);
    } catch (loadError) {
      setError(adminErrorMessage(t, loadError));
    } finally {
      setLoading(false);
    }
  }, [t]);

  useEffect(() => { void load(); }, [load]);

  const filtered = useMemo(() =>
    reports.filter((item) => statusFilter === "all" || item.status === statusFilter), [reports, statusFilter]);
  const selected = reports.find((item) => item.id === selectedId) ?? null;
  const linkedPost = posts.find((item) => item.id === selected?.postId) ?? null;

  const decide = async (status: CommunityReportStatus) => {
    if (!selected) return;
    setBusy(true);
    setActionError("");
    setNotice("");
    try {
      await moderateReport(selected.id, status, user?.uid ?? "", resolution);
      setResolution("");
      setNotice(t.adminReportUpdated);
      await load();
    } catch (actionFailure) {
      setActionError(adminErrorMessage(t, actionFailure, t.adminActionError));
    } finally {
      setBusy(false);
    }
  };

  const confirmDelete = async () => {
    if (!confirmPostId || !selected) return;
    setBusy(true);
    setActionError("");
    try {
      await removeReportedPost(user?.uid ?? "", confirmPostId);
      await moderateReport(selected.id, "actioned", user?.uid ?? "", resolution || t.adminDeletePost);
      setConfirmPostId(null);
      setResolution("");
      setNotice(t.adminReportUpdated);
      await load();
    } catch (actionFailure) {
      setActionError(adminErrorMessage(t, actionFailure, t.adminActionError));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div data-testid="admin-moderation">
      <AdminHeader title={t.adminModerationTitle} subtitle={t.adminModerationHelp} />
      <div className="grid gap-4 lg:grid-cols-2">
        <AdminCard>
          <select
            aria-label={t.adminFeedbackStatus}
            value={statusFilter}
            onChange={(event) => setStatusFilter(event.target.value as "all" | CommunityReportStatus)}
            className={adminInputClass}
            data-testid="admin-moderation-status-filter"
          >
            <option value="all">{t.adminChooseStatus}</option>
            <option value="open">{t.adminNew}</option>
            <option value="reviewed">{t.adminReview}</option>
            <option value="dismissed">{t.adminDismiss}</option>
            <option value="actioned">{t.adminActioned}</option>
          </select>
          {error ? <AdminError message={error} onRetry={() => void load()} testId="admin-moderation-error" /> : (
            loading ? <p className="py-8 text-center text-xs text-muted-foreground">{t.loading}</p> : (
              filtered.length === 0 ? <AdminEmpty message={t.adminNoReports} testId="admin-moderation-empty" /> : (
                <div className="mt-3 max-h-[34rem] space-y-2 overflow-y-auto">
                  {filtered.map((report) => (
                    <button
                      type="button"
                      key={report.id}
                      onClick={() => setSelectedId(report.id)}
                      className={`w-full rounded-xl border p-3 text-left ${report.id === selectedId ? "border-primary bg-primary/5" : "border-border"}`}
                      data-testid="admin-report-item"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-semibold text-foreground">{reasonLabel(t, report.reason)}</span>
                        <span className="rounded-md bg-secondary px-2 py-0.5 text-[10px] text-muted-foreground">
                          {statusLabel(t, report.status)}
                        </span>
                      </div>
                      <p className="mt-1 line-clamp-2 text-[11px] text-muted-foreground" dir="auto">{report.details || report.postId}</p>
                    </button>
                  ))}
                </div>
              )
            )
          )}
        </AdminCard>

        <AdminCard>
          {!selected ? <AdminEmpty message={t.adminNoReports} testId="admin-moderation-detail-empty" /> : (
            <div className="space-y-3" data-testid="admin-moderation-detail">
              <p className="text-xs text-muted-foreground">{t.adminReportReason}: {reasonLabel(t, selected.reason)}</p>
              <p className="whitespace-pre-wrap text-xs text-foreground" dir="auto">{selected.details}</p>
              <p className="text-[10px] text-muted-foreground">{t.adminReporter}: {selected.reporterId}</p>
              <div className="rounded-xl bg-secondary/50 p-3">
                <p className="text-[10px] font-medium text-muted-foreground">{t.adminPost}</p>
                <p className="mt-1 whitespace-pre-wrap text-xs text-foreground" dir="auto">
                  {linkedPost?.content ?? t.educationUnavailable}
                </p>
              </div>
              <AdminField label={t.adminResolution}>
                <textarea
                  value={resolution}
                  onChange={(event) => setResolution(event.target.value)}
                  rows={2}
                  className={adminInputClass}
                  data-testid="admin-moderation-resolution"
                />
              </AdminField>
              <div className="flex flex-wrap gap-2">
                {(["reviewed", "dismissed", "actioned"] as const).map((status) => (
                  <button
                    key={status}
                    type="button"
                    disabled={busy}
                    onClick={() => void decide(status)}
                    className="rounded-xl border border-border px-3 py-2 text-xs font-medium text-foreground disabled:opacity-50"
                    data-testid={`admin-report-decision-${status}`}
                  >
                    {statusLabel(t, status)}
                  </button>
                ))}
                {linkedPost && (
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => setConfirmPostId(linkedPost.id)}
                    className="rounded-xl bg-destructive/10 px-3 py-2 text-xs font-medium text-destructive disabled:opacity-50"
                    data-testid="admin-delete-post"
                  >
                    {t.adminDeletePost}
                  </button>
                )}
              </div>
              {notice && <p role="status" className="text-xs text-primary">{notice}</p>}
              {actionError && <p role="alert" className="text-xs text-destructive">{actionError}</p>}
            </div>
          )}
        </AdminCard>
      </div>

      {confirmPostId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4" role="dialog" data-testid="admin-delete-dialog">
          <div className="w-full max-w-sm rounded-3xl bg-card p-5">
            <p className="text-sm font-semibold text-foreground">{t.adminConfirmDeletePost}</p>
            <div className="mt-4 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setConfirmPostId(null)}
                className="rounded-xl bg-secondary px-4 py-2 text-xs font-medium text-foreground"
              >
                {t.back}
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={() => void confirmDelete()}
                className="rounded-xl bg-destructive px-4 py-2 text-xs font-semibold text-destructive-foreground disabled:opacity-50"
                data-testid="admin-confirm-delete"
              >
                {t.adminDeletePost}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
