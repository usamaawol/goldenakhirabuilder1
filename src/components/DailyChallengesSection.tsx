import { useCallback, useEffect, useMemo, useState } from "react";
import {
  ArrowRight, BookOpen, CalendarCheck, CheckCircle2, ChevronDown, Clock,
  GraduationCap, Heart, RefreshCw, Smile, Sparkles, XCircle,
  type LucideIcon,
} from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/contexts/authContext";
import { useLang } from "@/contexts/langContext";
import {
  buildChallengeHistory,
  buildDailyChallengeState,
  getLocalDateKey,
  normalizeCompletions,
} from "@/lib/dailyChallengeCalculations";
import { DAILY_CHALLENGE_BY_ID, DAILY_CHALLENGE_CATEGORIES } from "@/lib/dailyChallengeCatalog";
import { completeDailyChallenge, getDailyChallengeCompletions } from "@/lib/dailyChallengeService";
import { loadDerivedSasSummary } from "@/lib/sasService";
import type { DailyChallengeCategory, DailyChallengeCompletion } from "@/lib/dailyChallengeTypes";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { cn } from "@/lib/utils";

const CATEGORY_ICONS: Record<DailyChallengeCategory, LucideIcon> = {
  quran: BookOpen,
  salah: Clock,
  dhikr: Sparkles,
  dua: Heart,
  learning: GraduationCap,
  character: Smile,
};

const CATEGORY_LABELS: Record<DailyChallengeCategory, string> = {
  quran: "categoryQuran",
  salah: "categorySalah",
  dhikr: "categoryDhikr",
  dua: "categoryDua",
  learning: "categoryLearning",
  character: "categoryCharacter",
};

type Filter = "all" | DailyChallengeCategory;

interface DailyChallengesSectionProps {
  /** Injectable for deterministic tests; production uses the device clock. */
  now?: Date;
}

export default function DailyChallengesSection({ now: fixedNow }: DailyChallengesSectionProps) {
  const { user } = useAuth();
  const { t, lang, dir } = useLang();
  const navigate = useNavigate();

  const [now, setNow] = useState(() => fixedNow ?? new Date());
  const [completions, setCompletions] = useState<DailyChallengeCompletion[]>([]);
  const [loading, setLoading] = useState(Boolean(user));
  const [error, setError] = useState(false);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [savingId, setSavingId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [filter, setFilter] = useState<Filter>("all");

  const dateKey = getLocalDateKey(now);
  const tr = (key?: string): string => (key ? (t as unknown as Record<string, string>)[key] ?? key : "");

  useEffect(() => {
    if (fixedNow) return;
    const interval = window.setInterval(() => {
      const next = new Date();
      setNow((previous) => (getLocalDateKey(previous) === getLocalDateKey(next) ? previous : next));
    }, 60_000);
    return () => window.clearInterval(interval);
  }, [fixedNow]);

  const load = useCallback(async () => {
    if (!user) {
      setCompletions([]);
      setLoading(false);
      setError(false);
      return;
    }
    setLoading(true);
    setError(false);
    try {
      const loaded = await getDailyChallengeCompletions(user.uid);
      setCompletions(normalizeCompletions(loaded));
    } catch (e) {
      console.error("Failed to load daily challenge completions", e);
      setError(true);
    } finally {
      setLoading(false);
    }
  }, [user]);

  // Reload when the device-local day changes at midnight.
  useEffect(() => { void load(); }, [load, dateKey]);

  const state = useMemo(() => buildDailyChallengeState(dateKey, completions), [dateKey, completions]);
  const history = useMemo(() => buildChallengeHistory(completions, 5), [completions]);
  const cards = filter === "all"
    ? state.cards
    : state.cards.filter((card) => card.definition.category === filter);

  const handleComplete = async (challengeId: string) => {
    if (!user || savingId) return;
    setSavingId(challengeId);
    setFeedback(null);
    try {
      const completion = await completeDailyChallenge(user.uid, challengeId, dateKey, fixedNow ?? new Date());
      setCompletions((previous) => normalizeCompletions([completion, ...previous]));
      setFeedback(t.challengeCompletedFeedback);
      void loadDerivedSasSummary(user.uid);
    } catch (e) {
      console.error("Failed to complete daily challenge", e);
      setFeedback(t.challengeLoadFailed);
    } finally {
      setSavingId(null);
    }
  };

  const formatDay = (value: string) => {
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return value;
    return new Intl.DateTimeFormat(lang === "ar" ? "ar-EG" : "en-US", {
      weekday: "long", month: "long", day: "numeric",
    }).format(date);
  };

  const formatMoment = (iso: string, dayKey: string) => {
    const date = new Date(iso);
    const safeDate = Number.isNaN(date.getTime()) ? new Date(`${dayKey}T12:00:00`) : date;
    if (Number.isNaN(safeDate.getTime())) return dayKey;
    return new Intl.DateTimeFormat(lang === "ar" ? "ar-EG" : "en-US", {
      month: "short", day: "numeric", hour: "2-digit", minute: "2-digit",
    }).format(safeDate);
  };

  const statusLabel = (status: (typeof state.cards)[number]["status"]) => {
    if (status === "completed") return t.completedToday;
    if (status === "active") return t.activeChallenge;
    return t.availableChallenges;
  };

  return (
    <section dir={dir} className="mb-8">
      {/* Emerald header section */}
      <div className="rounded-3xl emerald-gradient-bg p-5 mb-4 premium-shadow">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-[10px] font-bold text-ivory/75 uppercase tracking-widest mb-1">{t.islamicEducation}</p>
            <h2 className="text-lg font-bold text-ivory flex items-center gap-2">
              <CalendarCheck size={20} /> {t.todaysChallenges}
            </h2>
            <p className="text-xs text-ivory/75 mt-1">{formatDay(`${dateKey}T12:00:00`)}</p>
          </div>
          <div className="w-10 h-10 rounded-2xl bg-white/15 text-ivory flex items-center justify-center shrink-0">
            <Sparkles size={18} />
          </div>
        </div>
      </div>

      {!user && (
        <div className="rounded-2xl border border-primary/20 bg-primary/5 p-4 mb-4">
          <p className="text-sm text-foreground">{t.signInToSaveChallenges}</p>
          <Button size="sm" variant="outline" className="mt-3" onClick={() => navigate("/profile")}>
            {t.signIn}
          </Button>
        </div>
      )}

      {user && loading && (
        <div className="rounded-2xl border border-border bg-card/80 p-5 text-sm text-muted-foreground">
          {t.loading}
        </div>
      )}

      {user && !loading && error && (
        <div className="rounded-2xl border border-destructive/30 bg-destructive/5 p-4">
          <div className="flex items-start gap-3">
            <XCircle size={18} className="text-destructive mt-0.5 shrink-0" />
            <div>
              <p className="text-sm text-foreground">{t.challengeLoadFailed}</p>
              <Button size="sm" variant="outline" className="mt-3" onClick={() => void load()}>
                <RefreshCw size={14} className="mr-2" /> {t.retry}
              </Button>
            </div>
          </div>
        </div>
      )}

      {(!user || (!loading && !error)) && (
        <>
          <div className="bg-card border border-border rounded-3xl p-4 premium-shadow mb-4">
            <div className="flex items-center justify-between gap-3">
              <p className="text-xs text-muted-foreground">{t.dailyProgress}</p>
              <p className="text-sm font-semibold text-foreground">
                {state.completedCount}/{state.total} {t.completed}
              </p>
            </div>
            <Progress value={state.percentage} className="h-2 my-3" />
            <p className="text-[11px] text-muted-foreground">
              {tr(DAILY_CHALLENGE_BY_ID[state.focusChallengeId]?.titleKey)} · {t.todaysFocus}
            </p>
          </div>

          {feedback && (
            <p role="status" className="text-sm text-emerald-soft mb-3 flex items-center gap-2">
              <CheckCircle2 size={15} /> {feedback}
            </p>
          )}

          <div className="flex flex-wrap gap-2 mb-4">
            <button
              onClick={() => setFilter("all")}
              className={cn(
                "px-3 py-1.5 rounded-xl border text-xs transition-colors",
                filter === "all" ? "emerald-gradient-bg text-primary-foreground border-transparent" : "border-border text-muted-foreground",
              )}
            >
              {t.allCategories}
            </button>
            {DAILY_CHALLENGE_CATEGORIES.map((category) => (
              <button
                key={category}
                onClick={() => setFilter(category)}
                className={cn(
                  "px-3 py-1.5 rounded-xl border text-xs transition-colors",
                  filter === category ? "emerald-gradient-bg text-primary-foreground border-transparent" : "border-border text-muted-foreground",
                )}
              >
                {tr(CATEGORY_LABELS[category])}
              </button>
            ))}
          </div>

          <div className="space-y-3">
            {cards.length === 0 && (
              <p className="text-sm text-muted-foreground rounded-2xl border border-border p-4">
                {t.noSubjectActivity}
              </p>
            )}
            {cards.map((card) => {
              const Icon = CATEGORY_ICONS[card.definition.category];
              const selected = selectedId === card.definition.id;
              const isCompleted = card.status === "completed";
              const routeLabel = tr(card.definition.routeLabelKey);
              const reference = tr(card.definition.referenceKey);

              return (
                <div
                  key={card.definition.id}
                  className={cn(
                    "bg-card border rounded-3xl overflow-hidden transition-colors premium-shadow",
                    isCompleted ? "border-primary/30" : "border-border",
                  )}
                >
                  <button
                    type="button"
                    aria-expanded={selected}
                    onClick={() => setSelectedId(selected ? null : card.definition.id)}
                    className="w-full flex items-start gap-3 text-left p-4"
                  >
                    <div className={cn(
                      "w-10 h-10 rounded-xl flex items-center justify-center shrink-0",
                      isCompleted ? "emerald-gradient-bg text-primary-foreground" : "bg-primary/10 text-primary",
                    )}>
                      <Icon size={18} />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between gap-2">
                        <p className="text-sm font-semibold text-foreground">{tr(card.definition.titleKey)}</p>
                        <ChevronDown size={15} className={cn("text-muted-foreground shrink-0 transition-transform", selected && "rotate-180")} />
                      </div>
                      <p className="text-xs text-muted-foreground mt-1 leading-relaxed">
                        {tr(card.definition.descriptionKey)}
                      </p>
                      <div className="flex flex-wrap gap-2 mt-2">
                        <span className="text-[10px] px-2 py-1 rounded-full bg-secondary text-secondary-foreground">
                          {tr(CATEGORY_LABELS[card.definition.category])}
                        </span>
                        <span className={cn(
                          "text-[10px] px-2 py-1 rounded-full",
                          isCompleted
                            ? "emerald-gradient-bg text-primary-foreground"
                            : card.status === "active"
                              ? "bg-gold-premium/15 text-gold-premium"
                              : "bg-muted text-muted-foreground",
                        )}>
                          {statusLabel(card.status)}
                        </span>
                        {card.isFocus && (
                          <span className="text-[10px] px-2 py-1 rounded-full border border-gold-premium/30 text-gold-premium">
                            {t.todaysFocus}
                          </span>
                        )}
                      </div>
                    </div>
                  </button>

                  {selected && (
                    <div className="border-t border-border px-4 py-3">
                      <div className="rounded-xl border border-gold-premium/20 bg-gold-premium/5 p-3 mb-3">
                        <p className="text-[11px] font-medium text-foreground">
                          {card.definition.evidenceType === "suggested-activity"
                            ? t.evidenceSuggested
                            : card.definition.evidenceType === "hadith"
                              ? t.evidenceHadith
                              : t.evidenceQuran}
                        </p>
                        {reference && (
                          <p className="text-[11px] text-muted-foreground mt-1">{t.referenceLabel}: {reference}</p>
                        )}
                        <p className="text-[10px] text-muted-foreground mt-1">{t.referenceOnlyNote}</p>
                      </div>

                      <div className="flex flex-wrap gap-2">
                        {card.definition.route && (
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => navigate(card.definition.route!)}
                          >
                            {routeLabel} <ArrowRight size={14} className="ml-2 rtl:rotate-180" />
                          </Button>
                        )}
                        {isCompleted ? (
                          <span className="inline-flex items-center gap-2 text-xs text-emerald-soft px-3 py-2">
                            <CheckCircle2 size={15} /> {t.completedToday}
                          </span>
                        ) : user ? (
                          <Button
                            size="sm"
                            className="emerald-gradient-bg text-primary-foreground"
                            disabled={savingId === card.definition.id}
                            onClick={() => void handleComplete(card.definition.id)}
                          >
                            <CheckCircle2 size={15} className="mr-2" />
                            {savingId === card.definition.id ? t.loading : t.markChallengeComplete}
                          </Button>
                        ) : null}
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          <div className="bg-card border border-border rounded-3xl p-4 mt-5 premium-shadow">
            <div className="flex items-center justify-between gap-3 mb-3">
              <p className="text-sm font-medium text-foreground">{t.challengeHistory}</p>
              <button
                onClick={() => navigate("/learning-progress")}
                className="text-xs text-primary font-medium flex items-center gap-1"
              >
                {t.openLearningProgress} <ArrowRight size={13} className="rtl:rotate-180" />
              </button>
            </div>
            {!user ? (
              <p className="text-xs text-muted-foreground">{t.signInToSaveChallenges}</p>
            ) : history.length === 0 ? (
              <p className="text-xs text-muted-foreground">{t.noChallengeHistory}</p>
            ) : (
              <div className="space-y-2">
                {history.map((event) => (
                  <div key={event.id} className="flex items-center justify-between gap-3 rounded-2xl bg-card border border-border p-3">
                    <div className="min-w-0">
                      <p className="text-xs font-medium text-foreground truncate">{tr(event.titleKey)}</p>
                      <p className="text-[10px] text-muted-foreground">{tr(CATEGORY_LABELS[event.category])}</p>
                    </div>
                    <p className="text-[10px] text-muted-foreground shrink-0">
                      {formatMoment(event.completedAt, event.dateKey)}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>

          <p className="text-[11px] text-muted-foreground leading-relaxed text-center mt-4 px-2">
            {t.challengeNeutralNote}
          </p>
        </>
      )}
    </section>
  );
}
