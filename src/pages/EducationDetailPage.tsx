import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { useAuth } from "@/contexts/authContext";
import { useLang } from "@/contexts/langContext";
import { getContent } from "@/lib/educationalContentService";
import { contentCategoryLabel, contentTypeLabel } from "@/lib/adminLabels";
import { trackAnalyticsEvent } from "@/lib/analyticsService";
import type { EducationalContent } from "@/lib/adminTypes";
import { AdminCard, AdminEmpty, AdminHeader } from "@/components/AdminUi";

export default function EducationDetailPage() {
  const { contentId } = useParams();
  const { user } = useAuth();
  const { t, dir } = useLang();
  const [item, setItem] = useState<EducationalContent | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    setLoading(true);
    void getContent(contentId ?? "")
      .then((result) => {
        if (!active) return;
        const visible = result?.status === "published" ? result : null;
        setItem(visible);
        if (visible) {
          void trackAnalyticsEvent({
            userId: user?.uid ?? null,
            eventType: "content_view",
            path: `/education/${visible.id}`,
            featureId: "education",
            contentId: visible.id,
          });
        }
      })
      .catch(() => { if (active) setItem(null); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [contentId, user?.uid]);

  return (
    <div className="min-h-screen pb-24 px-4 pt-6 max-w-2xl mx-auto" dir={dir} data-testid="education-detail">
      <Link to="/education" className="mb-4 inline-flex items-center text-xs font-medium text-primary" data-testid="education-back-link">
        {t.educationBack}
      </Link>
      {loading ? (
        <AdminCard><p className="py-8 text-center text-xs text-muted-foreground">{t.loading}</p></AdminCard>
      ) : !item ? (
        <AdminCard><AdminEmpty message={t.educationUnavailable} testId="education-unavailable" /></AdminCard>
      ) : (
        <AdminCard testId="education-article">
          {item.coverImageUrl && (
            <img src={item.coverImageUrl} alt="" className="mb-4 max-h-56 w-full rounded-2xl object-cover" />
          )}
          <p className="text-[10px] text-muted-foreground">
            {contentTypeLabel(t, item.type)} · {contentCategoryLabel(t, item.category)}
          </p>
          <AdminHeader title={item.title} subtitle={item.description} testId="education-article-header" />
          <p className="whitespace-pre-wrap text-sm leading-relaxed text-foreground" dir="auto">{item.content}</p>
          {item.reference && (
            <p className="mt-5 rounded-xl bg-secondary/50 p-3 text-xs text-muted-foreground" dir="auto">
              {t.educationReference}: {item.reference}
            </p>
          )}
          <p className="mt-4 text-[10px] text-muted-foreground">{t.educationNotice}</p>
        </AdminCard>
      )}
    </div>
  );
}
