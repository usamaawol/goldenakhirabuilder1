import { useCallback, useEffect, useState } from "react";
import { useAuth } from "@/contexts/authContext";
import { useLang } from "@/contexts/langContext";
import {
  getContent, listAllContent, saveContent, setContentStatus,
} from "@/lib/educationalContentService";
import { contentCategoryLabel, contentStatusLabel, contentTypeLabel } from "@/lib/adminLabels";
import { adminErrorMessage } from "@/lib/adminErrors";
import {
  CONTENT_CATEGORIES, CONTENT_STATUSES, CONTENT_TYPES,
  type ContentStatus, type EducationalCategory, type EducationalContent, type EducationalContentType,
} from "@/lib/adminTypes";
import { adminInputClass, AdminCard, AdminEmpty, AdminError, AdminField, AdminHeader } from "@/components/AdminUi";

interface FormState {
  type: EducationalContentType;
  category: EducationalCategory;
  title: string;
  description: string;
  content: string;
  reference: string;
  coverImageUrl: string;
  status: ContentStatus;
}

const emptyForm: FormState = {
  type: "article",
  category: "general",
  title: "",
  description: "",
  content: "",
  reference: "",
  coverImageUrl: "",
  status: "draft",
};

export default function AdminContentPage() {
  const { user } = useAuth();
  const { t } = useLang();
  const [items, setItems] = useState<EducationalContent[]>([]);
  const [form, setForm] = useState<FormState>(emptyForm);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [showPreview, setShowPreview] = useState(false);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [actionError, setActionError] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      setItems(await listAllContent());
    } catch (loadError) {
      setError(adminErrorMessage(t, loadError));
    } finally {
      setLoading(false);
    }
  }, [t]);

  useEffect(() => { void load(); }, [load]);

  const updateField = <K extends keyof FormState>(key: K, value: FormState[K]) => {
    setForm((prev) => ({ ...prev, [key]: value }));
  };

  const save = async (status: ContentStatus) => {
    setBusy(true);
    setActionError("");
    try {
      const id = await saveContent(
        user?.uid ?? "",
        { ...form, status, coverImageUrl: form.coverImageUrl.trim() || null },
        editingId ?? undefined,
      );
      await load();
      setEditingId(id);
      setForm((prev) => ({ ...prev, status }));
    } catch (actionFailure) {
      setActionError(adminErrorMessage(t, actionFailure, t.adminActionError));
    } finally {
      setBusy(false);
    }
  };

  const beginEdit = async (id: string) => {
    setActionError("");
    try {
      const item = await getContent(id);
      if (!item) return;
      setEditingId(id);
      setForm({
        type: item.type,
        category: item.category,
        title: item.title,
        description: item.description,
        content: item.content,
        reference: item.reference,
        coverImageUrl: item.coverImageUrl ?? "",
        status: item.status,
      });
    } catch (actionFailure) {
      setActionError(adminErrorMessage(t, actionFailure, t.adminActionError));
    }
  };

  const changeStatus = async (id: string, status: ContentStatus) => {
    setBusy(true);
    setActionError("");
    try {
      await setContentStatus(id, status);
      await load();
    } catch (actionFailure) {
      setActionError(adminErrorMessage(t, actionFailure, t.adminActionError));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div data-testid="admin-content">
      <AdminHeader title={t.adminContentTitle} subtitle={t.adminContentHelp} />
      <div className="grid gap-4 lg:grid-cols-2">
        <AdminCard>
          <h2 className="text-sm font-bold text-foreground mb-3">
            {editingId ? t.adminEditContent : t.adminNewContent}
          </h2>
          <div className="space-y-3">
            <div className="grid grid-cols-2 gap-2">
              <AdminField label={t.adminContentType}>
                <select
                  value={form.type}
                  onChange={(event) => updateField("type", event.target.value as EducationalContentType)}
                  className={adminInputClass}
                  data-testid="admin-content-type"
                >
                  {CONTENT_TYPES.map((type) => <option key={type} value={type}>{contentTypeLabel(t, type)}</option>)}
                </select>
              </AdminField>
              <AdminField label={t.adminContentCategory}>
                <select
                  value={form.category}
                  onChange={(event) => updateField("category", event.target.value as EducationalCategory)}
                  className={adminInputClass}
                  data-testid="admin-content-category"
                >
                  {CONTENT_CATEGORIES.map((category) => <option key={category} value={category}>{contentCategoryLabel(t, category)}</option>)}
                </select>
              </AdminField>
            </div>
            <AdminField label={t.adminContentTitleField}>
              <input
                value={form.title}
                onChange={(event) => updateField("title", event.target.value)}
                className={adminInputClass}
                data-testid="admin-content-title"
              />
            </AdminField>
            <AdminField label={t.adminContentDescription}>
              <textarea
                value={form.description}
                onChange={(event) => updateField("description", event.target.value)}
                rows={2}
                className={adminInputClass}
                data-testid="admin-content-description"
              />
            </AdminField>
            <AdminField label={t.adminContentBody}>
              <textarea
                value={form.content}
                onChange={(event) => updateField("content", event.target.value)}
                rows={8}
                className={adminInputClass}
                data-testid="admin-content-body"
              />
            </AdminField>
            <AdminField label={t.adminContentReference}>
              <input
                value={form.reference}
                onChange={(event) => updateField("reference", event.target.value)}
                className={adminInputClass}
                data-testid="admin-content-reference"
              />
            </AdminField>
            <AdminField label={t.adminCoverUrl}>
              <input
                type="url"
                value={form.coverImageUrl}
                onChange={(event) => updateField("coverImageUrl", event.target.value)}
                className={adminInputClass}
                data-testid="admin-content-cover"
              />
            </AdminField>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                disabled={busy}
                onClick={() => void save("draft")}
                className="rounded-xl border border-border px-4 py-2 text-xs font-medium text-foreground disabled:opacity-50"
                data-testid="admin-content-save-draft"
              >
                {t.adminSaveDraft}
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={() => void save("published")}
                className="rounded-xl bg-primary px-4 py-2 text-xs font-semibold text-primary-foreground disabled:opacity-50"
                data-testid="admin-content-publish"
              >
                {t.adminPublish}
              </button>
              <button
                type="button"
                onClick={() => setShowPreview((value) => !value)}
                className="rounded-xl bg-secondary px-4 py-2 text-xs font-medium text-foreground"
                data-testid="admin-content-preview-toggle"
              >
                {t.adminPreview}
              </button>
              {editingId && (
                <button
                  type="button"
                  onClick={() => { setEditingId(null); setForm(emptyForm); }}
                  className="rounded-xl bg-secondary px-4 py-2 text-xs font-medium text-foreground"
                  data-testid="admin-content-reset"
                >
                  {t.back}
                </button>
              )}
            </div>
            {showPreview && (
              <div className="rounded-xl border border-border p-3" data-testid="admin-content-preview">
                {form.coverImageUrl && (
                  <img src={form.coverImageUrl} alt="" className="mb-2 max-h-32 w-full rounded-lg object-cover" />
                )}
                <p className="text-sm font-bold text-foreground">{form.title}</p>
                <p className="text-xs text-muted-foreground">{form.description}</p>
                <p className="mt-2 whitespace-pre-wrap text-xs text-foreground">{form.content}</p>
                {form.reference && <p className="mt-2 text-[10px] text-muted-foreground">{t.educationReference}: {form.reference}</p>}
              </div>
            )}
            {actionError && <p role="alert" className="text-xs text-destructive">{actionError}</p>}
          </div>
        </AdminCard>

        <AdminCard>
          <h2 className="text-sm font-bold text-foreground mb-3">{t.adminContentTitle}</h2>
          {error ? <AdminError message={error} onRetry={() => void load()} testId="admin-content-error" /> : (
            loading ? <p className="py-8 text-center text-xs text-muted-foreground">{t.loading}</p> : (
              items.length === 0 ? <AdminEmpty message={t.educationNoContent} testId="admin-content-empty" /> : (
                <div className="max-h-[36rem] space-y-2 overflow-y-auto">
                  {items.map((item) => (
                    <div key={item.id} className="rounded-xl border border-border p-3" data-testid="admin-content-row">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <p className="truncate text-sm font-semibold text-foreground" dir="auto">{item.title}</p>
                          <p className="text-[10px] text-muted-foreground">
                            {contentStatusLabel(t, item.status)} · {contentTypeLabel(t, item.type)}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => void beginEdit(item.id)}
                          className="rounded-lg bg-secondary px-2 py-1 text-[10px] font-medium text-foreground"
                          data-testid="admin-content-edit"
                        >
                          {t.details}
                        </button>
                      </div>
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
