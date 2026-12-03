import {
  CalendarDays, Flame, LockKeyhole, RefreshCw, Sparkles,
} from "lucide-react";
import { useLang } from "@/contexts/langContext";
import { getRecentSasActivities } from "@/lib/sasScoring";
import type { SasActivity, SasSummary } from "@/lib/sasTypes";
import { cn } from "@/lib/utils";

interface SasSummaryCardProps {
  summary: SasSummary | null;
  userId?: string | null;
  loading?: boolean;
  error?: boolean;
  compact?: boolean;
  onRetry?: () => void;
}

export default function SasSummaryCard({
  summary,
  userId,
  loading = false,
  error = false,
  compact = false,
  onRetry,
}: SasSummaryCardProps) {
  const { t, lang } = useLang();
  const label = (key: string): string => t[key as keyof typeof t] ?? t.sasActivity;

  const formatDate = (dateKey: string | null): string => {
    if (!dateKey) return "—";
    const date = new Date(`${dateKey}T12:00:00Z`);
    if (Number.isNaN(date.getTime())) return dateKey;
    return new Intl.DateTimeFormat(lang === "ar" ? "ar-EG" : "en-US", {
      year: "numeric", month: "short", day: "numeric",
    }).format(date);
  };

  const recent = summary ? getRecentSasActivities(summary.activities, compact ? 3 : 5) : [];
  const breakdown: Array<{ key: string; points: number }> = summary ? [
    { key: "sasQuranGoalDaily", points: summary.pointsByType["quran-goal"] },
    { key: "sasAzkarMorning", points: summary.pointsByType.azkar },
    { key: "sasDailyChallenge", points: summary.pointsByType["daily-challenge"] },
    { key: "sasInviteFriend", points: summary.pointsByType.invite },
  ] : [];

  if (!userId) {
    return (
      <div className="card-elevated border-primary/15 text-center">
        <LockKeyhole size={22} className="text-primary mx-auto mb-2" />
        <p className="text-sm font-semibold text-foreground">{t.sasDerivedLabel}</p>
        <p className="text-xs text-muted-foreground mt-1">{t.sasGuestNote}</p>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="card-elevated animate-pulse" aria-busy="true">
        <div className="h-4 w-32 bg-secondary rounded mb-3" />
        <div className="h-9 w-20 bg-secondary rounded" />
      </div>
    );
  }

  if (error || !summary) {
    return (
      <div className="card-elevated border-destructive/25">
        <p className="text-sm text-foreground">{t.sasUnavailable}</p>
        {onRetry && (
          <button
            type="button"
            onClick={onRetry}
            className="mt-3 inline-flex items-center gap-1 text-xs font-medium text-primary"
          >
            <RefreshCw size={13} className="rtl:rotate-180" /> {t.retry}
          </button>
        )}
      </div>
    );
  }

  return (
    <section className={cn("card-elevated border-primary/15", compact && "py-4")}>
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-2">
          <div className="w-9 h-9 rounded-xl gold-gradient-bg flex items-center justify-center shrink-0">
            <Sparkles size={18} className="text-primary-foreground" />
          </div>
          <div>
            <p className="text-xs font-semibold text-foreground">{t.sasDerivedLabel}</p>
            <p className="text-[10px] text-muted-foreground">{t.sasPreliminary}</p>
          </div>
        </div>
        <div className="text-end shrink-0">
          <p className="text-2xl font-bold text-primary leading-none">{summary.points}</p>
          <p className="text-[10px] text-muted-foreground mt-1">{t.totalSAS}</p>
        </div>
      </div>

      <div className="grid grid-cols-3 gap-2 mt-4">
        <div className="rounded-xl bg-secondary/50 p-2 text-center">
          <Flame size={13} className="text-primary mx-auto mb-1" />
          <p className="text-sm font-bold text-foreground">{summary.currentStreak}</p>
          <p className="text-[9px] text-muted-foreground">{t.sasCurrentStreak}</p>
        </div>
        <div className="rounded-xl bg-secondary/50 p-2 text-center">
          <CalendarDays size={13} className="text-primary mx-auto mb-1" />
          <p className="text-sm font-bold text-foreground">{summary.activeDays}</p>
          <p className="text-[9px] text-muted-foreground">{t.sasActiveDays}</p>
        </div>
        <div className="rounded-xl bg-secondary/50 p-2 text-center">
          <Sparkles size={13} className="text-primary mx-auto mb-1" />
          <p className="text-sm font-bold text-foreground">{summary.longestStreak}</p>
          <p className="text-[9px] text-muted-foreground">{t.sasLongestStreak}</p>
        </div>
      </div>

      {!compact && (
        <div className="mt-4 pt-4 border-t border-border space-y-3">
          <div className="flex flex-wrap gap-2">
            {breakdown.map((item) => (
              <span key={item.key} className="text-[10px] px-2 py-1 rounded-full bg-primary/10 text-primary">
                {label(item.key)}: {item.points}
              </span>
            ))}
          </div>

          <div>
            <p className="text-xs font-semibold text-foreground mb-2">{t.sasRecentActivity}</p>
            {recent.length === 0 ? (
              <p className="text-[11px] text-muted-foreground">{t.sasNoActivities}</p>
            ) : (
              <ul className="space-y-2">
                {recent.map((activity: SasActivity) => (
                  <li key={activity.id} className="flex items-center justify-between gap-3 text-[11px]">
                    <span className="text-foreground min-w-0 truncate">{label(activity.labelKey)}</span>
                    <span className="text-muted-foreground shrink-0">
                      {formatDate(activity.dateKey)} · +{activity.points}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
