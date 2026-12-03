import { useCallback, useEffect, useState } from "react";
import { useAuth } from "@/contexts/authContext";
import { useLang } from "@/contexts/langContext";
import {
  listAnnouncements, saveAnnouncement, setAnnouncementStatus,
} from "@/lib/adminDataService";
import { contentStatusLabel } from "@/lib/adminLabels";
import { adminErrorMessage } from "@/lib/adminErrors";
import { ANNOUNCEMENT_TYPES, type Announcement, type AnnouncementType, type ContentStatus } from "@/lib/adminTypes";
import { adminInputClass, AdminCard, AdminEmpty, AdminError, AdminField, AdminHeader } from "@/components/AdminUi";

export default function AdminAnnouncementsPage() {
  const { user } = useAuth();
  const { t } = useLang();
  const [items, setItems] = useState<Announcement[]>([]);
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [type, setType] = useState<AnnouncementType>("announcement");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [actionError, setActionError] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      setItems(await listAnnouncements());
    } catch (loadError) {
      setError(adminErrorMessage(t, loadError));
    } finally {
      setLoading(false);
    }
  }, [t]);

  useEffect(() => { void load(); }, [load]);

  const save = async (status: ContentStatus) => {
    setBusy(true);
    setActionError("");
    try {
      await saveAnnouncement(
        user?.uid ?? "",
        { title, body, type, status },
        editingId ?? undefined,
      );
      setTitle("");
      setBody("");
      setEditingId(null);
      await load();
    } catch (actionFailure) {
      setActionError(adminErrorMessage(t, actionFailure, t.adminActionError));
    } finally {
      setBusy(false);
    }
  };

  const changeStatus = async (id: string, status: ContentStatus) => {
    setBusy(true);
    setActionError("");
    try {
      await setAnnouncementStatus(id, status);
      await load();
    } catch (actionFailure) {
      setActionError(adminErrorMessage(t, actionFailure, t.adminActionError));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div data-testid="admin-announcements">
      <AdminHeader title={t.adminAnnouncementsTitle} subtitle={t.adminAnnouncementsHelp} />
      <div className="grid gap-4 lg:grid-cols-2">
        <AdminCard>
          <h2 className="mb-3 text-sm font-bold text-foreground">{t.adminNewAnnouncement}</h2>
          <div className="space-y-3">
            <AdminField label={t.adminAnnouncementType}>
              <select
                value={type}
                onChange={(event) => setType(event.target.value as AnnouncementType)}
                className={adminInputClass}
                data-testid="admin-announcement-type"
              >
                {ANNOUNCEMENT_TYPES.map((item) => (
                  <option key={item} value={item}>
                    {item === "announcement" ? t.adminAnnouncement : t.adminAnnouncementReminder}
                  </option>
                ))}
              </select>
            </AdminField>
            <AdminField label={t.adminAnnouncementTitle}>
              <input
                value={title}
                onChange={(event) => setTitle(event.target.value)}
                className={adminInputClass}
                data-testid="admin-announcement-title"
              />
            </AdminField>
            <AdminField label={t.adminAnnouncementBody}>
              <textarea
                value={body}
                onChange={(event) => setBody(event.target.value)}
                rows={6}
                className={adminInputClass}
                data-testid="admin-announcement-body"
              />
            </AdminField>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                disabled={busy}
                onClick={() => void save("draft")}
                className="rounded-xl border border-border px-4 py-2 text-xs font-medium text-foreground disabled:opacity-50"
                data-testid="admin-announcement-save-draft"
              >
                {t.adminSaveDraft}
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={() => void save("published")}
                className="rounded-xl bg-primary px-4 py-2 text-xs font-semibold text-primary-foreground disabled:opacity-50"
                data-testid="admin-announcement-publish"
              >
                {t.adminPublish}
              </button>
            </div>
            <p className="text-[10px] text-muted-foreground">{t.adminInAppNotice} {t.adminLocalOnly}</p>
            {actionError && <p role="alert" className="text-xs text-destructive">{actionError}</p>}
          </div>
        </AdminCard>

        <AdminCard>
          <h2 className="mb-3 text-sm font-bold text-foreground">{t.adminPublishedAnnouncements}</h2>
          {error ? <AdminError message={error} onRetry={() => void load()} testId="admin-announcements-error" /> : (
            loading ? <p className="py-8 text-center text-xs text-muted-foreground">{t.loading}</p> : (
              items.length === 0 ? <AdminEmpty message={t.adminNoAnnouncements} testId="admin-announcements-empty" /> : (
                <div className="max-h-[30rem] space-y-2 overflow-y-auto">
                  {items.map((item) => (
                    <div key={item.id} className="rounded-xl border border-border p-3" data-testid="admin-announcement-row">
                      <div className="flex items-start justify-between gap-2">
                        <p className="text-sm font-semibold text-foreground" dir="auto">{item.title}</p>
                        <span className="rounded-md bg-secondary px-2 py-0.5 text-[10px] text-muted-foreground">
                          {contentStatusLabel(t, item.status)}
                        </span>
                      </div>
                      <p className="mt-1 whitespace-pre-wrap text-xs text-muted-foreground" dir="auto">{item.body}</p>
                      <div className="mt-2 flex flex-wrap gap-1">
                        {item.status !== "published" && (
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => void changeStatus(item.id, "published")}
                            className="rounded-lg bg-primary/10 px-2 py-1 text-[10px] font-medium text-primary"
                          >
                            {t.adminPublish}
                          </button>
                        )}
                        {item.status === "published" && (
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => void changeStatus(item.id, "draft")}
                            className="rounded-lg bg-secondary px-2 py-1 text-[10px] font-medium text-foreground"
                          >
                            {t.adminUnpublish}
                          </button>
                        )}
                        {item.status !== "archived" && (
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => void changeStatus(item.id, "archived")}
                            className="rounded-lg bg-destructive/10 px-2 py-1 text-[10px] font-medium text-destructive"
                          >
                            {t.adminArchive}
                          </button>
                        )}
                      </div>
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
