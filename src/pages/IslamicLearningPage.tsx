import { useCallback, useEffect, useMemo, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useNavigate, useSearchParams } from "react-router-dom";
import {
  BookOpen, CheckCircle2, ChevronLeft, ChevronRight, GraduationCap, Search,
  Compass, Heart, Landmark, ScrollText, Sparkles, ArrowRight, BookMarked, Brain,
} from "lucide-react";
import { useAuth } from "@/contexts/authContext";
import { useLang } from "@/contexts/langContext";
import { LEARNING_TRACKS, LEARNING_UNITS, ISLAMIC_LESSONS } from "@/lib/islamicLearningData";
import { getIslamicLearningProgress, saveIslamicLearningProgress } from "@/lib/islamicLearningService";
import type { IslamicLesson, LearningLevel, LessonProgressEntry } from "@/lib/islamicLearningTypes";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import { tr } from "@/lib/i18n";

const TRACK_ICONS = {
  aqidah: Compass,
  quran: BookOpen,
  fiqh: Landmark,
  seerah: ScrollText,
  akhlaq: Heart,
} as const;

const LEVEL_LABELS: Record<LearningLevel, { en: string; ar: string; om: string; am: string }> = {
  foundations: { en: "Foundations", ar: "الأساسيات", om: "Bu'uura", am: "መሰረቶች" },
  understanding: { en: "Understanding", ar: "الفهم", om: "Hubannoo", am: "ግንዛቤ" },
  deeper: { en: "Deeper Study", ar: "دراسة أعمق", om: "Qorannoo Gadi Fagoo", am: "ጥልቅ ጥናት" },
};

export default function IslamicLearningPage() {
  const { user } = useAuth();
  const { t, dir, lang } = useLang();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const [progress, setProgress] = useState<Record<string, LessonProgressEntry>>({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [search, setSearch] = useState("");
  const [levelFilter, setLevelFilter] = useState<LearningLevel | "all">("all");

  const trackId = searchParams.get("track");
  const lessonId = searchParams.get("lesson");

  const selectedTrack = useMemo(() => LEARNING_TRACKS.find((tr) => tr.id === trackId) ?? null, [trackId]);
  const selectedLesson = useMemo(() => ISLAMIC_LESSONS.find((l) => l.id === lessonId) ?? null, [lessonId]);

  const storageUserId = user?.uid ?? "guest";

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const data = await getIslamicLearningProgress(storageUserId);
      setProgress(data?.lessons ?? {});
    } catch (e) {
      console.error("Failed to load learning progress", e);
    } finally {
      setLoading(false);
    }
  }, [storageUserId]);

  useEffect(() => { void load(); }, [load]);

  const persist = async (next: Record<string, LessonProgressEntry>, lastLessonId?: string, lastTrackId?: string) => {
    setProgress(next);
    setSaving(true);
    try { await saveIslamicLearningProgress(storageUserId, next, lastLessonId, lastTrackId); }
    catch (e) { console.error("Failed to save learning progress", e); }
    finally { setSaving(false); }
  };

  const openTrack = (id: string) => setSearchParams({ track: id });
  const openLesson = async (l: IslamicLesson) => {
    setSearchParams({ track: l.trackId, lesson: l.id });
    await persist({ ...progress }, l.id, l.trackId);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const markComplete = async (l: IslamicLesson) => {
    const prev = progress[l.id];
    const next = {
      ...progress,
      [l.id]: { lessonId: l.id, completed: true, completedAt: prev?.completedAt ?? new Date().toISOString(), updatedAt: new Date().toISOString() },
    };
    await persist(next, l.id, l.trackId);
  };

  const completedCount = ISLAMIC_LESSONS.filter((l) => progress[l.id]?.completed).length;
  const progressPct = Math.round((completedCount / ISLAMIC_LESSONS.length) * 100);

  const continueLesson = useMemo(() => {
    const lastId = Object.values(progress).sort((a, b) => (b.updatedAt || "").localeCompare(a.updatedAt || ""))[0]?.lessonId;
    const byLast = lastId ? ISLAMIC_LESSONS.find((l) => l.id === lastId) : null;
    const unfinished = ISLAMIC_LESSONS.find((l) => !progress[l.id]?.completed);
    return byLast && !progress[byLast.id]?.completed ? byLast : unfinished ?? null;
  }, [progress]);

  const filteredLessons = useMemo(() => {
    const q = search.trim().toLowerCase();
    return ISLAMIC_LESSONS.filter((l) => {
      if (levelFilter !== "all" && l.level !== levelFilter) return false;
      if (!q) return true;
      return [l.title, l.description, l.titleAr || "", ...(l.objectives || [])].some((s) => s.toLowerCase().includes(q));
    });
  }, [search, levelFilter]);

  const BackIcon = dir === "rtl" ? ChevronRight : ChevronLeft;
  const ForwardIcon = dir === "rtl" ? ChevronLeft : ChevronRight;

  const trackUnits = selectedTrack ? LEARNING_UNITS.filter((u) => u.trackId === selectedTrack.id).sort((a, b) => a.order - b.order) : [];
  const currentLessonIndex = selectedLesson ? ISLAMIC_LESSONS.findIndex((l) => l.id === selectedLesson.id) : -1;
  const prevLesson = currentLessonIndex > 0 ? ISLAMIC_LESSONS[currentLessonIndex - 1] : null;
  const nextLesson = currentLessonIndex >= 0 && currentLessonIndex < ISLAMIC_LESSONS.length - 1 ? ISLAMIC_LESSONS[currentLessonIndex + 1] : null;

  return (
    <div className="min-h-screen pb-28 px-4 pt-6 max-w-5xl mx-auto" dir={dir}>
      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="mb-5">
        <button
          onClick={() => {
            if (selectedLesson) setSearchParams(selectedTrack ? { track: selectedTrack.id } : {});
            else if (selectedTrack) setSearchParams({});
            else navigate(-1);
          }}
          className="flex items-center gap-2 text-muted-foreground hover:text-foreground mb-4"
        >
          <BackIcon size={18} />
          <span className="text-sm">{selectedLesson ? t.backToTrack : selectedTrack ? t.backToTracks : t.back}</span>
        </button>
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-xs text-muted-foreground mb-1">{t.islamicEducation}</p>
            <h1 className="text-2xl sm:text-3xl font-bold text-foreground">{t.structuredLearning}</h1>
            <p className="text-sm text-muted-foreground mt-1">{t.structuredLearningDesc}</p>
            <button onClick={() => navigate("/learning-progress")} className="text-xs text-primary font-medium mt-2 flex items-center gap-1">
              {t.openLearningProgress} <ArrowRight size={13} className={dir === "rtl" ? "rotate-180" : ""} />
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
          <span className="text-muted-foreground">{completedCount}/{ISLAMIC_LESSONS.length} {t.completed}</span>
        </div>
        <Progress value={progressPct} className="h-2.5" />
        <div className="flex items-center justify-between mt-2 gap-3">
          <p className="text-xs text-muted-foreground">{user ? t.progressSaved : t.signInToSaveProgress}</p>
          {continueLesson && !selectedLesson && (
            <button onClick={() => void openLesson(continueLesson)} className="text-xs text-primary font-medium flex items-center gap-1">
              {t.continueLearning} <ArrowRight size={13} className={dir === "rtl" ? "rotate-180" : ""} />
            </button>
          )}
        </div>
      </div>

      <AnimatePresence mode="wait">
        {!selectedTrack && !selectedLesson && (
          <motion.div key="tracks" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="space-y-6">
            <div className="card-elevated border-primary/15 bg-primary/5">
              <div className="flex items-start gap-3">
                <Sparkles className="text-gold-premium mt-0.5 shrink-0" size={18} />
                <div className="flex-1">
                  <h2 className="font-semibold text-foreground">{t.fivePillarsTitle}</h2>
                  <p className="text-sm text-muted-foreground mt-1">{t.fivePillarsIntegratedDesc}</p>
                  <div className="flex flex-wrap gap-2 mt-3">
                    <Button variant="outline" onClick={() => navigate("/five-pillars")}>
                      <BookMarked size={16} className="mr-2" /> {t.openFivePillars}
                    </Button>
                    <Button variant="outline" onClick={() => navigate("/islamic-quizzes")}>
                      <Brain size={16} className="mr-2" /> {t.openIslamicQuizzes}
                    </Button>
                  </div>
                </div>
              </div>
            </div>

            <div className="grid sm:grid-cols-2 gap-3">
              <div className="relative">
                <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
                <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder={t.searchLessons} className="pl-9" />
              </div>
              <div className="flex gap-2 overflow-x-auto">
                {(["all", "foundations", "understanding", "deeper"] as const).map((lvl) => (
                  <button key={lvl} onClick={() => setLevelFilter(lvl)}
                    className={cn("px-3 py-2 rounded-xl text-xs whitespace-nowrap border transition-all", levelFilter === lvl ? "gold-gradient-bg text-primary-foreground border-transparent" : "bg-card border-border text-muted-foreground")}>
                    {lvl === "all" ? t.allLevels : tr(lang, LEVEL_LABELS[lvl])}
                  </button>
                ))}
              </div>
            </div>

            {search || levelFilter !== "all" ? (
              <div className="space-y-3">
                {filteredLessons.map((l) => {
                  const trackObj = LEARNING_TRACKS.find((x) => x.id === l.trackId);
                  const done = progress[l.id]?.completed;
                  return (
                    <button key={l.id} onClick={() => void openLesson(l)} className="w-full text-left card-elevated hover:border-primary/30 transition-all">
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <p className="text-[11px] text-muted-foreground mb-1">{trackObj ? (lang === "ar" ? trackObj.titleAr : trackObj.title) : l.trackId} • {tr(lang, LEVEL_LABELS[l.level])}</p>
                          <h3 className="font-semibold text-foreground">{l.title}</h3>
                          <p className="text-sm text-muted-foreground mt-0.5">{l.description}</p>
                        </div>
                        {done ? <CheckCircle2 size={18} className="text-emerald-600 shrink-0" /> : <ForwardIcon size={18} className="text-muted-foreground shrink-0" />}
                      </div>
                    </button>
                  );
                })}
                {filteredLessons.length === 0 && <p className="text-sm text-muted-foreground text-center py-8">{t.noLessonsFound}</p>}
              </div>
            ) : (
              <div className="grid sm:grid-cols-2 gap-4">
                {LEARNING_TRACKS.map((tr) => {
                  const Icon = TRACK_ICONS[tr.icon];
                  const trackLessons = ISLAMIC_LESSONS.filter((l) => l.trackId === tr.id);
                  const done = trackLessons.filter((l) => progress[l.id]?.completed).length;
                  return (
                    <button key={tr.id} onClick={() => openTrack(tr.id)} className="text-left card-elevated hover:border-primary/30 transition-all group">
                      <div className="flex items-start gap-4">
                        <div className="w-12 h-12 rounded-xl bg-primary/10 text-primary flex items-center justify-center shrink-0">
                          <Icon size={22} />
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-[11px] text-muted-foreground mb-1">{t.track} {tr.order}</p>
                          <h3 className="font-semibold text-foreground group-hover:text-primary transition-colors">{lang === "ar" ? tr.titleAr : tr.title}</h3>
                          <p className="text-sm text-muted-foreground mt-1 line-clamp-2">{tr.description}</p>
                          <p className="text-xs text-muted-foreground mt-3">{done}/{trackLessons.length} {t.completed}</p>
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </motion.div>
        )}

        {selectedTrack && !selectedLesson && (
          <motion.div key="track" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="space-y-4">
            <div className="card-elevated">
              <p className="text-xs text-muted-foreground mb-1">{t.track} {selectedTrack.order}</p>
              <h2 className="text-2xl font-bold text-foreground">{lang === "ar" ? selectedTrack.titleAr : selectedTrack.title}</h2>
              <p className="text-sm text-muted-foreground mt-2">{selectedTrack.description}</p>
            </div>
            {trackUnits.map((unit) => {
              const lessons = ISLAMIC_LESSONS.filter((l) => l.unitId === unit.id).sort((a, b) => a.order - b.order);
              return (
                <div key={unit.id} className="card-elevated">
                  <p className="text-[11px] text-muted-foreground mb-1">{t.unit} {unit.order}</p>
                  <h3 className="font-semibold text-foreground">{lang === "ar" ? unit.titleAr : unit.title}</h3>
                  <p className="text-sm text-muted-foreground mt-1 mb-4">{unit.description}</p>
                  <div className="space-y-2">
                    {lessons.map((l) => {
                      const done = progress[l.id]?.completed;
                      return (
                        <button key={l.id} onClick={() => void openLesson(l)} className="w-full text-left p-3 rounded-xl border border-border hover:border-primary/30 transition-all flex items-center gap-3">
                          <div className={cn("w-8 h-8 rounded-lg flex items-center justify-center shrink-0", done ? "bg-emerald-deep text-ivory" : "bg-primary/10 text-primary")}>
                            {done ? <CheckCircle2 size={16} /> : <BookOpen size={16} />}
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-2">
                              <p className="font-medium text-sm text-foreground truncate">{l.title}</p>
                              <span className="text-[10px] px-2 py-0.5 rounded-full bg-muted text-muted-foreground whitespace-nowrap">{tr(lang, LEVEL_LABELS[l.level])}</span>
                            </div>
                            <p className="text-xs text-muted-foreground truncate">{l.description}</p>
                          </div>
                          <ForwardIcon size={16} className="text-muted-foreground shrink-0" />
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </motion.div>
        )}

        {selectedLesson && (
          <motion.article key={selectedLesson.id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="space-y-5">
            <div className="card-elevated">
              <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground mb-2">
                <span>{lang === "ar" ? LEARNING_TRACKS.find(t => t.id === selectedLesson.trackId)?.titleAr : LEARNING_TRACKS.find(t => t.id === selectedLesson.trackId)?.title}</span>
                <span>•</span>
                <span>{tr(lang, LEVEL_LABELS[selectedLesson.level])}</span>
                {progress[selectedLesson.id]?.completed && <span className="text-emerald-700 font-medium">• {t.completed}</span>}
              </div>
              <h2 className="text-2xl font-bold text-foreground mb-1">{selectedLesson.title}</h2>
              {selectedLesson.titleAr && <p className="font-amiri text-xl text-emerald-deep mb-1" dir="rtl">{selectedLesson.titleAr}</p>}
              <p className="text-sm text-muted-foreground">{selectedLesson.description}</p>
            </div>

            <section className="card-elevated">
              <h3 className="font-semibold text-foreground mb-3">{t.learningObjectives}</h3>
              <ul className="space-y-2">{selectedLesson.objectives.map((o, i) => <li key={i} className="flex gap-2 text-sm text-muted-foreground"><CheckCircle2 size={16} className="text-primary mt-0.5 shrink-0" /><span>{o}</span></li>)}</ul>
            </section>

            {selectedLesson.sections.map((s, i) => (
              <section key={i} className="card-elevated">
                <h3 className="font-semibold text-foreground mb-3">{s.heading}</h3>
                <div className="space-y-3 text-sm text-muted-foreground leading-relaxed">
                  {s.paragraphs.map((p, j) => <p key={j}>{p}</p>)}
                  {s.bullets?.length ? <ul className="list-disc pl-5 space-y-1">{s.bullets.map((b, j) => <li key={j}>{b}</li>)}</ul> : null}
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
                    <p className="text-xs text-muted-foreground mb-2">{src.reference}{src.attribution ? ` — ${src.attribution}` : ""}</p>
                    {src.arabic && <p className="font-amiri text-xl leading-loose text-foreground bg-secondary/60 p-3 rounded-xl border border-border mb-2" dir="rtl">{src.arabic}</p>}
                    {src.translation && <p className="text-sm text-muted-foreground mb-2">{src.translation}</p>}
                    {src.note && <p className="text-xs text-muted-foreground italic">{src.note}</p>}
                    {src.url && <a href={src.url} target="_blank" rel="noopener noreferrer" className="text-xs text-primary hover:underline">{t.viewSource}</a>}
                  </div>
                ))}
              </div>
            </section>

            <section className="card-elevated">
              <h3 className="font-semibold text-foreground mb-3">{t.practicalApplication}</h3>
              <ul className="space-y-2">{selectedLesson.practicalApplication.map((p, i) => <li key={i} className="flex gap-2 text-sm text-muted-foreground"><Sparkles size={16} className="text-gold-premium mt-0.5 shrink-0" /><span>{p}</span></li>)}</ul>
            </section>

            <section className="card-elevated">
              <h3 className="font-semibold text-foreground mb-3">{t.keyTakeaways}</h3>
              <ul className="space-y-2">{selectedLesson.keyTakeaways.map((k, i) => <li key={i} className="flex gap-2 text-sm text-muted-foreground"><CheckCircle2 size={16} className="text-primary mt-0.5 shrink-0" /><span>{k}</span></li>)}</ul>
            </section>

            {selectedLesson.furtherReading?.length ? (
              <section className="card-elevated">
                <h3 className="font-semibold text-foreground mb-3">{t.furtherReading}</h3>
                <ul className="space-y-2">{selectedLesson.furtherReading.map((r, i) => <li key={i} className="text-sm text-muted-foreground">{r.url ? <a href={r.url} target="_blank" rel="noopener noreferrer" className="text-primary hover:underline">{r.label}</a> : <span>{r.label}</span>} <span className="text-xs">({r.reference})</span></li>)}</ul>
              </section>
            ) : null}

            <div className="card-elevated bg-muted/20">
              <p className="text-xs text-muted-foreground leading-relaxed">{t.educationalDisclaimer}</p>
            </div>

            <div className="flex flex-col sm:flex-row gap-3">
              <Button variant="outline" className="flex-1" onClick={() => void markComplete(selectedLesson)} disabled={saving}>
                <CheckCircle2 size={16} className="mr-2" /> {progress[selectedLesson.id]?.completed ? t.completed : t.markLessonComplete}
              </Button>
              {selectedLesson.trackId === "quran-guidance" && <Button variant="outline" className="flex-1" onClick={() => navigate("/quran")}><BookOpen size={16} className="mr-2" /> {t.openQuranReader}</Button>}
            </div>

            <div className="flex items-center justify-between gap-3 pt-2">
              <Button variant="ghost" disabled={!prevLesson} onClick={() => prevLesson && void openLesson(prevLesson)}><ChevronLeft size={16} className={cn("mr-1", dir === "rtl" && "rotate-180")} /> {t.previousLesson}</Button>
              <Button variant="ghost" disabled={!nextLesson} onClick={() => nextLesson && void openLesson(nextLesson)}>{t.nextLesson} <ChevronRight size={16} className={cn("ml-1", dir === "rtl" && "rotate-180")} /></Button>
            </div>
          </motion.article>
        )}
      </AnimatePresence>
    </div>
  );
}
