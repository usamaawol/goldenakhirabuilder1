import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { BookOpen, Brain, CheckCircle2, Clock3, Pause, Play, Plus, Repeat, RotateCcw, Square, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "@/contexts/authContext";
import { useLang } from "@/contexts/langContext";
import { useQuranAudio, type AudioAyah } from "@/hooks/useQuranAudio";
import {
  deleteMemorizationRange,
  getMemorizationRanges,
  recordMemorizationSession,
  recordRevisionSession,
  saveMemorizationRange,
  updateMemorizationStatus,
  type MemorizationRange,
  type MemorizationStatus,
} from "@/lib/quranMemorizationService";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { cn } from "@/lib/utils";

interface Surah {
  id: number;
  name: string;
  transliteration: string;
  total_verses: number;
  verses?: { id: number; text: string }[];
}

const statusStyles: Record<MemorizationStatus, string> = {
  not_started: "bg-muted text-muted-foreground border-border",
  in_progress: "bg-primary/10 text-primary border-primary/20",
  memorized: "bg-emerald-50 text-emerald-700 border-emerald-200",
};

export default function QuranMemorization() {
  const { user } = useAuth();
  const { t, lang } = useLang();
  const navigate = useNavigate();
  const [surahs, setSurahs] = useState<Surah[]>([]);
  const [ranges, setRanges] = useState<MemorizationRange[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [surahId, setSurahId] = useState<string>("1");
  const [fromAyah, setFromAyah] = useState("1");
  const [toAyah, setToAyah] = useState("7");
  const [activeLoopRange, setActiveLoopRange] = useState<MemorizationRange | null>(null);
  const [statusFilter, setStatusFilter] = useState<"all" | MemorizationStatus>("all");
  const [expandedRangeIds, setExpandedRangeIds] = useState<Record<string, boolean>>({});
  const pendingStartLoopRef = useRef(false);

  const globalAyahMap = useMemo(() => {
    const map = new Map<string, number>();
    let count = 0;
    for (const s of surahs) {
      for (const v of s.verses ?? []) {
        count++;
        map.set(`${s.id}:${v.id}`, count);
      }
    }
    return map;
  }, [surahs]);

  const loopPlaylist = useMemo<AudioAyah[]>(() => {
    if (!activeLoopRange) return [];
    const surah = surahs.find((s) => s.id === activeLoopRange.surahId);
    if (!surah?.verses) return [];
    return surah.verses
      .filter((v) => v.id >= activeLoopRange.fromAyah && v.id <= activeLoopRange.toAyah)
      .flatMap((v) => {
        const g = globalAyahMap.get(`${surah.id}:${v.id}`);
        if (!g) return [];
        return [{
          surahId: surah.id,
          ayah: v.id,
          text: v.text,
          surahName: surah.name,
          transliteration: surah.transliteration,
          globalNumber: g,
        }];
      });
  }, [activeLoopRange, surahs, globalAyahMap]);

  const loopAudio = useQuranAudio(loopPlaylist, { initialRepeatMode: "page" });

  useEffect(() => {
    if (!pendingStartLoopRef.current || !activeLoopRange || loopPlaylist.length === 0) return;
    pendingStartLoopRef.current = false;
    loopAudio.playAyah(activeLoopRange.surahId, activeLoopRange.fromAyah, true);
  }, [activeLoopRange, loopPlaylist, loopAudio]);

  const startRangeLoop = (range: MemorizationRange) => {
    if (activeLoopRange?.id === range.id) {
      void loopAudio.togglePlay();
      return;
    }
    pendingStartLoopRef.current = true;
    setActiveLoopRange(range);
  };

  const stopRangeLoop = () => {
    pendingStartLoopRef.current = false;
    loopAudio.stop();
    setActiveLoopRange(null);
  };

  useEffect(() => {
    fetch("/quran-text.json")
      .then((r) => r.json())
      .then((data: Surah[]) => {
        setSurahs(data);
        if (data[0]) {
          setSurahId(String(data[0].id));
          setFromAyah("1");
          setToAyah(String(Math.min(7, data[0].total_verses)));
        }
      })
      .catch(() => undefined);
  }, []);

  const userId = user?.uid;
  const loadRanges = useCallback(async () => {
    if (!userId) {
      setRanges([]);
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const data = await getMemorizationRanges(userId);
      setRanges(data);
    } catch (error) {
      console.error(error);
      toast.error("Failed to load memorization data");
    } finally {
      setLoading(false);
    }
  }, [userId]);

  useEffect(() => {
    void loadRanges();
  }, [loadRanges]);

  const selectedSurah = useMemo(
    () => surahs.find((s) => String(s.id) === surahId) ?? surahs[0],
    [surahId, surahs],
  );

  useEffect(() => {
    if (!selectedSurah) return;
    const max = selectedSurah.total_verses;
    setFromAyah((v) => String(Math.min(Math.max(1, Number(v) || 1), max)));
    setToAyah((v) => String(Math.min(Math.max(1, Number(v) || 1), max)));
  }, [selectedSurah]);

  const stats = useMemo(() => {
    const memorizedAyahs = ranges
      .filter((r) => r.status === "memorized")
      .reduce((sum, r) => sum + (r.toAyah - r.fromAyah + 1), 0);
    const inProgress = ranges.filter((r) => r.status === "in_progress").length;
    const memorized = ranges.filter((r) => r.status === "memorized").length;
    return { memorizedAyahs, inProgress, memorized, total: ranges.length };
  }, [ranges]);

  const handleAddRange = async () => {
    if (!user || !selectedSurah) return;
    const from = Math.max(1, Math.min(selectedSurah.total_verses, Number(fromAyah) || 1));
    const to = Math.max(1, Math.min(selectedSurah.total_verses, Number(toAyah) || 1));
    const start = Math.min(from, to);
    const end = Math.max(from, to);

    setSaving(true);
    try {
      await saveMemorizationRange(user.uid, {
        surahId: selectedSurah.id,
        surahName: selectedSurah.name,
        surahTransliteration: selectedSurah.transliteration,
        fromAyah: start,
        toAyah: end,
      });
      toast.success(t.memorizationSaved);
      await loadRanges();
    } catch (error) {
      console.error(error);
      toast.error("Failed to save memorization range");
    } finally {
      setSaving(false);
    }
  };

  const handleStatus = async (range: MemorizationRange, status: MemorizationStatus) => {
    if (!user) return;
    setRanges((prev) => prev.map((r) => (r.id === range.id ? { ...r, status } : r)));
    void updateMemorizationStatus(user.uid, range, status);
  };

  const handleMemorizationSession = async (range: MemorizationRange) => {
    if (!user) return;
    const nowIso = new Date().toISOString();
    setRanges((prev) =>
      prev.map((r) =>
        r.id === range.id
          ? {
              ...r,
              memorizedSessions: (r.memorizedSessions || 0) + 1,
              lastMemorizedAt: nowIso,
              status: "in_progress",
            }
          : r,
      ),
    );
    void recordMemorizationSession(user.uid, range);
  };

  const handleRevisionSession = async (range: MemorizationRange) => {
    if (!user) return;
    const nowIso = new Date().toISOString();
    setRanges((prev) =>
      prev.map((r) =>
        r.id === range.id
          ? {
              ...r,
              revisionSessions: (r.revisionSessions || 0) + 1,
              lastRevisedAt: nowIso,
            }
          : r,
      ),
    );
    toast.success(t.revisionCompleted);
    void recordRevisionSession(user.uid, range);
  };

  const handleDelete = async (range: MemorizationRange) => {
    if (!user) return;
    if (activeLoopRange?.id === range.id) stopRangeLoop();
    setRanges((prev) => prev.filter((r) => r.id !== range.id));
    void deleteMemorizationRange(user.uid, range);
  };

  const openInReader = (range: MemorizationRange) => {
    stopRangeLoop();
    navigate(`/quran?surah=${range.surahId}&ayah=${range.fromAyah}`);
  };

  const formatDate = (iso?: string | null) => {
    if (!iso) return "-";
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return "-";
    return d.toLocaleDateString(lang === "ar" ? "ar" : "en-US", { month: "short", day: "numeric" });
  };

  const filteredRanges = useMemo(
    () => (statusFilter === "all" ? ranges : ranges.filter((r) => r.status === statusFilter)),
    [ranges, statusFilter],
  );

  const toggleRangeExpand = (id: string) => {
    setExpandedRangeIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const getRangeVerses = (range: MemorizationRange) => {
    const surah = surahs.find((s) => s.id === range.surahId);
    if (!surah?.verses) return [];
    return surah.verses.filter((v) => v.id >= range.fromAyah && v.id <= range.toAyah);
  };

  const statusLabel = (status: MemorizationStatus) =>
    status === "not_started" ? t.notStarted : status === "in_progress" ? t.inProgress : t.memorized;

  return (
    <div className="space-y-4">
      <Card className="border-primary/15 bg-white/80 backdrop-blur-sm">
        <CardContent className="p-4 space-y-4">
          <div className="flex items-center gap-2">
            <Brain size={18} className="text-primary" />
            <div>
              <h2 className="text-sm font-bold text-foreground">{t.memorizationRevision}</h2>
              <p className="text-[11px] text-muted-foreground">{t.memorizationProgress}</p>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2">
            <button
              type="button"
              onClick={() => setStatusFilter((prev) => (prev === "memorized" ? "all" : "memorized"))}
              className={cn(
                "rounded-xl bg-primary/5 border p-3 text-center transition-all hover:border-primary/40",
                statusFilter === "memorized" ? "border-primary ring-2 ring-primary/20" : "border-primary/10",
              )}
            >
              <p className="text-lg font-bold text-primary">{stats.memorizedAyahs}</p>
              <p className="text-[10px] text-muted-foreground">{t.memorizedAyahs}</p>
            </button>
            <button
              type="button"
              onClick={() => setStatusFilter((prev) => (prev === "in_progress" ? "all" : "in_progress"))}
              className={cn(
                "rounded-xl bg-muted/40 border p-3 text-center transition-all hover:border-primary/40",
                statusFilter === "in_progress" ? "border-primary ring-2 ring-primary/20" : "border-border",
              )}
            >
              <p className="text-lg font-bold text-foreground">{stats.inProgress}</p>
              <p className="text-[10px] text-muted-foreground">{t.inProgress}</p>
            </button>
            <button
              type="button"
              onClick={() => setStatusFilter((prev) => (prev === "memorized" ? "all" : "memorized"))}
              className={cn(
                "rounded-xl bg-emerald-50 dark:bg-emerald-950/30 border p-3 text-center transition-all hover:border-emerald-400",
                statusFilter === "memorized" ? "border-emerald-600 ring-2 ring-emerald-500/20" : "border-emerald-100 dark:border-emerald-900",
              )}
            >
              <p className="text-lg font-bold text-emerald-700 dark:text-emerald-400">{stats.memorized}</p>
              <p className="text-[10px] text-muted-foreground">{t.memorized}</p>
            </button>
          </div>

          {ranges.length > 0 && (
            <div className="flex flex-wrap gap-1.5">
              {(["all", "memorized", "in_progress", "not_started"] as const).map((f) => (
                <button
                  key={f}
                  type="button"
                  onClick={() => setStatusFilter(f)}
                  className={cn(
                    "px-2.5 py-1 rounded-full text-[11px] font-semibold border transition-colors",
                    statusFilter === f
                      ? "bg-primary text-primary-foreground border-primary"
                      : "bg-card text-muted-foreground border-border hover:text-foreground",
                  )}
                >
                  {f === "all" ? (lang === "ar" ? "الكل" : "All") : statusLabel(f)}
                </button>
              ))}
            </div>
          )}

          <div className="space-y-2 pt-1 border-t border-border/60">
            <p className="text-xs font-semibold text-foreground">{t.addMemorization}</p>
            <Select value={surahId} onValueChange={setSurahId}>
              <SelectTrigger className="h-11 rounded-xl">
                <SelectValue placeholder={t.selectSurah} />
              </SelectTrigger>
              <SelectContent>
                {surahs.map((s) => (
                  <SelectItem key={s.id} value={String(s.id)}>
                    {s.id}. {lang === "ar" ? s.name : s.transliteration}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="text-[11px] text-muted-foreground mb-1 block">{t.fromAyah}</label>
                <Input
                  type="number"
                  min={1}
                  max={selectedSurah?.total_verses || 1}
                  value={fromAyah}
                  onChange={(e) => setFromAyah(e.target.value)}
                  className="h-11 rounded-xl"
                />
              </div>
              <div>
                <label className="text-[11px] text-muted-foreground mb-1 block">{t.toAyah}</label>
                <Input
                  type="number"
                  min={1}
                  max={selectedSurah?.total_verses || 1}
                  value={toAyah}
                  onChange={(e) => setToAyah(e.target.value)}
                  className="h-11 rounded-xl"
                />
              </div>
            </div>
            <Button onClick={() => void handleAddRange()} disabled={saving || !selectedSurah || !user} className="w-full h-11 rounded-xl gold-gradient-bg text-primary-foreground">
              <Plus size={16} className={lang === "ar" ? "ml-2" : "mr-2"} />
              {t.addMemorization}
            </Button>
          </div>
        </CardContent>
      </Card>

      <div className="space-y-3">
        {activeLoopRange && (
          <Card className="border-primary/40 bg-primary/5 shadow-md" data-testid="memorization-loop-player">
            <CardContent className="p-4 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-primary flex items-center gap-1.5">
                    <Repeat size={13} />
                    {lang === "ar" ? "تكرار الحفظ المتواصل" : "Memorization Range Loop"}
                  </p>
                  <p className="text-sm font-semibold text-foreground truncate">
                    {lang === "ar" ? activeLoopRange.surahName : activeLoopRange.surahTransliteration} ·{" "}
                    {lang === "ar"
                      ? `الآيات ${activeLoopRange.fromAyah} - ${activeLoopRange.toAyah}`
                      : `Ayahs ${activeLoopRange.fromAyah}–${activeLoopRange.toAyah}`}
                  </p>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <Button
                    size="sm"
                    variant="outline"
                    className="rounded-xl h-9"
                    onClick={() => void loopAudio.togglePlay()}
                  >
                    {loopAudio.isPlaying ? <Pause size={14} /> : <Play size={14} fill="currentColor" />}
                    <span className="ml-1 text-xs">{loopAudio.isPlaying ? (lang === "ar" ? "إيقاف مؤقت" : "Pause") : (lang === "ar" ? "تشغيل" : "Play")}</span>
                  </Button>
                  <Button
                    size="sm"
                    variant="destructive"
                    className="rounded-xl h-9"
                    onClick={stopRangeLoop}
                  >
                    <Square size={12} fill="currentColor" />
                    <span className="ml-1 text-xs">{lang === "ar" ? "إنهاء" : "Stop"}</span>
                  </Button>
                </div>
              </div>

              {loopAudio.currentAyah && (
                <p className="font-amiri text-xl leading-loose text-right text-foreground bg-card/80 rounded-xl p-3 border border-border" dir="rtl">
                  {loopAudio.currentAyah.text}
                </p>
              )}

              <div className="flex flex-wrap items-center gap-1.5">
                {loopPlaylist.map((item) => {
                  const isCurrent = loopAudio.currentAyah?.ayah === item.ayah;
                  return (
                    <button
                      key={item.ayah}
                      type="button"
                      onClick={() => loopAudio.playAyah(item.surahId, item.ayah, true)}
                      className={cn(
                        "px-2.5 py-1 rounded-lg text-xs font-semibold transition-colors",
                        isCurrent
                          ? "bg-primary text-primary-foreground"
                          : "bg-card border border-border text-muted-foreground hover:text-foreground",
                      )}
                    >
                      {item.ayah}
                    </button>
                  );
                })}
                <button
                  type="button"
                  onClick={() => loopAudio.cycleRepeatMode()}
                  className="ml-auto px-2.5 py-1 rounded-lg text-[11px] font-semibold bg-secondary text-foreground hover:bg-secondary/80"
                >
                  {loopAudio.repeatMode === "ayah"
                    ? (lang === "ar" ? "تكرار آية واحدة" : "Mode: Single Ayah")
                    : (lang === "ar" ? "تكرار النطاق كاملًا" : "Mode: Full Range Loop")}
                </button>
              </div>
            </CardContent>
          </Card>
        )}

        {loading ? (
          <div className="card-elevated py-8 text-center text-sm text-muted-foreground">{t.loading}</div>
        ) : filteredRanges.length === 0 ? (
          <div className="card-elevated py-8 text-center text-sm text-muted-foreground">
            {ranges.length === 0
              ? t.noMemorizationRanges
              : (lang === "ar" ? "لا توجد نطاقات بهذه الحالة." : "No ranges in this status yet.")}
          </div>
        ) : (
          filteredRanges.map((range) => {
            const showAyahList = statusFilter !== "all" || Boolean(expandedRangeIds[range.id]);
            const rangeVerses = showAyahList ? getRangeVerses(range) : [];
            return (
            <Card key={range.id} className="border-border/70">
              <CardContent className="p-4 space-y-3">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="font-semibold text-foreground text-sm truncate">
                      {range.surahId}. {lang === "ar" ? range.surahName : range.surahTransliteration}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {t.ayahRange}: {range.fromAyah} - {range.toAyah}
                    </p>
                  </div>
                  <span className={cn("text-[10px] px-2 py-1 rounded-full border font-semibold whitespace-nowrap", statusStyles[range.status])}>
                    {statusLabel(range.status)}
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-2 text-[11px] text-muted-foreground">
                  <div className="rounded-lg bg-muted/30 px-2.5 py-2">
                    <p className="font-medium text-foreground">{range.memorizedSessions || 0}</p>
                    <p>{t.memorizationSessions}</p>
                  </div>
                  <div className="rounded-lg bg-muted/30 px-2.5 py-2">
                    <p className="font-medium text-foreground">{range.revisionSessions || 0}</p>
                    <p>{t.revisionSessions}</p>
                  </div>
                  <div className="rounded-lg bg-muted/30 px-2.5 py-2">
                    <p className="font-medium text-foreground">{formatDate(range.lastMemorizedAt)}</p>
                    <p>{t.lastMemorized}</p>
                  </div>
                  <div className="rounded-lg bg-muted/30 px-2.5 py-2">
                    <p className="font-medium text-foreground">{formatDate(range.lastRevisedAt)}</p>
                    <p>{t.lastRevised}</p>
                  </div>
                </div>

                <div className="flex flex-wrap gap-2">
                  <Button size="sm" variant="outline" className="rounded-lg h-9" onClick={() => void handleStatus(range, "in_progress")}>
                    <Clock3 size={14} className={lang === "ar" ? "ml-1.5" : "mr-1.5"} />{t.inProgress}
                  </Button>
                  <Button size="sm" variant="outline" className="rounded-lg h-9" onClick={() => void handleStatus(range, "memorized")}>
                    <CheckCircle2 size={14} className={lang === "ar" ? "ml-1.5" : "mr-1.5"} />{t.memorized}
                  </Button>
                  <Button size="sm" variant="outline" className="rounded-lg h-9" onClick={() => void handleStatus(range, "not_started")}>
                    <RotateCcw size={14} className={lang === "ar" ? "ml-1.5" : "mr-1.5"} />{t.notStarted}
                  </Button>
                </div>

                <div className="flex flex-wrap gap-2">
                  <Button
                    size="sm"
                    className={cn(
                      "rounded-lg h-9",
                      activeLoopRange?.id === range.id && loopAudio.isPlaying
                        ? "bg-amber-500 text-white hover:bg-amber-600"
                        : "bg-emerald-deep text-ivory hover:bg-emerald-deep/90",
                    )}
                    onClick={() => startRangeLoop(range)}
                  >
                    {activeLoopRange?.id === range.id && loopAudio.isPlaying ? (
                      <Pause size={14} className={lang === "ar" ? "ml-1.5" : "mr-1.5"} />
                    ) : (
                      <Repeat size={14} className={lang === "ar" ? "ml-1.5" : "mr-1.5"} />
                    )}
                    {activeLoopRange?.id === range.id && loopAudio.isPlaying
                      ? (lang === "ar" ? "إيقاف مؤقت" : "Pause Loop")
                      : (lang === "ar" ? "تلاوة وتكرار" : "Loop Range")}
                  </Button>
                  <Button size="sm" className="rounded-lg h-9 bg-primary/10 text-primary hover:bg-primary/15" variant="ghost" onClick={() => void handleMemorizationSession(range)}>
                    <Brain size={14} className={lang === "ar" ? "ml-1.5" : "mr-1.5"} />{t.recordMemorization}
                  </Button>
                  <Button size="sm" className="rounded-lg h-9 bg-emerald-50 text-emerald-700 hover:bg-emerald-100" variant="ghost" onClick={() => void handleRevisionSession(range)}>
                    <CheckCircle2 size={14} className={lang === "ar" ? "ml-1.5" : "mr-1.5"} />{t.recordRevision}
                  </Button>
                  <Button size="sm" className="rounded-lg h-9" variant="outline" onClick={() => openInReader(range)}>
                    <BookOpen size={14} className={lang === "ar" ? "ml-1.5" : "mr-1.5"} />{t.openInReader}
                  </Button>
                  <Button size="sm" className="rounded-lg h-9" variant="outline" onClick={() => toggleRangeExpand(range.id)}>
                    {showAyahList ? (lang === "ar" ? "إخفاء الآيات" : "Hide Ayahs") : (lang === "ar" ? "عرض الآيات" : "View Ayahs")}
                  </Button>
                  <Button size="sm" className="rounded-lg h-9 text-destructive hover:text-destructive" variant="ghost" onClick={() => void handleDelete(range)}>
                    <Trash2 size={14} className={lang === "ar" ? "ml-1.5" : "mr-1.5"} />{t.deleteRange}
                  </Button>
                </div>

                {showAyahList && rangeVerses.length > 0 && (
                  <div className="mt-2 pt-3 border-t border-border/60 space-y-1.5 max-h-64 overflow-y-auto" dir="rtl">
                    {rangeVerses.map((v) => (
                      <div
                        key={v.id}
                        className="rounded-xl bg-muted/30 px-3 py-2 text-right font-amiri text-base leading-relaxed text-foreground flex items-start justify-between gap-2"
                      >
                        <span>{v.text}</span>
                        <span className="shrink-0 text-xs font-sans font-bold text-primary bg-primary/10 px-2 py-0.5 rounded-full mt-1">
                          {range.surahId}:{v.id}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
            );
          })
        )}
      </div>
    </div>
  );
}
