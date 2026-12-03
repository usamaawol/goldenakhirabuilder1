import { useCallback, useEffect, useState } from "react";
import { useAuth } from "@/contexts/authContext";
import { useLang } from "@/contexts/langContext";
import {
  addInternalNote, listAllFeedback, listInternalNotes, updateAdminResponse, updateFeedbackStatus,
} from "@/lib/feedbackService";
import { feedbackCategoryLabel, feedbackStatusLabel } from "@/lib/adminLabels";
import { adminErrorMessage } from "@/lib/adminErrors";
import {
  FEEDBACK_CATEGORIES, FEEDBACK_STATUSES, type FeedbackCategory, type FeedbackItem,
  type FeedbackInternalNote, type FeedbackStatus,
} from "@/lib/adminTypes";
import { adminInputClass, AdminCard, AdminEmpty, AdminError, AdminField, AdminHeader } from "@/components/AdminUi";

export default function AdminFeedbackPage() {
  const { user } = useAuth();
  const { t } = useLang();
  const [items, setItems] = useState<FeedbackItem[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [notes, setNotes] = useState<FeedbackInternalNote[]>([]);
  const [categoryFilter, setCategoryFilter] = useState<"all" | FeedbackCategory>("all");
  const [statusFilter, setStatusFilter] = useState<"all" | FeedbackStatus>("all");
  const [response, setResponse] = useState("");
  const [note, setNote] = useState("");
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [actionError, setActionError] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const rows = await listAllFeedback();
      setItems(rows);
      setSelectedId((current) => current && rows.some((item) => item.id === current) ? current : rows[0]?.id ?? null);
    } catch (loadError) {
      setError(adminErrorMessage(t, loadError));
    } finally {
      setLoading(false);
    }
  }, [t]);

  useEffect(() => { void load(); }, [load]);

  useEffect(() => {
    if (!selectedId) { setNotes([]); return; }
    let active = true;
    void listInternalNotes(selectedId).then((rows) => { if (active) setNotes(rows); }).catch(() => {});
    return () => { active = false; };
  }, [selectedId]);

  const selected = items.find((item) => item.id === selectedId) ?? null;

  useEffect(() => {
    setResponse(selected?.adminResponse ?? "");
  }, [selected?.adminResponse, selectedId]);

  const filtered = items.filter((item) =>
    (categoryFilter === "all" || item.category === categoryFilter) &&
    (statusFilter === "all" || item.status === statusFilter));

  const runAction = async (action: () => Promise<void>) => {
    setBusy(true);
    setActionError("");
    try {
      await action();
      if (selectedId) {
        try { setNotes(await listInternalNotes(selectedId)); } catch { /* notes stay unchanged */ }
      }
      await load();
      setResponse("");
      setNote("");
    } catch (actionFailure) {
      setActionError(adminErrorMessage(t, actionFailure, t.adminActionError));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div data-testid="admin-feedback">
      <AdminHeader title={t.adminFeedbackTitle} subtitle={t.adminFeedbackHelp} />
      <div className="grid gap-4 lg:grid-cols-2">
        <AdminCard>
          <div className="grid grid-cols-2 gap-2">
            <select
              aria-label={t.adminFeedbackCategory}
              value={categoryFilter}
              onChange={(event) => setCategoryFilter(event.target.value as "all" | FeedbackCategory)}
              className={adminInputClass}
              data-testid="admin-feedback-category-filter"
            >
              <option value="all">{t.educationAllCategories}</option>
              {FEEDBACK_CATEGORIES.map((category) => (
                <option key={category} value={category}>{feedbackCategoryLabel(t, category)}</option>
              ))}
            </select>
            <select
              aria-label={t.adminFeedbackStatus}
              value={statusFilter}
              onChange={(event) => setStatusFilter(event.target.value as "all" | FeedbackStatus)}
              className={adminInputClass}
              data-testid="admin-feedback-status-filter"
            >
              <option value="all">{t.adminChooseStatus}</option>
              {FEEDBACK_STATUSES.map((status) => (
                <option key={status} value={status}>{feedbackStatusLabel(t, status)}</option>
              ))}
            </select>
          </div>
          {error ? <AdminError message={error} onRetry={() => void load()} testId="admin-feedback-error" /> : (
            loading ? <p className="py-8 text-center text-xs text-muted-foreground">{t.loading}</p> : (
              filtered.length === 0 ? <AdminEmpty message={t.adminNoFeedback} testId="admin-feedback-empty" /> : (
                <div className="mt-3 max-h-[32rem] space-y-2 overflow-y-auto">
                  {filtered.map((item) => (
                    <button
                      type="button"
                      key={item.id}
                      onClick={() => { setSelectedId(item.id); setResponse(item.adminResponse ?? ""); }}
                      className={`w-full rounded-xl border p-3 text-left ${item.id === selectedId ? "border-primary bg-primary/5" : "border-border"}`}
                      data-testid="admin-feedback-item"
                    >
                      <p className="text-sm font-semibold text-foreground" dir="auto">{item.subject}</p>
                      <p className="mt-1 text-[10px] text-muted-foreground">
                        {feedbackCategoryLabel(t, item.category)} · {feedbackStatusLabel(t, item.status)}
                      </p>
                    </button>
                  ))}
                </div>
              )
            )
          )}
        </AdminCard>

        <AdminCard>
          {!selected ? <AdminEmpty message={t.adminNoFeedback} testId="admin-feedback-detail-empty" /> : (
            <div className="space-y-3" data-testid="admin-feedback-detail">
              <p className="text-sm font-bold text-foreground" dir="auto">{selected.subject}</p>
              <p className="whitespace-pre-wrap text-xs text-muted-foreground" dir="auto">{selected.message}</p>
              <AdminField label={t.adminFeedbackStatus}>
                <select
                  value={selected.status}
                  disabled={busy}
                  onChange={(event) => {
                    const next = event.target.value as FeedbackStatus;
                    setItems((prev) => prev.map((item) => item.id === selected.id ? { ...item, status: next } : item));
                    void runAction(() => updateFeedbackStatus(selected.id, next));
                  }}
                  className={adminInputClass}
                  data-testid="admin-feedback-status"
                >
                  {FEEDBACK_STATUSES.map((status) => (
                    <option key={status} value={status}>{feedbackStatusLabel(t, status)}</option>
                  ))}
                </select>
              </AdminField>
              <AdminField label={t.adminFeedbackResponse}>
                <textarea
                  value={response}
                  disabled={busy}
                  onChange={(event) => setResponse(event.target.value)}
                  rows={3}
                  className={adminInputClass}
                  data-testid="admin-feedback-response"
                />
              </AdminField>
              <button
                type="button"
                disabled={busy}
                onClick={() => void runAction(() => updateAdminResponse(selected.id, response))}
                className="rounded-xl bg-primary px-4 py-2 text-xs font-semibold text-primary-foreground disabled:opacity-50"
                data-testid="admin-feedback-save-response"
              >
                {t.adminSave}
              </button>
              <div className="border-t border-border pt-3">
                <p className="text-xs font-semibold text-foreground">{t.adminInternalNotes}</p>
                <div className="mt-2 space-y-1">
                  {notes.length === 0
                    ? <p className="text-[10px] text-muted-foreground">{t.adminNoFeedback}</p>
                    : notes.map((item) => (
                      <p key={item.id} className="rounded-lg bg-secondary/60 p-2 text-xs text-foreground" dir="auto" data-testid="admin-internal-note">
                        {item.note}
                      </p>
                    ))}
                </div>
                <AdminField label={t.adminAddNote}>
                  <textarea
                    value={note}
                    disabled={busy}
                    onChange={(event) => setNote(event.target.value)}
                    rows={2}
                    className={`${adminInputClass} mt-1`}
                    data-testid="admin-feedback-note"
                  />
                </AdminField>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => void runAction(() => addInternalNote(selected.id, user?.uid ?? "", note))}
                  className="mt-2 rounded-xl border border-border px-4 py-2 text-xs font-medium text-foreground disabled:opacity-50"
                  data-testid="admin-feedback-add-note"
                >
                  {t.adminAddNote}
                </button>
              </div>
              {actionError && <p role="alert" className="text-xs text-destructive">{actionError}</p>}
            </div>
          )}
        </AdminCard>
      </div>
    </div>
  );
}
