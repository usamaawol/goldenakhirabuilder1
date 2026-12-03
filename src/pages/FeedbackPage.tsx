import { useCallback, useEffect, useState } from "react";
import { useAuth } from "@/contexts/authContext";
import { useLang } from "@/contexts/langContext";
import { feedbackCategoryLabel, feedbackStatusLabel } from "@/lib/adminLabels";
import { FEEDBACK_CATEGORIES, type FeedbackCategory, type FeedbackItem } from "@/lib/adminTypes";
import { AdminValidationError } from "@/lib/adminValidation";
import { trackAnalyticsEvent } from "@/lib/analyticsService";
import { listMyFeedback, submitFeedback } from "@/lib/feedbackService";
import { adminInputClass, AdminCard, AdminEmpty, AdminError, AdminField, AdminHeader } from "@/components/AdminUi";
import { adminErrorMessage } from "@/lib/adminErrors";

export default function FeedbackPage() {
  const { user } = useAuth();
  const { t, dir } = useLang();
  const [category, setCategory] = useState<FeedbackCategory>("suggestion");
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");
  const [items, setItems] = useState<FeedbackItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [formError, setFormError] = useState("");
  const [notice, setNotice] = useState("");

  const load = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    setLoadError(null);
    try {
      setItems(await listMyFeedback(user.uid));
    } catch (loadFailure) {
      setLoadError(adminErrorMessage(t, loadFailure));
    } finally {
      setLoading(false);
    }
  }, [user, t]);

  useEffect(() => { void load(); }, [load]);

  const onSubmit = async () => {
    if (!user) return;
    setSubmitting(true);
    setFormError("");
    setNotice("");
    try {
      await submitFeedback(user.uid, { category, subject, message });
      void trackAnalyticsEvent({ userId: user.uid, eventType: "feedback_submitted", path: "/feedback" });
      setSubject("");
      setMessage("");
      setNotice(t.adminFeedbackSent);
      await load();
    } catch (error) {
      setFormError(error instanceof AdminValidationError ? error.message : adminErrorMessage(t, error, t.adminActionError));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen pb-24 px-4 pt-6 max-w-2xl mx-auto" dir={dir} data-testid="feedback-page">
      <AdminHeader title={t.adminFeedbackTitle} subtitle={t.adminFeedbackHelp} />
      <div className="space-y-4">
        <AdminCard testId="feedback-composer">
          <AdminField label={t.adminFeedbackCategory}>
            <select
              value={category}
              onChange={(event) => setCategory(event.target.value as FeedbackCategory)}
              className={adminInputClass}
              data-testid="feedback-category"
            >
              {FEEDBACK_CATEGORIES.map((item) => (
                <option key={item} value={item}>{feedbackCategoryLabel(t, item)}</option>
              ))}
            </select>
          </AdminField>
          <div className="mt-3">
            <AdminField label={t.adminFeedbackSubject}>
              <input
                value={subject}
                onChange={(event) => setSubject(event.target.value)}
                className={adminInputClass}
                data-testid="feedback-subject"
              />
            </AdminField>
          </div>
          <div className="mt-3">
            <AdminField label={t.adminFeedbackMessage}>
              <textarea
                value={message}
                onChange={(event) => setMessage(event.target.value)}
                rows={5}
                className={adminInputClass}
                data-testid="feedback-message"
              />
            </AdminField>
          </div>
          <button
            type="button"
            disabled={submitting}
            onClick={() => void onSubmit()}
            className="mt-3 w-full rounded-xl bg-primary px-4 py-3 text-sm font-semibold text-primary-foreground disabled:opacity-50"
            data-testid="feedback-submit"
          >
            {submitting ? t.loading : t.adminSubmitFeedback}
          </button>
          {formError && <p role="alert" className="mt-2 text-xs text-destructive">{formError}</p>}
          {notice && <p role="status" className="mt-2 text-xs text-primary">{notice}</p>}
        </AdminCard>

        <AdminCard>
          <h2 className="mb-2 text-sm font-bold text-foreground">{t.adminMyFeedback}</h2>
          {loadError ? <AdminError message={loadError} onRetry={() => void load()} testId="feedback-load-error" /> : (
            loading ? <p className="py-6 text-center text-xs text-muted-foreground">{t.loading}</p> : (
              items.length === 0 ? <AdminEmpty message={t.adminNoFeedback} testId="feedback-empty" /> : (
                <div className="space-y-2" data-testid="feedback-list">
                  {items.map((item) => (
                    <div key={item.id} className="rounded-xl border border-border p-3" data-testid="feedback-item">
                      <div className="flex items-start justify-between gap-2">
                        <p className="text-sm font-semibold text-foreground" dir="auto">{item.subject}</p>
                        <span className="rounded-md bg-secondary px-2 py-0.5 text-[10px] text-muted-foreground">
                          {feedbackStatusLabel(t, item.status)}
                        </span>
                      </div>
                      <p className="mt-1 text-[10px] text-muted-foreground">{feedbackCategoryLabel(t, item.category)}</p>
                      <p className="mt-1 whitespace-pre-wrap text-xs text-muted-foreground" dir="auto">{item.message}</p>
                      {item.adminResponse && (
                        <p className="mt-2 rounded-lg bg-primary/5 p-2 text-xs text-foreground" dir="auto">
                          {t.adminFeedbackResponse}: {item.adminResponse}
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              )
            )
          )}
        </AdminCard>
      </div>
    </div>
  );
}
