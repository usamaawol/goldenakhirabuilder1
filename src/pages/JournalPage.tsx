import { useCallback, useEffect, useMemo, useState, type FormEvent } from "react";
import {
  ArrowLeft, CalendarDays, CheckCircle2, LockKeyhole, LogIn, NotebookPen,
  Pencil, Plus, RefreshCw, Save, Search, Tag, Trash2, XCircle,
} from "lucide-react";
import { useAuth } from "@/contexts/authContext";
import { useLang } from "@/contexts/langContext";
import { JOURNAL_CATEGORIES, JOURNAL_CATEGORY_FILTERS, JOURNAL_CATEGORY_LABEL_KEYS } from "@/lib/journalCatalog";
import {
  filterJournalEntries, getJournalExcerpt, getJournalLocalDateKey, sortJournalEntries, validateJournalInput,
} from "@/lib/journalCalculations";
import { JournalValidationError, isJournalConflictError } from "@/lib/journalErrors";
import {
  createJournalEntry, deleteJournalEntry, getJournalEntries, updateJournalEntry,
} from "@/lib/journalService";
import type { JournalCategory, JournalEntry, JournalFilters, JournalInput } from "@/lib/journalTypes";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";

type TranslationKey = keyof ReturnType<typeof useLang>["t"];
type Mode = "list" | "detail" | "editor";

interface Draft extends JournalInput {
  entryId: string | null;
  expectedRevision: number | null;
}

const EMPTY_FILTERS: JournalFilters = { search: "", category: "all", dateKey: "", sort: "newest" };

function emptyDraft(): Draft {
  return {
    title: "",
    content: "",
    category: null,
    entryDate: getJournalLocalDateKey(),
    entryId: null,
    expectedRevision: null,
  };
}

function draftFromEntry(entry: JournalEntry): Draft {
  return {
    title: entry.title,
    content: entry.content,
    category: entry.category,
    entryDate: entry.entryDate,
    entryId: entry.id,
    expectedRevision: entry.revision,
  };
}

export default function JournalPage() {
  const { user, loading: authLoading, googleAuthLoading, authError, clearAuthError, loginWithGoogle } = useAuth();
  const { t, lang, dir } = useLang();
  const [signingIn, setSigningIn] = useState(false);

  const [entries, setEntries] = useState<JournalEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [mode, setMode] = useState<Mode>("list");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [draft, setDraft] = useState<Draft>(emptyDraft);
  const [filters, setFilters] = useState<JournalFilters>(EMPTY_FILTERS);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [validationError, setValidationError] = useState<string | null>(null);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [conflict, setConflict] = useState(false);
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const [feedback, setFeedback] = useState<TranslationKey | null>(null);

  const label = (key: string): string => t[key as TranslationKey];

  const load = useCallback(async () => {
    if (!user) {
      setEntries([]);
      setLoading(false);
      return;
    }
    setLoading(true);
    setLoadError(false);
    try {
      setEntries(await getJournalEntries(user.uid));
    } catch {
      console.error("Failed to load journal entries");
      setLoadError(true);
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    if (authLoading) return;
    void load();
  }, [authLoading, load]);

  const selected = useMemo(
    () => entries.find((entry) => entry.id === selectedId) ?? null,
    [entries, selectedId],
  );
  const visibleEntries = useMemo(
    () => filterJournalEntries(sortJournalEntries(entries, filters.sort), filters),
    [entries, filters],
  );
  const hasFilters = filters.search.trim() !== "" || filters.category !== "all" || filters.dateKey !== "";

  const formatDate = (value: string | undefined, withTime = false) => {
    if (!value) return "—";
    const date = new Date(withTime ? value : `${value}T12:00:00Z`);
    if (Number.isNaN(date.getTime())) return value;
    return new Intl.DateTimeFormat(lang === "ar" ? "ar-EG" : "en-US", {
      year: "numeric",
      month: "long",
      day: "numeric",
      ...(withTime ? { hour: "2-digit", minute: "2-digit" } : {}),
    }).format(date);
  };

  const openNew = () => {
    setDraft(emptyDraft());
    setSelectedId(null);
    setSaveError(null);
    setValidationError(null);
    setDeleteError(null);
    setConflict(false);
    setFeedback(null);
    setMode("editor");
  };

  const openDetail = (entry: JournalEntry) => {
    setSelectedId(entry.id);
    setDraft(draftFromEntry(entry));
    setConfirmingDelete(false);
    setDeleteError(null);
    setSaveError(null);
    setValidationError(null);
    setFeedback(null);
    setMode("detail");
  };

  const openEdit = (entry: JournalEntry) => {
    setDraft(draftFromEntry(entry));
    setSaveError(null);
    setValidationError(null);
    setDeleteError(null);
    setConflict(false);
    setConfirmingDelete(false);
    setMode("editor");
  };

  const backToList = () => {
    setMode("list");
    setSelectedId(null);
    setConfirmingDelete(false);
    setSaveError(null);
    setValidationError(null);
    setDeleteError(null);
  };

  const handleSave = async (event?: FormEvent) => {
    event?.preventDefault();
    if (!user || saving) return;

    const input: JournalInput = {
      title: draft.title,
      content: draft.content,
      category: draft.category,
      entryDate: draft.entryDate,
    };
    setSaving(true);
    setFeedback(null);
    setConflict(false);
    setValidationError(null);
    setSaveError(null);

    try {
      validateJournalInput(input);
      const saved = draft.entryId && draft.expectedRevision !== null
        ? await updateJournalEntry(user.uid, draft.entryId, input, draft.expectedRevision)
        : await createJournalEntry(user.uid, input);
      await load();
      setSelectedId(saved.id);
      setDraft(draftFromEntry(saved));
      setFeedback("journalSaved");
      setMode("detail");
    } catch (error) {
      if (error instanceof JournalValidationError) {
        setValidationError(
          error.code === "titleRequired" || error.code === "titleTooLong"
            ? t.journalValidationTitle
            : error.code === "contentRequired" || error.code === "contentTooLong"
              ? t.journalValidationContent
              : t.journalValidationDate,
        );
      } else if (isJournalConflictError(error)) {
        setConflict(true);
        setSaveError(t.journalConflictNote);
      } else {
        console.error("Journal save failed");
        setSaveError(t.journalSaveFailed);
      }
    } finally {
      setSaving(false);
    }
  };

  const handleReloadLatest = async () => {
    if (!user || !draft.entryId) return;
    setLoading(true);
    try {
      const latestEntries = await getJournalEntries(user.uid);
      setEntries(latestEntries);
      const latest = latestEntries.find((entry) => entry.id === draft.entryId);
      if (!latest) {
        backToList();
        return;
      }
      setDraft(draftFromEntry(latest));
      setSelectedId(latest.id);
      setConflict(false);
      setSaveError(null);
      setValidationError(null);
      setMode("detail");
    } catch {
      console.error("Failed to reload journal entry");
      setLoadError(true);
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async () => {
    if (!user || !selectedId || deleting) return;
    setDeleting(true);
    setDeleteError(null);
    try {
      await deleteJournalEntry(user.uid, selectedId);
      await load();
      setConfirmingDelete(false);
      setSelectedId(null);
      setFeedback("journalDeleted");
      setMode("list");
    } catch {
      console.error("Journal delete failed");
      setDeleteError(t.journalDeleteFailed);
    } finally {
      setDeleting(false);
    }
  };

  if (authLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center px-4">
        <p className="text-sm text-muted-foreground">{t.loading}</p>
      </div>
    );
  }

  return (
    <div dir={dir} className="min-h-screen pb-28 px-4 pt-6 max-w-2xl mx-auto">
      <header className="flex items-start justify-between gap-3 mb-5">
        <div>
          <p className="text-xs text-muted-foreground mb-1">{t.personalGrowth}</p>
          <h1 className="text-xl font-bold text-foreground flex items-center gap-2">
            <NotebookPen size={22} className="text-primary" /> {t.personalJournal}
          </h1>
          <p className="text-xs text-muted-foreground mt-1">{t.personalJournalDesc}</p>
        </div>
        <div className="w-11 h-11 rounded-2xl gold-gradient-bg text-primary-foreground flex items-center justify-center shrink-0">
          <LockKeyhole size={19} />
        </div>
      </header>

      {!user ? (
        <section className="rounded-3xl border border-primary/20 bg-primary/5 p-6 text-center premium-shadow">
          <LockKeyhole size={28} className="text-primary mx-auto mb-3" />
          <h2 className="text-base font-semibold text-foreground">{t.loginRequired}</h2>
          <p className="text-sm text-muted-foreground leading-relaxed mt-2">{t.journalSignInNote}</p>
          {authError && (
            <p role="alert" className="text-xs text-destructive mt-3">
              {authError}
            </p>
          )}
          <Button
            className="mt-5 emerald-gradient-bg text-primary-foreground"
            disabled={signingIn || Boolean(googleAuthLoading)}
            onClick={async () => {
              clearAuthError?.();
              setSigningIn(true);
              try {
                await loginWithGoogle();
              } catch {
                // AuthContext populates authError for display above
              } finally {
                setSigningIn(false);
              }
            }}
          >
            <LogIn size={16} className="me-2 rtl:rotate-180" />
            {(signingIn || googleAuthLoading)
              ? (lang === "ar" ? "جاري الاتصال..." : "Connecting...")
              : t.journalSignIn}
          </Button>
        </section>
      ) : loadError ? (
        <section className="rounded-3xl border border-destructive/30 bg-destructive/5 p-5">
          <div className="flex items-start gap-3">
            <XCircle size={18} className="text-destructive mt-0.5 shrink-0" />
            <div>
              <p className="text-sm text-foreground">{t.journalLoadFailed}</p>
              <Button size="sm" variant="outline" className="mt-3" onClick={() => void load()}>
                <RefreshCw size={14} className="me-2 rtl:rotate-180" /> {t.retry}
              </Button>
            </div>
          </div>
        </section>
      ) : loading ? (
        <section className="rounded-3xl border border-border bg-card/80 p-6 text-sm text-muted-foreground">
          {t.loading}
        </section>
      ) : mode === "editor" ? (
        <section className="rounded-3xl border border-border bg-card/95 p-5 premium-shadow">
          <button
            type="button"
            onClick={backToList}
            className="text-xs font-medium text-primary flex items-center gap-1 mb-4"
          >
            <ArrowLeft size={14} className="rtl:rotate-180" /> {t.journalBackToList}
          </button>

          <h2 className="text-lg font-bold text-foreground mb-1">
            {draft.entryId ? t.journalEdit : t.journalNewEntry}
          </h2>
          <p className="text-xs text-muted-foreground mb-5">{t.journalPrivateNote}</p>

          <form onSubmit={(event) => void handleSave(event)} className="space-y-5">
            <div>
              <label htmlFor="journal-title" className="block text-xs font-medium text-foreground mb-2">
                {t.journalTitleLabel}
              </label>
              <Input
                id="journal-title"
                value={draft.title}
                onChange={(event) => setDraft((previous) => ({ ...previous, title: event.target.value }))}
                placeholder={t.journalTitlePlaceholder}
                dir="auto"
                disabled={saving}
                className="h-12 rounded-2xl leading-relaxed"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label htmlFor="journal-category" className="block text-xs font-medium text-foreground mb-2">
                  {t.journalCategoryLabel}
                </label>
                <select
                  id="journal-category"
                  value={draft.category ?? ""}
                  onChange={(event) => setDraft((previous) => ({
                    ...previous,
                    category: event.target.value ? event.target.value as JournalCategory : null,
                  }))}
                  disabled={saving}
                  className="h-12 w-full rounded-2xl border border-input bg-background px-3 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <option value="">{t.journalNoCategory}</option>
                  {JOURNAL_CATEGORIES.map((category) => (
                    <option key={category} value={category}>{label(JOURNAL_CATEGORY_LABEL_KEYS[category])}</option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="journal-date" className="block text-xs font-medium text-foreground mb-2">
                  {t.journalDateLabel}
                </label>
                <Input
                  id="journal-date"
                  type="date"
                  value={draft.entryDate}
                  onChange={(event) => setDraft((previous) => ({ ...previous, entryDate: event.target.value }))}
                  disabled={saving}
                  className="h-12 rounded-2xl"
                />
              </div>
            </div>

            <div>
              <label htmlFor="journal-content" className="block text-xs font-medium text-foreground mb-2">
                {t.journalContentLabel}
              </label>
              <Textarea
                id="journal-content"
                value={draft.content}
                onChange={(event) => setDraft((previous) => ({ ...previous, content: event.target.value }))}
                placeholder={t.journalContentPlaceholder}
                dir="auto"
                disabled={saving}
                className="min-h-[320px] rounded-2xl border-primary/15 bg-background/70 p-4 text-base leading-8 focus-visible:ring-ring"
              />
            </div>

            {validationError && (
              <p role="alert" className="text-xs text-destructive">{validationError}</p>
            )}

            {saveError && (
              <div role="alert" className="rounded-2xl border border-destructive/30 bg-destructive/5 p-4">
                <p className="text-xs text-foreground leading-relaxed">{saveError}</p>
                {conflict ? (
                  <Button type="button" size="sm" variant="outline" className="mt-3" onClick={() => void handleReloadLatest()}>
                    <RefreshCw size={14} className="me-2 rtl:rotate-180" /> {t.journalReloadLatest}
                  </Button>
                ) : (
                  <Button type="submit" size="sm" variant="outline" className="mt-3" disabled={saving}>
                    <RefreshCw size={14} className="me-2 rtl:rotate-180" /> {t.retry}
                  </Button>
                )}
              </div>
            )}

            <div className="flex flex-wrap items-center gap-2 pt-1">
              <Button type="submit" disabled={saving} className="emerald-gradient-bg text-primary-foreground">
                <Save size={16} className="me-2 rtl:rotate-180" />
                {saving ? t.journalSaving : t.journalSaveEntry}
              </Button>
              <Button type="button" variant="ghost" onClick={backToList} disabled={saving}>
                {t.journalCancel}
              </Button>
              {saving && <span className="text-xs text-muted-foreground">{t.journalSaving}</span>}
            </div>
          </form>
        </section>
      ) : mode === "detail" && selected ? (
        <section className="rounded-3xl border border-border bg-card/95 p-5 premium-shadow">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-5">
            <button type="button" onClick={backToList} className="text-xs font-medium text-primary flex items-center gap-1">
              <ArrowLeft size={14} className="rtl:rotate-180" /> {t.journalBackToList}
            </button>
            <div className="flex gap-2">
              <Button size="sm" variant="outline" onClick={() => openEdit(selected)}>
                <Pencil size={14} className="me-1 rtl:rotate-180" /> {t.journalEdit}
              </Button>
              <Button size="sm" variant="ghost" className="text-destructive" onClick={() => setConfirmingDelete(true)}>
                <Trash2 size={14} className="me-1 rtl:rotate-180" /> {t.journalDelete}
              </Button>
            </div>
          </div>

          {feedback && (
            <p role="status" className="text-xs text-emerald-soft flex items-center gap-2 mb-4">
              <CheckCircle2 size={14} /> {t[feedback]}
            </p>
          )}

          <h2 dir="auto" className="text-xl font-bold text-foreground leading-relaxed whitespace-pre-wrap break-words">
            {selected.title}
          </h2>

          <div className="flex flex-wrap gap-2 mt-3">
            {selected.category && (
              <span className="inline-flex items-center gap-1 text-[11px] px-2.5 py-1 rounded-full bg-primary/10 text-primary">
                <Tag size={12} /> {label(JOURNAL_CATEGORY_LABEL_KEYS[selected.category])}
              </span>
            )}
            <span className="inline-flex items-center gap-1 text-[11px] px-2.5 py-1 rounded-full bg-secondary text-secondary-foreground">
              <CalendarDays size={12} /> {t.journalEntryDate}: {formatDate(selected.entryDate)}
            </span>
          </div>

          <div className="flex flex-wrap gap-x-5 gap-y-1 text-[11px] text-muted-foreground mt-4 pb-4 border-b border-border">
            <span>{t.journalCreated}: {formatDate(selected.createdAt, true)}</span>
            <span>{t.journalLastEdited}: {formatDate(selected.updatedAt, true)}</span>
          </div>

          <p
            dir="auto"
            className="whitespace-pre-wrap break-words leading-8 text-[15px] text-foreground mt-5"
          >
            {selected.content}
          </p>

          {confirmingDelete && (
            <div className="mt-6 rounded-2xl border border-destructive/30 bg-destructive/5 p-4">
              <p className="text-sm font-semibold text-foreground">{t.journalDeleteConfirmTitle}</p>
              <p className="text-xs text-muted-foreground mt-1">{t.journalDeleteConfirmNote}</p>
              <div className="flex flex-wrap gap-2 mt-3">
                <Button size="sm" variant="destructive" disabled={deleting} onClick={() => void handleDelete()}>
                  <Trash2 size={14} className="me-1 rtl:rotate-180" />
                  {deleting ? t.loading : t.journalConfirmDelete}
                </Button>
                <Button size="sm" variant="ghost" disabled={deleting} onClick={() => setConfirmingDelete(false)}>
                  {t.journalKeepEntry}
                </Button>
              </div>
              {deleteError && (
                <div className="mt-3">
                  <p role="alert" className="text-xs text-destructive">{deleteError}</p>
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={deleting}
                    className="mt-3"
                    onClick={() => void handleDelete()}
                  >
                    <RefreshCw size={14} className="me-2 rtl:rotate-180" /> {t.retry}
                  </Button>
                </div>
              )}
            </div>
          )}
          {!confirmingDelete && deleteError && (
            <div className="mt-6 rounded-2xl border border-destructive/30 bg-destructive/5 p-4">
              <p role="alert" className="text-xs text-destructive">{deleteError}</p>
              <Button size="sm" variant="outline" className="mt-3" onClick={() => setConfirmingDelete(true)}>
                <RefreshCw size={14} className="me-2 rtl:rotate-180" /> {t.retry}
              </Button>
            </div>
          )}
        </section>
      ) : (
        <div className="space-y-5">
          <div className="flex items-center justify-between gap-3">
            <p className="text-xs text-muted-foreground">{t.journalPrivateNote}</p>
            <Button size="sm" className="emerald-gradient-bg text-primary-foreground shrink-0" onClick={openNew}>
              <Plus size={15} className="me-1 rtl:rotate-180" /> {t.journalNewEntry}
            </Button>
          </div>

          {feedback && (
            <p role="status" className="text-xs text-emerald-soft flex items-center gap-2">
              <CheckCircle2 size={14} /> {t[feedback]}
            </p>
          )}

          <section className="rounded-3xl border border-border bg-card/80 p-4 premium-shadow">
            <div className="relative">
              <Search size={16} className="absolute start-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
              <Input
                type="search"
                value={filters.search}
                onChange={(event) => setFilters((previous) => ({ ...previous, search: event.target.value }))}
                placeholder={t.journalSearchPlaceholder}
                aria-label={t.journalSearchPlaceholder}
                className="h-11 rounded-2xl ps-9"
              />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 mt-3">
              <select
                aria-label={t.journalCategoryLabel}
                value={filters.category}
                onChange={(event) => setFilters((previous) => ({
                  ...previous,
                  category: event.target.value as JournalFilters["category"],
                }))}
                className="h-10 w-full rounded-xl border border-input bg-background px-3 text-xs text-foreground"
              >
                {JOURNAL_CATEGORY_FILTERS.map((category) => (
                  <option key={category} value={category}>{label(JOURNAL_CATEGORY_LABEL_KEYS[category])}</option>
                ))}
              </select>
              <Input
                type="date"
                aria-label={t.journalDateLabel}
                value={filters.dateKey}
                onChange={(event) => setFilters((previous) => ({ ...previous, dateKey: event.target.value }))}
                className="h-10 rounded-xl text-xs"
              />
              <select
                aria-label={t.journalSortOldest}
                value={filters.sort}
                onChange={(event) => setFilters((previous) => ({
                  ...previous,
                  sort: event.target.value as JournalFilters["sort"],
                }))}
                className="h-10 w-full rounded-xl border border-input bg-background px-3 text-xs text-foreground"
              >
                <option value="newest">{t.journalSortNewest}</option>
                <option value="oldest">{t.journalSortOldest}</option>
              </select>
            </div>
            {hasFilters && (
              <button
                type="button"
                onClick={() => setFilters(EMPTY_FILTERS)}
                className="text-xs text-primary font-medium mt-3"
              >
                {t.journalClearFilters}
              </button>
            )}
          </section>

          {entries.length === 0 ? (
            <section className="rounded-3xl border border-dashed border-primary/30 bg-card/60 p-8 text-center">
              <NotebookPen size={26} className="text-primary mx-auto mb-3" />
              <p className="text-sm text-muted-foreground leading-relaxed">{t.journalNoEntries}</p>
              <Button size="sm" className="mt-4 emerald-gradient-bg text-primary-foreground" onClick={openNew}>
                <Plus size={14} className="me-1 rtl:rotate-180" /> {t.journalNewEntry}
              </Button>
            </section>
          ) : visibleEntries.length === 0 ? (
            <section className="rounded-3xl border border-border bg-card/80 p-6 text-center">
              <p className="text-sm text-muted-foreground">{t.journalNoMatches}</p>
              {hasFilters && (
                <button type="button" onClick={() => setFilters(EMPTY_FILTERS)} className="text-xs text-primary font-medium mt-3">
                  {t.journalClearFilters}
                </button>
              )}
            </section>
          ) : (
            <div className="space-y-3">
              {visibleEntries.map((entry) => (
                <button
                  key={entry.id}
                  type="button"
                  onClick={() => openDetail(entry)}
                  className={cn(
                    "w-full text-start rounded-2xl border border-border bg-card/90 p-4 premium-shadow",
                    "hover:border-primary/30 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                  )}
                >
                  <div className="flex items-start justify-between gap-3">
                    <h2 dir="auto" className="text-sm font-semibold text-foreground leading-relaxed whitespace-pre-wrap break-words">
                      {entry.title}
                    </h2>
                    <span className="text-[10px] text-muted-foreground shrink-0">{formatDate(entry.entryDate)}</span>
                  </div>
                  <p dir="auto" className="text-xs text-muted-foreground leading-relaxed mt-2 whitespace-pre-wrap break-words">
                    {getJournalExcerpt(entry.content)}
                  </p>
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[10px] text-muted-foreground mt-3">
                    {entry.category && (
                      <span className="px-2 py-0.5 rounded-full bg-primary/10 text-primary">
                        {label(JOURNAL_CATEGORY_LABEL_KEYS[entry.category])}
                      </span>
                    )}
                    <span>{t.journalCreated}: {formatDate(entry.createdAt, true)}</span>
                    <span>{t.journalLastEdited}: {formatDate(entry.updatedAt, true)}</span>
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
