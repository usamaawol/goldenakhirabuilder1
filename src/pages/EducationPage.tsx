import { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { AlertCircle, BookOpen } from "lucide-react";
import { useLang } from "@/contexts/langContext";
import { listPublishedContent } from "@/lib/educationalContentService";
import { contentCategoryLabel, contentTypeLabel } from "@/lib/adminLabels";
import { adminErrorMessage } from "@/lib/adminErrors";
import {
  CONTENT_CATEGORIES, CONTENT_TYPES,
  type EducationalCategory, type EducationalContent, type EducationalContentType,
} from "@/lib/adminTypes";
import AnnouncementsPanel from "@/components/AnnouncementsPanel";

const inputClass =
  "w-full bg-secondary rounded-2xl px-4 py-3 text-sm text-foreground border border-border focus:outline-none focus:ring-1 focus:ring-primary/30 transition-colors";

export default function EducationPage() {
  const { t, dir } = useLang();
  const [items, setItems] = useState<EducationalContent[]>([]);
  const [search, setSearch] = useState("");
  const [type, setType] = useState<"all" | EducationalContentType>("all");
  const [category, setCategory] = useState<"all" | EducationalCategory>("all");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      setItems(await listPublishedContent());
    } catch (loadError) {
      setError(adminErrorMessage(t, loadError));
    } finally {
      setLoading(false);
    }
  }, [t]);

  useEffect(() => { void load(); }, [load]);

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase();
    return items.filter((item) =>
      (type === "all" || item.type === type) &&
      (category === "all" || item.category === category) &&
      (!query || `${item.title} ${item.description} ${item.content}`.toLowerCase().includes(query)));
  }, [items, search, type, category]);

  return (
    <div className="min-h-screen bg-background pb-24" dir={dir} data-testid="education-page">

      {/* Page header */}
      <div className="bg-emerald-deep dark:bg-card text-white dark:text-foreground px-6 pt-12 pb-16 rounded-b-[3rem] relative overflow-hidden transition-colors">
        <div className="absolute top-0 right-0 w-56 h-56 bg-white/5 dark:bg-primary/5 rounded-full -mr-16 -mt-16 blur-3xl pointer-events-none" />
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className="relative z-10 max-w-3xl mx-auto"
        >
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-white/15 dark:bg-muted flex items-center justify-center">
              <BookOpen size={22} className="text-white dark:text-foreground" />
            </div>
            <div>
              <h1 className="text-xl font-bold">{t.educationTitle}</h1>
              <p className="text-xs text-white/70 dark:text-muted-foreground">{t.educationHelp}</p>
            </div>
          </div>
        </motion.div>
      </div>

      {/* Content */}
      <div className="px-4 -mt-6 relative z-10 max-w-3xl mx-auto space-y-4">

        <AnnouncementsPanel />

        {/* Filters card */}
        <div className="bg-card border border-border rounded-3xl p-5 premium-shadow space-y-4">
          <div className="grid gap-3 md:grid-cols-3">
            <input
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder={t.educationSearch}
              className={inputClass}
              data-testid="education-search"
            />
            <select
              value={type}
              onChange={(event) => setType(event.target.value as "all" | EducationalContentType)}
              className={inputClass}
              data-testid="education-type-filter"
            >
              <option value="all">{t.educationAllTypes}</option>
              {CONTENT_TYPES.map((item) => (
                <option key={item} value={item}>{contentTypeLabel(t, item)}</option>
              ))}
            </select>
            <select
              value={category}
              onChange={(event) => setCategory(event.target.value as "all" | EducationalCategory)}
              className={inputClass}
              data-testid="education-category-filter"
            >
              <option value="all">{t.educationAllCategories}</option>
              {CONTENT_CATEGORIES.map((item) => (
                <option key={item} value={item}>{contentCategoryLabel(t, item)}</option>
              ))}
            </select>
          </div>

          <p className="text-[10px] text-muted-foreground">{t.educationNotice}</p>

          {/* Error state */}
          {error && (
            <div className="text-center py-8" data-testid="education-error">
              <AlertCircle size={24} className="text-destructive mx-auto mb-2" />
              <p className="text-sm text-destructive mb-3">{error}</p>
              <button
                type="button"
                onClick={() => void load()}
                className="rounded-xl bg-primary px-4 py-2 text-xs font-medium text-primary-foreground"
                data-testid="admin-error-retry"
              >
                {t.retry}
              </button>
            </div>
          )}

          {/* Loading state */}
          {!error && loading && (
            <p className="py-8 text-center text-xs text-muted-foreground">{t.loading}</p>
          )}

          {/* Empty state */}
          {!error && !loading && filtered.length === 0 && (
            <div className="text-center py-8 text-muted-foreground" data-testid="education-empty">
              <BookOpen size={24} className="mx-auto mb-2 opacity-40" />
              <p className="text-sm">{t.educationNoContent}</p>
            </div>
          )}

          {/* Content list */}
          {!error && !loading && filtered.length > 0 && (
            <div className="mt-2 grid gap-3 md:grid-cols-2" data-testid="education-list">
              {filtered.map((item, i) => (
                <motion.div
                  key={item.id}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: i * 0.04 }}
                >
                  <Link
                    to={`/education/${item.id}`}
                    className="block rounded-2xl border border-border bg-background p-4 transition-colors hover:border-primary/40 hover:bg-secondary/40"
                    data-testid="education-card"
                  >
                    {item.coverImageUrl && (
                      <img
                        src={item.coverImageUrl}
                        alt=""
                        className="mb-3 max-h-32 w-full rounded-xl object-cover"
                      />
                    )}
                    <p className="text-[10px] text-muted-foreground">
                      {contentTypeLabel(t, item.type)} · {contentCategoryLabel(t, item.category)}
                    </p>
                    <h2 className="mt-1 text-sm font-bold text-foreground" dir="auto">
                      {item.title}
                    </h2>
                    <p className="mt-1 line-clamp-3 text-xs text-muted-foreground" dir="auto">
                      {item.description || item.content}
                    </p>
                    <p className="mt-3 text-[10px] font-semibold text-primary">{t.educationRead}</p>
                  </Link>
                </motion.div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
