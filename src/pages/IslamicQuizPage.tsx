import { useMemo, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useNavigate, useSearchParams } from "react-router-dom";
import { CheckCircle2, XCircle, ChevronLeft, ChevronRight, Brain, Play, RotateCcw, Filter, BookOpen, Award } from "lucide-react";
import { useAuth } from "@/contexts/authContext";
import { useLang } from "@/contexts/langContext";
import { QUIZ_CATEGORIES } from "@/lib/islamicQuizData";
import { buildQuiz, saveQuizAttempt, scoreQuiz } from "@/lib/islamicQuizService";
import type { QuizCategory, QuizDifficulty, QuizMode, QuizQuestion } from "@/lib/islamicQuizTypes";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { cn } from "@/lib/utils";

type Stage = "setup" | "active" | "result";

const COUNTS = [5, 8, 10, 12];

export default function IslamicQuizPage() {
  const { user } = useAuth();
  const { t, dir, lang } = useLang();
  const navigate = useNavigate();
  // Deep links from the learning dashboard preselect a review quiz. Invalid
  // values fall back to the normal setup defaults.
  const [searchParams] = useSearchParams();
  const requestedMode = searchParams.get("mode");
  const requestedCategory = searchParams.get("category");
  const requestedDifficulty = searchParams.get("difficulty");
  const validModes: QuizMode[] = ["quick", "category", "mixed", "difficulty", "practice", "assessment"];
  const [stage, setStage] = useState<Stage>("setup");
  const [mode, setMode] = useState<QuizMode>(validModes.find((m) => m === requestedMode) ?? "quick");
  const [category, setCategory] = useState<QuizCategory>(
    QUIZ_CATEGORIES.find((c) => c.id === requestedCategory)?.id ?? "five-pillars",
  );
  const [difficulty, setDifficulty] = useState<QuizDifficulty>(
    (["beginner", "intermediate", "advanced"] as QuizDifficulty[]).find((d) => d === requestedDifficulty) ?? "beginner",
  );
  const [count, setCount] = useState(8);
  const [questions, setQuestions] = useState<QuizQuestion[]>([]);
  const [index, setIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<string, number | null>>({});
  const [submitted, setSubmitted] = useState(false);
  const [showExplanation, setShowExplanation] = useState<Record<string, boolean>>({});
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  const BackIcon = dir === "rtl" ? ChevronRight : ChevronLeft;
  const ForwardIcon = dir === "rtl" ? ChevronLeft : ChevronRight;

  const current = questions[index];
  const result = useMemo(() => scoreQuiz(questions, answers), [questions, answers]);
  const answeredCount = Object.values(answers).filter((v) => v !== null && v !== undefined).length;

  const startQuiz = () => {
    const cfgCount = mode === "quick" ? 5 : count;
    const qs = buildQuiz({ mode, category: mode === "category" ? category : undefined, difficulty: mode === "difficulty" ? difficulty : undefined, count: cfgCount });
    setQuestions(qs);
    setIndex(0);
    setAnswers({});
    setSubmitted(false);
    setShowExplanation({});
    setSaveError(null);
    setStage("active");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const selectAnswer = (qId: string, optionIndex: number) => {
    if (submitted) return;
    if (mode === "practice" && answers[qId] !== undefined && answers[qId] !== null) return;
    setAnswers((a) => ({ ...a, [qId]: optionIndex }));
    if (mode === "practice") setShowExplanation((s) => ({ ...s, [qId]: true }));
  };

  const submit = async () => {
    setSubmitted(true);
    setStage("result");
    if (user) {
      setSaving(true);
      const id = await saveQuizAttempt({
        userId: user.uid,
        mode,
        category: mode === "category" ? category : mode === "difficulty" ? "mixed" : "mixed",
        difficulty: mode === "difficulty" ? difficulty : "mixed",
        questionIds: questions.map((q) => q.id),
        answers: result.details,
        score: result.score,
        total: result.total,
        percentage: result.percentage,
        completedAt: new Date().toISOString(),
      });
      if (!id) setSaveError(t.quizSaveFailed);
      setSaving(false);
    }
  };

  const reset = () => { setStage("setup"); setQuestions([]); setAnswers({}); setSubmitted(false); setIndex(0); };

  return (
    <div className="min-h-screen pb-28 px-4 pt-6 max-w-4xl mx-auto" dir={dir}>
      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="mb-5">
        <button onClick={() => stage === "setup" ? navigate(-1) : reset()} className="flex items-center gap-2 text-muted-foreground hover:text-foreground mb-4">
          <BackIcon size={18} /> <span className="text-sm">{stage === "setup" ? t.back : t.quizSetup}</span>
        </button>
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-xs text-muted-foreground mb-1">{t.islamicEducation}</p>
            <h1 className="text-2xl sm:text-3xl font-bold text-foreground">{t.islamicQuizzes}</h1>
            <p className="text-sm text-muted-foreground mt-1">{t.islamicQuizzesDesc}</p>
            <button onClick={() => navigate("/learning-progress")} className="text-xs text-primary font-medium mt-2 flex items-center gap-1">
              {t.openLearningProgress} {dir === "rtl" ? <ChevronLeft size={13} /> : <ChevronRight size={13} />}
            </button>
          </div>
          <div className="w-12 h-12 rounded-2xl gold-gradient-bg flex items-center justify-center text-primary-foreground shrink-0"><Brain size={24} /></div>
        </div>
      </motion.div>

      <AnimatePresence mode="wait">
        {stage === "setup" && (
          <motion.div key="setup" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="space-y-4">
            <div className="card-elevated">
              <h2 className="font-semibold text-foreground mb-3">{t.quizMode}</h2>
              <div className="grid sm:grid-cols-2 gap-2">
                {([
                  ["quick", t.quickQuiz, t.quickQuizDesc],
                  ["category", t.categoryQuiz, t.categoryQuizDesc],
                  ["mixed", t.mixedQuiz, t.mixedQuizDesc],
                  ["difficulty", t.difficultyQuiz, t.difficultyQuizDesc],
                  ["practice", t.practiceMode, t.practiceModeDesc],
                  ["assessment", t.assessmentMode, t.assessmentModeDesc],
                ] as [QuizMode, string, string][]).map(([m, label, desc]) => (
                  <button key={m} onClick={() => setMode(m)} className={cn("text-left p-3 rounded-xl border transition-all", mode === m ? "border-primary bg-primary/5" : "border-border hover:border-primary/30")}>
                    <p className="font-medium text-sm text-foreground">{label}</p>
                    <p className="text-xs text-muted-foreground mt-0.5">{desc}</p>
                  </button>
                ))}
              </div>
            </div>

            {mode === "category" && (
              <div className="card-elevated">
                <h2 className="font-semibold text-foreground mb-3">{t.category}</h2>
                <div className="grid sm:grid-cols-2 gap-2">
                  {QUIZ_CATEGORIES.map((c) => (
                    <button key={c.id} onClick={() => setCategory(c.id)} className={cn("text-left p-3 rounded-xl border transition-all", category === c.id ? "border-primary bg-primary/5" : "border-border")}>
                      <p className="font-medium text-sm text-foreground">{lang === "ar" ? c.ar : c.en}</p>
                      <p className="text-xs text-muted-foreground">{c.description}</p>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {mode === "difficulty" && (
              <div className="card-elevated">
                <h2 className="font-semibold text-foreground mb-3">{t.difficulty}</h2>
                <div className="flex flex-wrap gap-2">
                  {(["beginner", "intermediate", "advanced"] as QuizDifficulty[]).map((d) => (
                    <button key={d} onClick={() => setDifficulty(d)} className={cn("px-4 py-2 rounded-xl border text-sm", difficulty === d ? "gold-gradient-bg text-primary-foreground border-transparent" : "border-border text-muted-foreground")}>
                      {d === "beginner" ? t.beginner : d === "intermediate" ? t.intermediate : t.advanced}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {mode !== "quick" && (
              <div className="card-elevated">
                <h2 className="font-semibold text-foreground mb-3">{t.questionCount}</h2>
                <div className="flex flex-wrap gap-2">
                  {COUNTS.map((n) => (
                    <button key={n} onClick={() => setCount(n)} className={cn("px-4 py-2 rounded-xl border text-sm", count === n ? "gold-gradient-bg text-primary-foreground border-transparent" : "border-border text-muted-foreground")}>{n}</button>
                  ))}
                </div>
              </div>
            )}

            <div className="card-elevated bg-muted/20">
              <p className="text-xs text-muted-foreground leading-relaxed">{t.quizDisclaimer}</p>
            </div>

            <Button className="w-full gold-gradient-bg text-primary-foreground" onClick={startQuiz}><Play size={16} className="mr-2" /> {t.startQuiz}</Button>
          </motion.div>
        )}

        {stage === "active" && current && (
          <motion.div key="active" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="space-y-4">
            <div className="card-elevated">
              <div className="flex items-center justify-between text-xs text-muted-foreground mb-2">
                <span>{t.question} {index + 1} / {questions.length}</span>
                <span>{answeredCount}/{questions.length} {t.answered}</span>
              </div>
              <Progress value={((index + 1) / questions.length) * 100} className="h-2" />
            </div>

            <div className="card-elevated">
              <div className="flex flex-wrap gap-2 mb-3">
                <span className="text-[11px] px-2 py-0.5 rounded-full bg-primary/10 text-primary">{QUIZ_CATEGORIES.find(c => c.id === current.category)?.[lang === "ar" ? "ar" : "en"]}</span>
                <span className="text-[11px] px-2 py-0.5 rounded-full bg-muted text-muted-foreground">{current.difficulty}</span>
                <span className="text-[11px] px-2 py-0.5 rounded-full bg-muted text-muted-foreground">{current.topic}</span>
              </div>
              <h2 className="text-lg font-semibold text-foreground mb-4">{current.question}</h2>
              <div className="space-y-2">
                {current.options.map((opt, oi) => {
                  const selected = answers[current.id];
                  const isSel = selected === oi;
                  const reveal = mode === "practice" && showExplanation[current.id];
                  let cls = "border-border hover:border-primary/30";
                  if (reveal) {
                    if (oi === current.correctIndex) cls = "border-emerald-500 bg-emerald-500/10";
                    else if (isSel) cls = "border-destructive bg-destructive/10";
                  } else if (isSel) cls = "border-primary bg-primary/5";
                  return (
                    <button key={oi} onClick={() => selectAnswer(current.id, oi)} className={cn("w-full text-left p-3 rounded-xl border text-sm transition-all", cls)}>
                      <div className="flex items-start gap-2">
                        <span className="mt-0.5">{reveal && oi === current.correctIndex ? <CheckCircle2 size={16} className="text-emerald-600" /> : reveal && isSel ? <XCircle size={16} className="text-destructive" /> : <span className="w-4 h-4 rounded-full border border-muted-foreground/30 inline-block" />}</span>
                        <span>{opt}</span>
                      </div>
                    </button>
                  );
                })}
              </div>

              {mode === "practice" && showExplanation[current.id] && (
                <div className="mt-4 p-3 rounded-xl bg-muted/30 space-y-2">
                  <p className="text-sm text-foreground"><span className="font-medium">{t.explanation}:</span> {current.explanation}</p>
                  <div className="text-xs text-muted-foreground">
                    <p className="font-medium mb-1">{t.sources}:</p>
                    {current.sources.map((s, i) => <p key={i}>{s.reference}{s.url ? <> — <a href={s.url} target="_blank" rel="noopener noreferrer" className="text-primary hover:underline">{t.viewSource}</a></> : null}</p>)}
                  </div>
                </div>
              )}
            </div>

            <div className="flex items-center justify-between gap-3">
              <Button variant="ghost" disabled={index === 0} onClick={() => setIndex((i) => i - 1)}><ChevronLeft size={16} className={cn("mr-1", dir === "rtl" && "rotate-180")} /> {t.previous}</Button>
              {index < questions.length - 1 ? (
                <Button variant="ghost" onClick={() => setIndex((i) => i + 1)}>{t.next} <ChevronRight size={16} className={cn("ml-1", dir === "rtl" && "rotate-180")} /></Button>
              ) : (
                <Button className="gold-gradient-bg text-primary-foreground" onClick={() => void submit()} disabled={answeredCount === 0}>{t.submitQuiz}</Button>
              )}
            </div>
          </motion.div>
        )}

        {stage === "result" && (
          <motion.div key="result" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="space-y-4">
            <div className="card-elevated text-center">
              <div className="w-14 h-14 rounded-2xl gold-gradient-bg flex items-center justify-center text-primary-foreground mx-auto mb-3"><Award size={28} /></div>
              <h2 className="text-2xl font-bold text-foreground">{result.percentage}%</h2>
              <p className="text-sm text-muted-foreground">{result.score} / {result.total} {t.correctAnswers}</p>
              <p className="text-xs text-muted-foreground mt-2">{t.quizResultDisclaimer}</p>
              {saving && <p className="text-xs text-muted-foreground mt-2">{t.saving}</p>}
              {saveError && <p className="text-xs text-destructive mt-2">{saveError}</p>}
              {!user && <p className="text-xs text-muted-foreground mt-2">{t.signInToSaveProgress}</p>}
            </div>

            <div className="space-y-3">
              {questions.map((q, qi) => {
                const userAnswer = answers[q.id];
                const correct = userAnswer === q.correctIndex;
                return (
                  <div key={q.id} className="card-elevated">
                    <div className="flex items-start gap-2 mb-2">
                      {correct ? <CheckCircle2 size={18} className="text-emerald-600 mt-0.5" /> : <XCircle size={18} className="text-destructive mt-0.5" />}
                      <div>
                        <p className="text-sm font-medium text-foreground">{qi + 1}. {q.question}</p>
                        <p className="text-xs text-muted-foreground mt-1">{t.yourAnswer}: {userAnswer !== null && userAnswer !== undefined ? q.options[userAnswer] : t.notAnswered}</p>
                        {!correct && <p className="text-xs text-emerald-700 mt-0.5">{t.correctAnswer}: {q.options[q.correctIndex]}</p>}
                      </div>
                    </div>
                    <p className="text-xs text-muted-foreground">{q.explanation}</p>
                    <div className="mt-2 text-[11px] text-muted-foreground">
                      {q.sources.map((s, i) => <span key={i} className="mr-2">{s.reference}{s.url ? <> <a href={s.url} target="_blank" rel="noopener noreferrer" className="text-primary hover:underline">[{t.source}]</a></> : null}</span>)}
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="flex gap-3">
              <Button variant="outline" className="flex-1" onClick={reset}><RotateCcw size={16} className="mr-2" /> {t.retryQuiz}</Button>
              <Button className="flex-1 gold-gradient-bg text-primary-foreground" onClick={startQuiz}><Play size={16} className="mr-2" /> {t.newQuiz}</Button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
