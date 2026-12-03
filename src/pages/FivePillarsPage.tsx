import { useCallback, useEffect, useMemo, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useNavigate } from "react-router-dom";
import {
  BookOpen, CheckCircle2, ChevronLeft, ChevronRight, GraduationCap,
  Landmark, MoonStar, HeartHandshake, CircleDot, Compass, RotateCcw, Award,
} from "lucide-react";
import { useAuth } from "@/contexts/authContext";
import { useLang } from "@/contexts/langContext";
import { FIVE_PILLARS_LESSONS, type FivePillarsLesson } from "@/lib/fivePillarsData";
import {
  getFivePillarsProgress,
  saveFivePillarsProgress,
  type LessonProgress,
} from "@/lib/fivePillarsService";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { cn } from "@/lib/utils";

const ICONS = {
  intro: BookOpen,
  shahadah: CircleDot,
  salah: Landmark,
  zakah: HeartHandshake,
  sawm: MoonStar,
  hajj: Compass,
  review: GraduationCap,
} as const;

function lessonIcon(lesson: FivePillarsLesson) {
  return ICONS[lesson.icon] || BookOpen;
}

export default function FivePillarsPage() {
  const { user } = useAuth();
  const { t, lang, dir } = useLang();
  const navigate = useNavigate();
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [progress, setProgress] = useState<Record<string, LessonProgress>>({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [quizAnswers, setQuizAnswers] = useState<Record<string, number>>({});
  const [quizSubmitted, setQuizSubmitted] = useState<Record<string, boolean>>({});

  const lessons = FIVE_PILLARS_LESSONS;
  const selectedLesson = useMemo(() => lessons.find((l) => l.id === selectedId) ?? null, [lessons, selectedId]);
  const completedCount = lessons.filter((l) => progress[l.id]?.completed).length;
  const progressPct = Math.round((completedCount / lessons.length) * 100);

  const load = useCallback(async () => {
    if (!user) { setLoading(false); return; }
    setLoading(true);
    try {
      const data = await getFivePillarsProgress(user.uid);
      setProgress(data?.lessons ?? {});
      if (!selectedId && data?.lastLessonId) {
        const unfinished = lessons.find((l) => !data.lessons?.[l.id]?.completed);
        setSelectedId(unfinished?.id ?? data.lastLessonId);
      }
    } catch (e) {
      console.error("Failed to load five pillars progress", e);
    } finally {
      setLoading(false);
    }
  }, [user, lessons, selectedId]);

  useEffect(() => { void load(); }, [load]);

  const persist = async (next: Record<string, LessonProgress>, lastLessonId?: string) => {
    setProgress(next);
    if (!user) return;
    setSaving(true);
    try { await saveFivePillarsProgress(user.uid, next, lastLessonId); }
    catch (e) { console.error("Failed to save progress", e); }
    finally { setSaving(false); }
  };

  const openLesson = async (id: string) => {
    setSelectedId(id);
    setQuizAnswers({});
    setQuizSubmitted({});
    if (user) {
      const next = { ...progress };
      await persist(next, id);
    }
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const markComplete = async (lesson: FivePillarsLesson) => {
    const prev = progress[lesson.id];
    const next: Record<string, LessonProgress> = {
      ...progress,
      [lesson.id]: {
        lessonId: lesson.id,
        completed: true,
        quizScore: prev?.quizScore ?? 0,
        quizTotal: prev?.quizTotal ?? lesson.quiz.length,
        completedAt: prev?.completedAt ?? new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      },
    };
    await persist(next, lesson.id);
  };

  const submitQuiz = async (lesson: FivePillarsLesson) => {
    const answers = quizAnswers;
    let score = 0;
    lesson.quiz.forEach((q) => { if (answers[q.id] === q.correctIndex) score++; });
    setQuizSubmitted((s) => ({ ...s, [lesson.id]: true }));
    const prev = progress[lesson.id];
    const next: Record<string, LessonProgress> = {
      ...progress,
      [lesson.id]: {
        lessonId: lesson.id,
        completed: prev?.completed ?? score === lesson.quiz.length,
        quizScore: score,
        quizTotal: lesson.quiz.length,
        completedAt: prev?.completedAt,
        updatedAt: new Date().toISOString(),
      },
    };
    await persist(next, lesson.id);
  };

  const resetQuiz = (lessonId: string) => {
    setQuizAnswers({});
    setQuizSubmitted((s) => ({ ...s, [lessonId]: false }));
  };

  const currentIndex = selectedLesson ? lessons.findIndex((l) => l.id === selectedLesson.id) : -1;
  const prevLesson = currentIndex > 0 ? lessons[currentIndex - 1] : null;
  const nextLesson = currentIndex >= 0 && currentIndex < lessons.length - 1 ? lessons[currentIndex + 1] : null;

  const BackIcon = dir === "rtl" ? ChevronRight : ChevronLeft;

  return (
    <div className="min-h-screen pb-28 px-4 pt-6 max-w-3xl mx-auto" dir={dir}>
      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="mb-5">
        <button onClick={() => selectedLesson ? setSelectedId(null) : navigate(-1)} className="flex items-center gap-2 text-muted-foreground hover:text-foreground mb-4">
          <BackIcon size={18} />
          <span className="text-sm">{selectedLesson ? t.backToLessons : t.back}</span>
        </button>
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-xs text-muted-foreground mb-1">{t.islamicEducation}</p>
            <h1 className="text-2xl sm:text-3xl font-bold text-foreground">{t.fivePillarsTitle}</h1>
            <p className="text-sm text-muted-foreground mt-1">{t.fivePillarsSubtitle}</p>
            <button onClick={() => navigate("/learning-progress")} className="text-xs text-primary font-medium mt-2 flex items-center gap-1">
              {t.openLearningProgress} {dir === "rtl" ? <ChevronLeft size={13} /> : <ChevronRight size={13} />}
            </button>
          </div>
          <div className="w-12 h-12 rounded-2xl gold-gradient-bg flex items-center justify-center text-primary-foreground shrink-0">
            <GraduationCap size={24} />
          </div>
        </div>
      </motion.div>

      <div className="card-elevated mb-6">
        <div className="flex items-center justify-between text-sm mb-2">
          <span className="font-medium text-foreground">{t.learningProgress}</span>
          <span className="text-muted-foreground">{completedCount}/{lessons.length} {t.completed}</span>
        </div>
        <Progress value={progressPct} className="h-2.5" />
        <p className="text-xs text-muted-foreground mt-2">{user ? t.progressSaved : t.signInToSaveProgress}</p>
      </div>

      <AnimatePresence mode="wait">
        {!selectedLesson ? (
          <motion.div key="list" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -12 }} className="space-y-3">
            {lessons.map((lesson, idx) => {
              const Icon = lessonIcon(lesson);
              const lp = progress[lesson.id];
              const done = lp?.completed;
              return (
                <button key={lesson.id} onClick={() => void openLesson(lesson.id)}
                  className="w-full text-left card-elevated hover:border-primary/30 transition-all group">
                  <div className="flex items-start gap-4">
                    <div className={cn("w-11 h-11 rounded-xl flex items-center justify-center shrink-0", done ? "bg-emerald-deep text-ivory" : "bg-primary/10 text-primary")}>
                      {done ? <CheckCircle2 size={20} /> : <Icon size={20} />}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-0.5">
                        <span className="text-[11px] text-muted-foreground">{t.lesson} {idx + 1}</span>
                        {done && <span className="text-[11px] text-emerald-700 font-medium">{t.completed}</span>}
                        {lp?.quizTotal ? <span className="text-[11px] text-muted-foreground">• {t.quiz}: {lp.quizScore}/{lp.quizTotal}</span> : null}
                      </div>
                      <h3 className="font-semibold text-foreground group-hover:text-primary transition-colors">{lang === "ar" ? lesson.title : lesson.title}</h3>
                      <p className="text-sm text-muted-foreground mt-0.5 line-clamp-2">{lesson.description}</p>
                    </div>
                    <ChevronRight size={18} className={cn("text-muted-foreground shrink-0 mt-1", dir === "rtl" && "rotate-180")} />
                  </div>
                </button>
              );
            })}
          </motion.div>
        ) : (
          <motion.article key={selectedLesson.id} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -12 }} className="space-y-5">
            <div className="card-elevated">
              <div className="flex items-center gap-2 text-xs text-muted-foreground mb-2">
                <span>{t.lesson} {selectedLesson.order} / {lessons.length}</span>
                {progress[selectedLesson.id]?.completed && <span className="text-emerald-700 font-medium">• {t.completed}</span>}
              </div>
              <h2 className="text-2xl font-bold text-foreground mb-1">{selectedLesson.title}</h2>
              <p className="text-sm text-muted-foreground">{selectedLesson.subtitle}</p>
            </div>

            <section className="card-elevated">
              <h3 className="font-semibold text-foreground mb-3">{t.learningObjectives}</h3>
              <ul className="space-y-2">
                {selectedLesson.objectives.map((obj, i) => (
                  <li key={i} className="flex gap-2 text-sm text-muted-foreground"><CheckCircle2 size={16} className="text-primary mt-0.5 shrink-0" /><span>{obj}</span></li>
                ))}
              </ul>
            </section>

            {selectedLesson.sections.map((section, i) => (
              <section key={i} className="card-elevated">
                <h3 className="font-semibold text-foreground mb-3">{section.heading}</h3>
                <div className="space-y-3 text-sm text-muted-foreground leading-relaxed">
                  {section.paragraphs.map((p, j) => <p key={j}>{p}</p>)}
                  {section.bullets?.length ? (
                    <ul className="list-disc pl-5 space-y-1">
                      {section.bullets.map((b, j) => <li key={j}>{b}</li>)}
                    </ul>
                  ) : null}
                </div>
              </section>
            ))}

            <section className="card-elevated">
              <h3 className="font-semibold text-foreground mb-3">{t.authenticSources}</h3>
              <div className="space-y-3">
                {selectedLesson.sources.map((src, i) => (
                  <div key={i} className="rounded-xl border border-border bg-background/50 p-4">
                    <div className="flex items-center justify-between gap-2 mb-1">
                      <p className="text-sm font-medium text-foreground">{src.label}</p>
                      <span className="text-[11px] px-2 py-0.5 rounded-full bg-primary/10 text-primary uppercase">{src.type}</span>
                    </div>
                    <p className="text-xs text-muted-foreground mb-2">{src.reference}</p>
                    {src.arabic && <p className="font-amiri text-xl leading-loose text-foreground bg-secondary/60 p-3 rounded-xl border border-border mb-2" dir="rtl">{src.arabic}</p>}
                    {src.translation && <p className="text-sm text-muted-foreground mb-2">{src.translation}</p>}
                    {src.note && <p className="text-xs text-muted-foreground italic">{src.note}</p>}
                    {src.url && <a href={src.url} target="_blank" rel="noopener noreferrer" className="text-xs text-primary hover:underline">{t.viewSource}</a>}
                  </div>
                ))}
              </div>
            </section>

            <section className="card-elevated">
              <h3 className="font-semibold text-foreground mb-3">{t.keyPoints}</h3>
              <ul className="space-y-2">
                {selectedLesson.keyPoints.map((kp, i) => (
                  <li key={i} className="flex gap-2 text-sm text-muted-foreground"><Award size={16} className="text-gold-premium mt-0.5 shrink-0" /><span>{kp}</span></li>
                ))}
              </ul>
            </section>

            <section className="card-elevated">
              <div className="flex items-center justify-between mb-4">
                <h3 className="font-semibold text-foreground">{t.knowledgeCheck}</h3>
                {quizSubmitted[selectedLesson.id] && (
                  <button onClick={() => resetQuiz(selectedLesson.id)} className="text-xs text-primary flex items-center gap-1"><RotateCcw size={13} /> {t.retryQuiz}</button>
                )}
              </div>
              <div className="space-y-4">
                {selectedLesson.quiz.map((q, qi) => {
                  const submitted = quizSubmitted[selectedLesson.id];
                  const selected = quizAnswers[q.id];
                  return (
                    <div key={q.id} className="rounded-xl border border-border p-4">
                      <p className="text-sm font-medium text-foreground mb-3">{qi + 1}. {q.question}</p>
                      <div className="space-y-2">
                        {q.options.map((opt, oi) => {
                          const isSel = selected === oi;
                          const isCorrect = q.correctIndex === oi;
                          let cls = "border-border hover:border-primary/30";
                          if (submitted) {
                            if (isCorrect) cls = "border-emerald-500 bg-emerald-500/10";
                            else if (isSel) cls = "border-destructive bg-destructive/10";
                          } else if (isSel) cls = "border-primary bg-primary/5";
                          return (
                            <button key={oi} disabled={submitted} onClick={() => setQuizAnswers((a) => ({ ...a, [q.id]: oi }))}
                              className={cn("w-full text-left text-sm p-3 rounded-lg border transition-all", cls)}>
                              {opt}
                            </button>
                          );
                        })}
                      </div>
                      {submitted && <p className="text-xs text-muted-foreground mt-3">{q.explanation}</p>}
                    </div>
                  );
                })}
              </div>
              {!quizSubmitted[selectedLesson.id] ? (
                <Button className="mt-4 w-full gold-gradient-bg text-primary-foreground" onClick={() => void submitQuiz(selectedLesson)} disabled={selectedLesson.quiz.some(q => quizAnswers[q.id] === undefined)}>
                  {t.submitQuiz}
                </Button>
              ) : (
                <div className="mt-4 p-3 rounded-xl bg-primary/5 text-sm text-foreground">
                  {t.quizScore}: {progress[selectedLesson.id]?.quizScore ?? 0}/{selectedLesson.quiz.length}
                </div>
              )}
            </section>

            <div className="flex flex-col sm:flex-row gap-3">
              <Button variant="outline" className="flex-1" onClick={() => void markComplete(selectedLesson)} disabled={saving}>
                <CheckCircle2 size={16} className="mr-2" /> {progress[selectedLesson.id]?.completed ? t.completed : t.markLessonComplete}
              </Button>
            </div>

            <div className="flex items-center justify-between gap-3 pt-2">
              <Button variant="ghost" disabled={!prevLesson} onClick={() => prevLesson && void openLesson(prevLesson.id)}>
                <ChevronLeft size={16} className={cn("mr-1", dir === "rtl" && "rotate-180")} /> {t.previousLesson}
              </Button>
              <Button variant="ghost" disabled={!nextLesson} onClick={() => nextLesson && void openLesson(nextLesson.id)}>
                {t.nextLesson} <ChevronRight size={16} className={cn("ml-1", dir === "rtl" && "rotate-180")} />
              </Button>
            </div>
          </motion.article>
        )}
      </AnimatePresence>
    </div>
  );
}
