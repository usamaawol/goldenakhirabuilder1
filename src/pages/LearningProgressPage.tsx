import { useCallback, useEffect, useMemo, useState, type ReactNode } from "react";
import { motion } from "framer-motion";
import { Link, useNavigate } from "react-router-dom";
import {
  ArrowRight, Award, BookMarked, BookOpen, Brain, CalendarDays, CheckCircle2,
  ChevronLeft, ChevronRight, Compass, GraduationCap, Heart, History,
  Landmark, RefreshCw, ScrollText, Sparkles, Target, Trophy, XCircle,
} from "lucide-react";
import { useAuth } from "@/contexts/authContext";
import { useLang } from "@/contexts/langContext";
import { useDerivedSas } from "@/hooks/useDerivedSas";
import SasSummaryCard from "@/components/SasSummaryCard";
import { getUserInteractionStats } from "@/lib/analyticsService";
import { QUIZ_CATEGORY_BY_ID, SUBJECT_BY_ID, LESSON_CATALOG } from "@/lib/learningProgressCatalog";
import { buildDashboard, getCompletedLessons, getGoalProgress } from "@/lib/learningProgressCalculations";
import { getLearningGoal, loadProgressSources, saveLearningGoal } from "@/lib/learningProgressService";
import type { ActivityEvent, LearningGoal, ProgressSources } from "@/lib/learningProgressTypes";
import type { QuizAttempt } from "@/lib/islamicQuizTypes";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { cn } from "@/lib/utils";

const SUBJECT_ICONS = {
  "five-pillars": BookMarked,
  aqidah: Compass,
  quran: BookOpen,
  "worship-fiqh": Landmark,
  seerah: ScrollText,
  "manners-character": Heart,
} as const;

const ACTIVITY_ICONS = {
  "five-pillars-completed": BookMarked,
  "lesson-completed": CheckCircle2,
  "quiz-completed": Brain,
  resumed: History,
} as const;

const GOAL_TYPES: { id: LearningGoal["type"]; key: "goalWeeklyLessons" | "goalTotalLessons" | "goalWeeklyQuizzes" }[] = [
  { id: "weekly-lessons", key: "goalWeeklyLessons" },
  { id: "total-lessons", key: "goalTotalLessons" },
  { id: "weekly-quizzes", key: "goalWeeklyQuizzes" },
];

const TARGETS = [1, 3, 5, 10, 20];

type TranslationKey = keyof ReturnType<typeof useLang>["t"];

function Panel({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <section className={cn("rounded-3xl border border-border bg-card/90 backdrop-blur-md p-5 premium-shadow", className)}>
      {children}
    </section>
  );
}

function SectionHeading({ icon: Icon, title, note }: { icon: typeof BookOpen; title: string; note?: string }) {
  return (
    <div className="flex items-center gap-3 mb-4">
      <div className="w-10 h-10 rounded-2xl bg-primary/10 text-primary flex items-center justify-center shrink-0">
        <Icon size={19} />
      </div>
      <div>
        <h2 className="font-semibold text-foreground">{title}</h2>
        {note && <p className="text-xs text-muted-foreground">{note}</p>}
      </div>
    </div>
  );
}

export default function LearningProgressPage() {
  const { user, loading: authLoading } = useAuth();
  const { t, lang, dir } = useLang();
  const navigate = useNavigate();

  const [sources, setSources] = useState<ProgressSources>({});
  const [goal, setGoal] = useState<LearningGoal | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [goalDraft, setGoalDraft] = useState<{ type: LearningGoal["type"]; target: number }>({ type: "weekly-lessons", target: 1 });
  const [goalSaving, setGoalSaving] = useState(false);
  const [goalError, setGoalError] = useState(false);
  const [goalSaved, setGoalSaved] = useState(false);
  const {
    summary: sasSummary,
    loading: sasLoading,
    error: sasError,
    reload: reloadSas,
  } = useDerivedSas(user?.uid);

  const load = useCallback(async () => {
    if (!user) {
      setSources({});
      setGoal(null);
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(false);
    try {
      // loadProgressSources already catches individual source errors internally.
      // getLearningGoal is wrapped separately so a missing goal document (or a
      // permission error on the goals collection) does not kill the whole page.
      const [loadedSources, loadedGoal] = await Promise.all([
        loadProgressSources(user.uid),
        getLearningGoal(user.uid).catch((e) => {
          console.warn("[LearningProgress] Failed to load learning goal:", e);
          return null;
        }),
      ]);
      setSources(loadedSources);
      setGoal(loadedGoal);
      setGoalDraft(loadedGoal?.enabled
        ? { type: loadedGoal.type, target: loadedGoal.target }
        : { type: "weekly-lessons", target: 1 });
    } catch (e) {
      console.error("Failed to load learning progress dashboard", e);
      setError(true);
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => { void load(); }, [load]);

  const dashboard = useMemo(() => buildDashboard(sources, goal), [sources, goal]);
  const goalProgress = useMemo(
    () => goal?.enabled
      ? getGoalProgress(goal, getCompletedLessons(sources), sources.attempts, Date.now())
      : null,
    [goal, sources],
  );

  const formatDate = (iso?: string) => {
    if (!iso) return t.noActivityRecorded;
    const date = new Date(iso);
    if (Number.isNaN(date.getTime())) return t.noActivityRecorded;
    return new Intl.DateTimeFormat(lang === "ar" ? "ar-EG" : "en-US", {
      dateStyle: "medium",
      timeStyle: "short",
    }).format(date);
  };

  const persistGoal = async (enabled: boolean) => {
    if (!user) return;
    setGoalSaving(true);
    setGoalError(false);
    setGoalSaved(false);
    const next: LearningGoal = {
      userId: user.uid,
      type: goalDraft.type,
      target: Math.max(1, Math.min(100, Math.floor(goalDraft.target) || 1)),
      enabled,
    };
    try {
      await saveLearningGoal(user.uid, next);
      setGoal(next);
      setGoalSaved(true);
    } catch (e) {
      console.error("Failed to save learning goal", e);
      setGoalError(true);
    } finally {
      setGoalSaving(false);
    }
  };

  const attemptCategory = (attempt: QuizAttempt) => {
    const category = QUIZ_CATEGORY_BY_ID[attempt.category || ""] as { en: string; ar: string } | undefined;
    if (category) return lang === "ar" ? category.ar : category.en;
    return lang === "ar" ? "اختبار مختلط" : "Mixed quiz";
  };

  const activityLabel = (type: ActivityEvent["type"]) => {
    if (type === "five-pillars-completed") return t.historyFivePillarsCompleted;
    if (type === "lesson-completed") return t.historyLessonCompleted;
    if (type === "quiz-completed") return t.historyQuizCompleted;
    return t.historyResumed;
  };

  const interactionStats = useMemo(() => getUserInteractionStats(user?.uid), [user?.uid]);
  const dailyTasksFinished = useMemo(
    () => sasSummary?.activities.filter((a) => a.type === "daily-challenge").length ?? 0,
    [sasSummary],
  );
  const totalSasPoints = sasSummary?.points ?? 0;

  const activityChartDays = useMemo(() => {
    const days: Array<{
      key: string;
      label: string;
      interactions: number;
      sas: number;
      dailyTasks: number;
    }> = [];
    const now = new Date();
    const dayFormatter = new Intl.DateTimeFormat(lang === "ar" ? "ar-EG" : "en-US", { weekday: "short" });
    for (let offset = 6; offset >= 0; offset--) {
      const d = new Date(now);
      d.setDate(now.getDate() - offset);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
      const dayActivities = sasSummary?.activities.filter((a) => a.dateKey === key) ?? [];
      days.push({
        key,
        label: dayFormatter.format(d),
        interactions: interactionStats.dailyCounts[key] ?? 0,
        sas: dayActivities.reduce((sum, a) => sum + a.points, 0),
        dailyTasks: dayActivities.filter((a) => a.type === "daily-challenge").length,
      });
    }
    return days;
  }, [interactionStats.dailyCounts, sasSummary, lang]);

  const maxChartValue = useMemo(
    () =>
      Math.max(
        1,
        ...activityChartDays.flatMap((d) => [d.interactions, d.sas, d.dailyTasks]),
      ),
    [activityChartDays],
  );

  const ContinueIcon = dir === "rtl" ? ChevronLeft : ChevronRight;
  const availableLessons = LESSON_CATALOG.length;

  return (
    <div className="min-h-screen pb-28 px-4 pt-6 max-w-5xl mx-auto" dir={dir}>
      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="mb-5">
        <button onClick={() => navigate(-1)} className="flex items-center gap-2 text-muted-foreground hover:text-foreground mb-4">
          {dir === "rtl" ? <ChevronRight size={18} /> : <ChevronLeft size={18} />}
          <span className="text-sm">{t.back}</span>
        </button>
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-xs text-muted-foreground mb-1">{t.islamicEducation}</p>
            <h1 className="text-2xl sm:text-3xl font-bold text-foreground">{t.learningDashboard}</h1>
            <p className="text-sm text-muted-foreground mt-1">{t.learningDashboardDesc}</p>
          </div>
          <div className="w-12 h-12 rounded-2xl emerald-gradient-bg flex items-center justify-center text-primary-foreground shrink-0">
            <GraduationCap size={24} />
          </div>
        </div>
        <div className="flex flex-wrap gap-2 mt-4">
          <Button variant="outline" size="sm" onClick={() => navigate("/islamic-learning")}>
            <BookOpen size={15} className="mr-2" /> {t.structuredLearning}
          </Button>
          <Button variant="outline" size="sm" onClick={() => navigate("/five-pillars")}>
            <BookMarked size={15} className="mr-2" /> {t.fivePillars}
          </Button>
          <Button variant="outline" size="sm" onClick={() => navigate("/islamic-quizzes")}>
            <Brain size={15} className="mr-2" /> {t.islamicQuizzes}
          </Button>
        </div>
      </motion.div>

      {/* Guests are never shown personal zeros; only available content. */}
      {!user && !authLoading && (
        <Panel className="mb-5 border-primary/20 bg-primary/5">
          <p className="font-medium text-foreground">{t.signInToViewProgress}</p>
          <p className="text-sm text-muted-foreground mt-1">
            {t.totalLessons}: {availableLessons}. {t.availableLessonsNote}
          </p>
          <Button className="mt-3 emerald-gradient-bg text-primary-foreground" size="sm" onClick={() => navigate("/profile")}>
            {t.signIn}
          </Button>
        </Panel>
      )}

      {(authLoading || loading) && user && (
        <Panel className="text-center text-sm text-muted-foreground">{t.loading}</Panel>
      )}

      {error && user && (
        <Panel className="mb-5">
          <div className="flex items-start gap-3">
            <XCircle size={19} className="text-destructive mt-0.5 shrink-0" />
            <div>
              <p className="text-sm text-foreground">{t.loadFailed}</p>
              <Button variant="outline" size="sm" className="mt-3" onClick={() => void load()}>
                <RefreshCw size={14} className="mr-2" /> {t.retry}
              </Button>
            </div>
          </div>
        </Panel>
      )}

      {user && !loading && !error && (
        <>
          {/* Activity-based SAS breakdown & recent eligible activity */}
          <div className="mb-5">
            <SasSummaryCard
              summary={sasSummary}
              userId={user?.uid}
              loading={sasLoading}
              error={sasError}
              onRetry={() => void reloadSas()}
            />
          </div>

          {/* User Activity Analytics: App Interactions, Total SAS, Daily Tasks Finished */}
          <Panel className="mb-5">
            <SectionHeading
              icon={Trophy}
              title={lang === "ar" ? "إحصائيات نشاطك في التطبيق" : "Your App Activity Analytics"}
              note={lang === "ar" ? "ملخص تفاعلك ونقاط SAS والمهام اليومية المنجزة" : "Summary of your app interactions, SAS points, and finished daily tasks"}
            />
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3" data-testid="user-activity-analytics">
              <div className="rounded-2xl border border-border bg-background/40 p-4">
                <p className="text-xs text-muted-foreground">
                  {lang === "ar" ? "مرات التفاعل مع التطبيق" : "App Interactions"}
                </p>
                <p className="text-2xl font-bold text-foreground mt-1 tabular-nums">
                  {interactionStats.total}
                </p>
              </div>
              <div className="rounded-2xl border border-gold-premium/30 bg-gold-premium/5 p-4">
                <p className="text-xs text-muted-foreground">
                  {lang === "ar" ? "إجمالي نقاط SAS" : "Total SAS Points"}
                </p>
                <p className="text-2xl font-bold text-gold-premium mt-1 tabular-nums">
                  {totalSasPoints}
                </p>
              </div>
              <div className="rounded-2xl border border-border bg-background/40 p-4">
                <p className="text-xs text-muted-foreground">
                  {lang === "ar" ? "المهام اليومية المنجزة" : "Daily Tasks Finished"}
                </p>
                <p className="text-2xl font-bold text-emerald-deep dark:text-primary mt-1 tabular-nums">
                  {dailyTasksFinished}
                </p>
              </div>
            </div>

            {/* 7-Day Activity Graph */}
            <div
              data-testid="user-activity-graph"
              className="mt-4 rounded-2xl border border-border bg-background/40 p-4"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                <p className="text-xs font-semibold text-foreground">
                  {lang === "ar" ? "النشاط خلال آخر 7 أيام" : "Last 7 Days Activity"}
                </p>
                <div className="flex flex-wrap items-center gap-3 text-[11px] text-muted-foreground">
                  <span className="inline-flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-sm bg-emerald-deep dark:bg-primary" />
                    {lang === "ar" ? "التفاعلات" : "Interactions"}
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-sm bg-gold-premium" />
                    {lang === "ar" ? "نقاط SAS" : "SAS"}
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-sm bg-emerald-500" />
                    {lang === "ar" ? "المهام اليومية" : "Daily Tasks"}
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-7 gap-2 items-end h-32 pt-4">
                {activityChartDays.map((day) => {
                  const interH = Math.max(day.interactions > 0 ? 12 : 4, Math.round((day.interactions / maxChartValue) * 100));
                  const sasH = Math.max(day.sas > 0 ? 12 : 4, Math.round((day.sas / maxChartValue) * 100));
                  const taskH = Math.max(day.dailyTasks > 0 ? 12 : 4, Math.round((day.dailyTasks / maxChartValue) * 100));
                  return (
                    <div key={day.key} className="flex flex-col items-center gap-1.5 h-full justify-end">
                      <div className="flex items-end justify-center gap-1 w-full h-24">
                        <div
                          title={`${lang === "ar" ? "التفاعلات" : "Interactions"}: ${day.interactions}`}
                          style={{ height: `${interH}%` }}
                          className="w-2 sm:w-2.5 rounded-t bg-emerald-deep dark:bg-primary transition-all"
                        />
                        <div
                          title={`SAS: ${day.sas}`}
                          style={{ height: `${sasH}%` }}
                          className="w-2 sm:w-2.5 rounded-t bg-gold-premium transition-all"
                        />
                        <div
                          title={`${lang === "ar" ? "المهام اليومية" : "Daily Tasks"}: ${day.dailyTasks}`}
                          style={{ height: `${taskH}%` }}
                          className="w-2 sm:w-2.5 rounded-t bg-emerald-500 transition-all"
                        />
                      </div>
                      <span className="text-[10px] text-muted-foreground font-medium truncate max-w-full">
                        {day.label}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          </Panel>

          {/* 1. Learning overview */}
          <Panel className="mb-5">
            <SectionHeading icon={Sparkles} title={t.overview} />
            <div className="grid sm:grid-cols-2 gap-4">
              <div className="rounded-2xl border border-border bg-background/40 p-4">
                <p className="text-xs text-muted-foreground">{t.lessonCompletionLabel}</p>
                <p className="text-2xl font-bold text-foreground mt-1">
                  {dashboard.overview.completedLessons}
                  <span className="text-base font-medium text-muted-foreground"> / {dashboard.overview.totalLessons}</span>
                </p>
                <Progress value={dashboard.overview.lessonCompletionPercentage} className="h-2 my-3" />
                <div className="flex justify-between text-xs text-muted-foreground">
                  <span>{t.completedLessons}</span>
                  <span>{dashboard.overview.lessonCompletionPercentage}% · {dashboard.overview.remainingLessons} {t.remaining}</span>
                </div>
              </div>
              <div className="rounded-2xl border border-border bg-background/40 p-4">
                <p className="text-xs text-muted-foreground">{t.quizResultsLabel}</p>
                <p className="text-2xl font-bold text-foreground mt-1">
                  {dashboard.overview.totalQuizAttempts > 0 ? `${dashboard.overview.averageQuizPercentage}%` : "—"}
                </p>
                <p className="text-xs text-muted-foreground mt-1">
                  {dashboard.overview.totalQuizAttempts > 0 ? t.averageQuizScore : t.noQuizAttempts}
                </p>
                <p className="text-sm font-medium text-foreground mt-3">{dashboard.overview.totalQuizAttempts} {t.quizAttempts}</p>
                <p className="text-xs text-muted-foreground mt-2">{t.masteryDisclaimer}</p>
              </div>
            </div>
            <div className="flex items-center gap-2 mt-4 text-xs text-muted-foreground">
              <CalendarDays size={14} />
              <span>{t.lastActivity}: {formatDate(dashboard.overview.lastActivityAt)}</span>
            </div>
            <p className="text-[11px] text-muted-foreground mt-2">{t.lessonAndQuizSeparate}</p>
          </Panel>

          {/* 2. Subject progress */}
          <Panel className="mb-5">
            <SectionHeading icon={Landmark} title={t.subjectProgress} />
            <div className="space-y-3">
              {dashboard.subjects.map((subject) => {
                const definition = SUBJECT_BY_ID[subject.subjectId];
                const Icon = SUBJECT_ICONS[subject.subjectId];
                const label = lang === "ar" ? definition.shortTitleAr : definition.shortTitle;
                return (
                  <div key={subject.subjectId} className="rounded-2xl border border-border bg-background/40 p-4">
                    <div className="flex items-start gap-3">
                      <div className="w-9 h-9 rounded-xl bg-primary/10 text-primary flex items-center justify-center shrink-0">
                        <Icon size={17} />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between gap-3">
                          <p className="text-sm font-medium text-foreground">{label}</p>
                          <span className="text-xs text-muted-foreground whitespace-nowrap">
                            {subject.completedLessons}/{subject.totalLessons} {t.lessons}
                          </span>
                        </div>
                        <Progress value={subject.percentage} className="h-1.5 my-2" />
                        {subject.hasActivity ? (
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <p className="text-xs text-muted-foreground">
                              {subject.quizAttempts > 0
                                ? `${subject.quizAttempts} ${t.quizAttempts} · ${t.averageQuizScore}: ${subject.averageQuizPercentage}%`
                                : t.noQuizAttempts}
                            </p>
                            <Link
                              to={`/islamic-quizzes?mode=category&category=${definition.quizCategory}`}
                              className="text-xs text-primary font-medium hover:underline"
                            >
                              {t.reviewCategory}
                            </Link>
                          </div>
                        ) : (
                          <p className="text-xs text-muted-foreground">{t.noSubjectActivity}</p>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </Panel>

          {/* 3. Continue learning */}
          <Panel className="mb-5">
            <SectionHeading icon={ArrowRight} title={t.continueSection} />
            <div className="grid sm:grid-cols-2 gap-3 mb-4">
              <div className="rounded-2xl border border-border bg-background/40 p-4">
                <p className="text-xs text-muted-foreground">{t.lastOpened}</p>
                <p className="text-sm font-medium text-foreground mt-1">
                  {dashboard.continue.lastOpened
                    ? (lang === "ar" ? dashboard.continue.lastOpened.titleAr || dashboard.continue.lastOpened.title : dashboard.continue.lastOpened.title)
                    : t.noActivityRecorded}
                </p>
              </div>
              <div className="rounded-2xl border border-border bg-background/40 p-4">
                <p className="text-xs text-muted-foreground">{t.incompleteLessons}</p>
                <p className="text-sm font-medium text-foreground mt-1">{dashboard.continue.incompleteCount}</p>
              </div>
            </div>
            {dashboard.continue.nextLesson ? (
              <div className="rounded-2xl border border-primary/20 bg-primary/5 p-4">
                <p className="text-xs text-muted-foreground">
                  {dashboard.continue.reason === "last-opened"
                    ? t.continueFromLast
                    : dashboard.continue.reason === "next-in-sequence"
                      ? t.continueNextInSequence
                      : t.continueFirstIncomplete}
                </p>
                <p className="font-medium text-foreground mt-1">
                  {lang === "ar" && dashboard.continue.nextLesson.titleAr
                    ? dashboard.continue.nextLesson.titleAr
                    : dashboard.continue.nextLesson.title}
                </p>
                <Button
                  className="mt-3 emerald-gradient-bg text-primary-foreground"
                  size="sm"
                  onClick={() => navigate(dashboard.continue.nextLesson!.route)}
                >
                  {t.continueButton} <ContinueIcon size={15} className="ml-2" />
                </Button>
              </div>
            ) : (
              <p className="text-sm text-muted-foreground">{t.allLessonsComplete}</p>
            )}
          </Panel>

          {/* 4. Quiz performance */}
          <Panel className="mb-5">
            <SectionHeading icon={Trophy} title={t.quizPerformance} note={t.masteryDisclaimer} />
            {dashboard.quizPerformance.totalAttempts === 0 ? (
              <p className="text-sm text-muted-foreground">{t.noQuizAttempts}</p>
            ) : (
              <>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 mb-5">
                  <div className="rounded-2xl bg-primary/5 p-3">
                    <p className="text-xs text-muted-foreground">{t.quizAttempts}</p>
                    <p className="text-xl font-bold text-foreground">{dashboard.quizPerformance.totalAttempts}</p>
                  </div>
                  <div className="rounded-2xl bg-primary/5 p-3">
                    <p className="text-xs text-muted-foreground">{t.averageQuizScore}</p>
                    <p className="text-xl font-bold text-foreground">{dashboard.quizPerformance.averagePercentage}%</p>
                  </div>
                  <div className="rounded-2xl bg-primary/5 p-3">
                    <p className="text-xs text-muted-foreground">{t.bestAttempt}</p>
                    <p className="text-xl font-bold text-foreground">{dashboard.quizPerformance.bestAttempt?.percentage ?? 0}%</p>
                  </div>
                </div>

                <div className="grid sm:grid-cols-2 gap-5 mb-5">
                  {(["byCategory", "byDifficulty"] as const).map((groupKey) => {
                    const groups = dashboard.quizPerformance[groupKey];
                    return (
                      <div key={groupKey}>
                        <p className="text-xs font-medium text-foreground mb-2">
                          {groupKey === "byCategory" ? t.byCategory : t.byDifficulty}
                        </p>
                        {groups.length === 0 ? (
                          <p className="text-xs text-muted-foreground">{t.noQuizAttempts}</p>
                        ) : (
                          <div className="space-y-2">
                            {groups.map((group) => {
                              const category = QUIZ_CATEGORY_BY_ID[group.key] as { en: string; ar: string } | undefined;
                              const label = groupKey === "byCategory"
                                ? (lang === "ar" ? category?.ar || group.label : category?.en || group.label)
                                : (group.key === "beginner" ? t.beginner : group.key === "intermediate" ? t.intermediate : t.advanced);
                              const href = groupKey === "byCategory"
                                ? `/islamic-quizzes?mode=category&category=${encodeURIComponent(group.key)}`
                                : `/islamic-quizzes?mode=difficulty&difficulty=${encodeURIComponent(group.key)}`;
                              return (
                                <Link key={group.key} to={href} className="block rounded-xl border border-border p-3 hover:border-primary/30">
                                  <div className="flex justify-between gap-2 text-xs">
                                    <span className="text-foreground font-medium">{label}</span>
                                    <span className="text-muted-foreground">{group.attempts} · {group.averagePercentage}%</span>
                                  </div>
                                  <Progress value={group.averagePercentage} className="h-1.5 mt-2" />
                                </Link>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>

                {dashboard.quizPerformance.ungroupedAttempts > 0 && (
                  <p className="text-xs text-muted-foreground mb-3">{t.mixedAttempts}</p>
                )}

                <div>
                  <p className="text-xs font-medium text-foreground mb-2">{t.recentAttempts}</p>
                  <div className="space-y-2">
                    {dashboard.quizPerformance.recentAttempts.map((attempt) => (
                      <div key={attempt.id || `${attempt.completedAt}-${attempt.questionIds.join("-")}`} className="flex items-center justify-between gap-3 rounded-xl border border-border p-3">
                        <div className="min-w-0">
                          <p className="text-sm text-foreground truncate">{attemptCategory(attempt)}</p>
                          <p className="text-xs text-muted-foreground">{formatDate(attempt.completedAt)}</p>
                        </div>
                        <div className="text-right shrink-0">
                          <p className="text-sm font-semibold text-foreground">{attempt.percentage}%</p>
                          <p className="text-xs text-muted-foreground">{attempt.score}/{attempt.total}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </>
            )}
          </Panel>

          {/* 5. Learning history */}
          <Panel className="mb-5">
            <SectionHeading icon={History} title={t.learningHistory} />
            {dashboard.history.length === 0 ? (
              <p className="text-sm text-muted-foreground">{t.noHistory}</p>
            ) : (
              <div className="space-y-2">
                {dashboard.history.slice(0, 12).map((event) => {
                  const Icon = ACTIVITY_ICONS[event.type];
                  return (
                    <button
                      key={event.id}
                      onClick={() => event.route && navigate(event.route)}
                      className="w-full flex items-center gap-3 text-left rounded-2xl border border-border bg-background/40 p-3 hover:border-primary/30"
                    >
                      <div className="w-9 h-9 rounded-xl bg-primary/10 text-primary flex items-center justify-center shrink-0">
                        <Icon size={16} />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium text-foreground">{activityLabel(event.type)}</p>
                        <p className="text-xs text-muted-foreground truncate">
                          {lang === "ar" && event.titleAr ? event.titleAr : event.title}
                        </p>
                        <p className="text-[11px] text-muted-foreground">{formatDate(event.timestamp)}</p>
                      </div>
                      {event.total ? (
                        <span className="text-xs font-medium text-emerald-soft shrink-0">
                          {event.score}/{event.total} · {event.percentage}%
                        </span>
                      ) : null}
                    </button>
                  );
                })}
              </div>
            )}
          </Panel>

          {/* 6. Goals and achievements */}
          <Panel className="mb-5">
            <SectionHeading icon={Target} title={t.goalsAchievements} note={t.goalNeutralNote} />
            <div className="grid lg:grid-cols-2 gap-5">
              <div className="rounded-2xl border border-border bg-background/40 p-4">
                <p className="text-sm font-medium text-foreground mb-3">{t.learningGoals}</p>
                <div className="flex flex-wrap gap-2 mb-3">
                  <button
                    onClick={() => { setGoalDraft((d) => ({ ...d })); void persistGoal(false); }}
                    disabled={goalSaving}
                    className={cn("px-3 py-2 rounded-xl border text-xs", goal && !goal.enabled ? "border-primary bg-primary/5 text-foreground" : "border-border text-muted-foreground")}
                  >
                    {t.goalOff}
                  </button>
                  {GOAL_TYPES.map((option) => (
                    <button
                      key={option.id}
                      onClick={() => { setGoalDraft({ type: option.id, target: goalDraft.target }); setGoalSaved(false); }}
                      className={cn("px-3 py-2 rounded-xl border text-xs", goalDraft.type === option.id && goal?.enabled ? "border-primary bg-primary/5 text-foreground" : "border-border text-muted-foreground")}
                    >
                      {t[option.key]}
                    </button>
                  ))}
                </div>
                <div className="flex flex-wrap gap-2 mb-3">
                  {TARGETS.map((target) => (
                    <button
                      key={target}
                      onClick={() => { setGoalDraft((d) => ({ ...d, target })); setGoalSaved(false); }}
                      className={cn("w-9 h-9 rounded-xl border text-xs", goalDraft.target === target ? "emerald-gradient-bg text-primary-foreground border-transparent" : "border-border text-muted-foreground")}
                    >
                      {target}
                    </button>
                  ))}
                </div>
                <Button size="sm" className="emerald-gradient-bg text-primary-foreground" disabled={goalSaving} onClick={() => void persistGoal(true)}>
                  <CheckCircle2 size={15} className="mr-2" /> {t.saveLearningGoal}
                </Button>
                {goalSaved && <p className="text-xs text-emerald-soft mt-2">{t.goalSaved}</p>}
                {goalError && <p className="text-xs text-destructive mt-2">{t.goalSaveFailed}</p>}
                {goal && !goal.enabled && <p className="text-xs text-muted-foreground mt-2">{t.goalDisabled}</p>}
                {goalProgress && (
                  <div className="mt-4">
                    <div className="flex justify-between text-xs text-muted-foreground mb-1">
                      <span>{t.goalProgress}</span>
                      <span>{goalProgress.current}/{goalProgress.target} · {goalProgress.percentage}%</span>
                    </div>
                    <Progress value={goalProgress.percentage} className="h-2" />
                    <p className="text-xs text-muted-foreground mt-2">{goalProgress.remaining} {t.remaining}</p>
                  </div>
                )}
              </div>

              <div className="rounded-2xl border border-border bg-background/40 p-4">
                <p className="text-sm font-medium text-foreground mb-3">{t.achievements}</p>
                <div className="grid sm:grid-cols-2 gap-2">
                  {dashboard.achievements.map((achievement) => {
                    const title = t[achievement.titleKey as TranslationKey] as string;
                    const description = t[achievement.descriptionKey as TranslationKey] as string;
                    return (
                      <div key={achievement.id} className={cn("rounded-xl border p-3", achievement.earned ? "border-gold-premium/40 bg-gold-premium/5" : "border-border opacity-70")}>
                        <div className="flex items-center gap-2">
                          {achievement.earned
                            ? <Award size={16} className="text-gold-premium shrink-0" />
                            : <Trophy size={16} className="text-muted-foreground shrink-0" />}
                          <p className="text-xs font-medium text-foreground">{title}</p>
                        </div>
                        <p className="text-[11px] text-muted-foreground mt-1">{description}</p>
                        <p className="text-[11px] text-muted-foreground mt-1">{achievement.earned ? t.earned : t.notEarned}</p>
                      </div>
                    );
                  })}
                </div>
                <p className="text-[11px] text-muted-foreground mt-3">{t.achievementNote}</p>
              </div>
            </div>
          </Panel>

          <p className="text-xs text-muted-foreground text-center leading-relaxed px-3">
            {t.educationalDisclaimer}
          </p>
        </>
      )}
    </div>
  );
}
