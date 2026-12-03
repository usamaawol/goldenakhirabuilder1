import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  CloudOff,
  Download,
  HardDrive,
  Pause,
  Play,
  RefreshCw,
  Trash2,
  Wifi,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { useLang } from "@/contexts/langContext";
import { QURAN_RECITERS } from "@/hooks/useQuranAudio";
import {
  downloadFullQuranAudio,
  downloadSurahAudio,
  getNetworkSpeedProfile,
  getQuranAudioStorageStats,
  getStorageEstimate,
  removeSurahAudio,
  requestPersistentStorage,
  warmQuranOfflineCache,
} from "@/lib/offlineQuranService";
import {
  getAllAudioDownloadRecords,
  type AudioDownloadStatus,
  type SurahAudioDownloadRecord,
} from "@/lib/quranOfflineDb";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { cn } from "@/lib/utils";

interface SurahItem {
  id: number;
  name: string;
  transliteration: string;
  total_verses: number;
  verses: { id: number; text: string }[];
}

interface QuranDownloadManagerProps {
  quranData: SurahItem[];
  reciterId: string;
  onSelectReciter: (reciterId: string) => void;
  isOnline: boolean;
  quranTextReady: boolean | null;
  onRefreshStatus: () => void;
  pendingSyncCount: number;
  onSyncNow: () => void;
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export default function QuranDownloadManager({
  quranData,
  reciterId,
  onSelectReciter,
  isOnline,
  quranTextReady,
  onRefreshStatus,
  pendingSyncCount,
  onSyncNow,
}: QuranDownloadManagerProps) {
  const { lang, dir } = useLang();
  const isAr = lang === "ar";

  const [records, setRecords] = useState<SurahAudioDownloadRecord[]>([]);
  const [audioStats, setAudioStats] = useState({ cachedFiles: 0, estimatedBytes: 0 });
  const [storageEstimate, setStorageEstimate] = useState<{ usage?: number; quota?: number } | null>(null);
  const [persisted, setPersisted] = useState<boolean | null>(null);
  const [surahFilter, setSurahFilter] = useState("");
  const [activeSurahs, setActiveSurahs] = useState<Record<number, { done: number; total: number }>>({});
  const [fullQuranProgress, setFullQuranProgress] = useState<{ done: number; total: number } | null>(null);
  const [confirmFullDownload, setConfirmFullDownload] = useState(false);

  const surahAbortMapRef = useRef<Map<number, AbortController>>(new Map());
  const surahPauseSetRef = useRef<Set<number>>(new Set());
  const fullAbortRef = useRef<AbortController | null>(null);
  const fullPauseRef = useRef(false);
  const speedProfile = getNetworkSpeedProfile();

  const refreshAll = useCallback(async () => {
    const [recs, stats, est] = await Promise.all([
      getAllAudioDownloadRecords(),
      getQuranAudioStorageStats(),
      getStorageEstimate(),
    ]);
    setRecords(recs);
    setAudioStats(stats);
    setStorageEstimate(est);
    if (typeof navigator !== "undefined" && navigator.storage?.persisted) {
      navigator.storage.persisted().then(setPersisted).catch(() => {});
    }
  }, []);

  useEffect(() => {
    void refreshAll();
  }, [refreshAll]);

  const recordBySurah = useMemo(() => {
    const map = new Map<number, SurahAudioDownloadRecord>();
    for (const r of records) {
      if (r.reciterId === reciterId) {
        map.set(r.surahId, r);
      }
    }
    return map;
  }, [records, reciterId]);

  const downloadedSurahsCount = useMemo(
    () => Array.from(recordBySurah.values()).filter((r) => r.status === "downloaded").length,
    [recordBySurah],
  );

  const failedSurahs = useMemo(
    () => Array.from(recordBySurah.values()).filter((r) => r.status === "failed"),
    [recordBySurah],
  );

  const filteredSurahs = useMemo(() => {
    const q = surahFilter.trim().toLowerCase();
    if (!q) return quranData;
    return quranData.filter(
      (s) =>
        s.name.includes(surahFilter.trim()) ||
        s.transliteration.toLowerCase().includes(q) ||
        String(s.id) === q,
    );
  }, [quranData, surahFilter]);

  const handleDownloadSurah = async (surahId: number) => {
    if (!isOnline) {
      toast.error(isAr ? "أنت غير متصل بالإنترنت." : "Connect to the internet to download audio.");
      return;
    }
    if (surahAbortMapRef.current.has(surahId)) return;

    const controller = new AbortController();
    surahAbortMapRef.current.set(surahId, controller);
    surahPauseSetRef.current.delete(surahId);
    const totalVerses = quranData.find((s) => s.id === surahId)?.verses.length ?? 0;
    setActiveSurahs((prev) => ({ ...prev, [surahId]: { done: 0, total: totalVerses } }));

    const res = await downloadSurahAudio(
      reciterId,
      surahId,
      quranData,
      (done, total) => {
        setActiveSurahs((prev) => ({ ...prev, [surahId]: { done, total } }));
      },
      controller.signal,
      () => surahPauseSetRef.current.has(surahId),
    );

    surahAbortMapRef.current.delete(surahId);
    surahPauseSetRef.current.delete(surahId);
    setActiveSurahs((prev) => {
      const next = { ...prev };
      delete next[surahId];
      return next;
    });
    await refreshAll();
    onRefreshStatus();

    if (res.ok) {
      toast.success(isAr ? `تم تحميل السورة ${surahId} للاستماع بدون إنترنت` : `Surah ${surahId} downloaded for offline playback`);
    } else if (res.status === "paused") {
      toast.info(isAr ? "تم إيقاف التحميل مؤقتاً" : "Download paused");
    } else if (res.error === "storage-low") {
      toast.error(isAr ? "مساحة التخزين غير كافية" : "Device storage is too low");
    } else if (res.error !== "cancelled") {
      toast.error(isAr ? "فشل التحميل — يمكنك إعادة المحاولة" : "Download failed — you can retry");
    }
  };

  const handlePauseOrCancelSurah = (surahId: number, pause: boolean) => {
    if (pause) surahPauseSetRef.current.add(surahId);
    else surahPauseSetRef.current.delete(surahId);
    surahAbortMapRef.current.get(surahId)?.abort();
  };

  const handlePauseOrCancelFull = (pause: boolean) => {
    fullPauseRef.current = pause;
    fullAbortRef.current?.abort();
  };

  const handleDeleteSurah = async (surahId: number) => {
    await removeSurahAudio(reciterId, surahId, quranData);
    await refreshAll();
    onRefreshStatus();
    toast.success(isAr ? "تم حذف ملفات الصوت فقط (بياناتك محفوظة)" : "Audio removed (bookmarks & progress preserved)");
  };

  const handleDownloadFullQuran = async () => {
    if (!isOnline) {
      toast.error(isAr ? "أنت غير متصل بالإنترنت." : "Internet connection required to download.");
      return;
    }
    setConfirmFullDownload(false);
    fullAbortRef.current?.abort();
    const controller = new AbortController();
    fullAbortRef.current = controller;
    fullPauseRef.current = false;
    setFullQuranProgress({ done: 0, total: quranData.length });

    const res = await downloadFullQuranAudio(
      reciterId,
      quranData,
      (done, total) => {
        setFullQuranProgress({ done, total });
      },
      controller.signal,
      () => fullPauseRef.current,
    );

    setFullQuranProgress(null);
    await refreshAll();
    onRefreshStatus();

    if (res.ok) {
      toast.success(isAr ? "تم تحميل القرآن الكريم كاملاً لهذا القارئ!" : "Complete Quran audio downloaded for offline use!");
    } else if (res.error !== "cancelled") {
      toast.error(isAr ? "توقف التحميل الكامل — يمكنك الاستئناف لاحقاً" : "Full Quran download interrupted — resume anytime");
    }
  };

  const handleRequestPersist = async () => {
    const granted = await requestPersistentStorage();
    setPersisted(granted);
    if (granted) {
      toast.success(isAr ? "تم تفعيل التخزين الدائم" : "Persistent storage granted");
    } else {
      toast.info(isAr ? "المتصفح لم يمنح التخزين الدائم تلقائياً" : "Browser manages storage persistence automatically");
    }
  };

  const handleWarmQuranText = async () => {
    const ok = await warmQuranOfflineCache();
    onRefreshStatus();
    if (ok) toast.success(isAr ? "نص القرآن جاهز بدون إنترنت" : "Quran text cached for offline reading");
    else toast.error(isAr ? "تعذر تحديث ذاكرة النص" : "Could not cache Quran text");
  };

  const statusBadge = (status: AudioDownloadStatus | undefined) => {
    switch (status) {
      case "downloaded":
        return (
          <span className="inline-flex items-center gap-1 text-[10px] font-semibold px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-700 dark:text-emerald-400">
            <CheckCircle2 size={11} /> {isAr ? "متاح بدون إنترنت" : "Downloaded"}
          </span>
        );
      case "downloading":
        return (
          <span className="inline-flex items-center gap-1 text-[10px] font-semibold px-2 py-0.5 rounded-full bg-primary/15 text-primary">
            <Download size={11} className="animate-bounce" /> {isAr ? "جارٍ التحميل" : "Downloading"}
          </span>
        );
      case "paused":
        return (
          <span className="inline-flex items-center gap-1 text-[10px] font-semibold px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-700 dark:text-amber-400">
            <Pause size={11} /> {isAr ? "متوقف مؤقتاً" : "Paused"}
          </span>
        );
      case "failed":
        return (
          <span className="inline-flex items-center gap-1 text-[10px] font-semibold px-2 py-0.5 rounded-full bg-destructive/15 text-destructive">
            <AlertTriangle size={11} /> {isAr ? "فشل التحميل" : "Download failed"}
          </span>
        );
      default:
        return (
          <span className="text-[10px] font-medium px-2 py-0.5 rounded-full bg-muted text-muted-foreground">
            {isAr ? "يتطلب التحميل" : "Download required"}
          </span>
        );
    }
  };

  return (
    <div className="space-y-4 pb-24" dir={dir}>
      {/* Connection, Quran Text & Sync Overview */}
      <Card className="border-primary/20">
        <CardContent className="p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              {isOnline ? (
                <Wifi size={18} className="text-emerald-600" />
              ) : (
                <CloudOff size={18} className="text-amber-600" />
              )}
              <div>
                <h2 className="text-sm font-bold text-foreground">
                  {isAr ? "مدير التحميل للعمل بدون إنترنت" : "Offline Quran Download Manager"}
                </h2>
                <p className="text-xs text-muted-foreground">
                  {isOnline
                    ? (isAr ? "متصل بالإنترنت — يمكنك تحميل السور الآن" : "Online — ready to download audio & sync")
                    : (isAr ? "وضع عدم الاتصال — المحتوى المحمّل متاح بالكامل" : "Offline mode — downloaded content remains playable")}
                </p>
              </div>
            </div>

            {pendingSyncCount > 0 && (
              <Button size="sm" variant="outline" className="rounded-xl text-xs gap-1" onClick={onSyncNow}>
                <RefreshCw size={12} />
                {isAr ? `مزامنة معلّقة (${pendingSyncCount})` : `Sync pending (${pendingSyncCount})`}
              </Button>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs">
            <div className="rounded-2xl bg-muted/40 border border-border p-3 flex items-center justify-between gap-2">
              <div>
                <p className="font-semibold text-foreground">{isAr ? "نص القرآن والمصحف" : "Quran Text & Mushaf"}</p>
                <p className="text-[11px] text-muted-foreground">
                  {quranTextReady
                    ? (isAr ? "114 سورة · 604 صفحة متاحة" : "114 Surahs · 604 pages ready")
                    : (isAr ? "يتطلب التحميل" : "Not cached yet")}
                </p>
              </div>
              {quranTextReady ? (
                <CheckCircle2 size={16} className="text-emerald-600 shrink-0" />
              ) : (
                <Button size="sm" variant="outline" className="h-8 rounded-xl text-[11px]" onClick={() => void handleWarmQuranText()}>
                  {isAr ? "حفظ" : "Cache"}
                </Button>
              )}
            </div>

            <div className="rounded-2xl bg-muted/40 border border-border p-3">
              <p className="font-semibold text-foreground">{isAr ? "الصوتيات المحمّلة" : "Downloaded Audio"}</p>
              <p className="text-[11px] text-muted-foreground">
                {downloadedSurahsCount}/114 {isAr ? "سورة" : "Surahs"} · {audioStats.cachedFiles} {isAr ? "آية" : "ayahs"} ({formatBytes(audioStats.estimatedBytes)})
              </p>
            </div>

            <div className="rounded-2xl bg-muted/40 border border-border p-3 flex items-center justify-between gap-2">
              <div>
                <p className="font-semibold text-foreground flex items-center gap-1">
                  <HardDrive size={13} /> {isAr ? "مساحة الجهاز" : "Device Storage"}
                </p>
                <p className="text-[11px] text-muted-foreground">
                  {storageEstimate?.usage !== undefined && storageEstimate?.quota !== undefined
                    ? `${formatBytes(storageEstimate.usage)} / ${formatBytes(storageEstimate.quota)}`
                    : (isAr ? "التخزين المحلي نشط" : "Local storage active")}
                </p>
              </div>
              {persisted === false && (
                <Button size="sm" variant="ghost" className="h-8 rounded-xl text-[11px]" onClick={() => void handleRequestPersist()}>
                  {isAr ? "تثبيت" : "Persist"}
                </Button>
              )}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Reciter Selection & Full Quran Download */}
      <Card>
        <CardContent className="p-4 space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex-1">
              <label className="text-xs font-semibold text-muted-foreground block mb-1">
                {isAr ? "اختر القارئ" : "Selected Reciter"}
              </label>
              <Select value={reciterId} onValueChange={onSelectReciter}>
                <SelectTrigger className="h-10 rounded-xl">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {QURAN_RECITERS.map((r) => (
                    <SelectItem key={r.id} value={r.id}>
                      {isAr ? r.nameAr : r.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="sm:pt-5 flex items-center gap-2">
              {fullQuranProgress ? (
                <>
                  <Button size="sm" variant="outline" className="rounded-xl" onClick={() => handlePauseOrCancelFull(true)}>
                    <Pause size={14} className="mr-1" /> {isAr ? "إيقاف مؤقت" : "Pause"}
                  </Button>
                  <Button size="sm" variant="destructive" className="rounded-xl" onClick={() => handlePauseOrCancelFull(false)}>
                    <X size={14} className="mr-1" /> {isAr ? "إلغاء" : "Cancel"}
                  </Button>
                </>
              ) : (
                <Button
                  size="sm"
                  className="rounded-xl bg-emerald-deep text-ivory hover:bg-emerald-deep/90"
                  disabled={downloadedSurahsCount === 114}
                  onClick={() => setConfirmFullDownload(true)}
                >
                  <Download size={14} className="mr-1.5" />
                  {downloadedSurahsCount === 114
                    ? (isAr ? "القرآن محمّل بالكامل" : "Complete Quran Downloaded")
                    : (isAr ? "تحميل المصحف كاملاً" : "Download Complete Quran")}
                </Button>
              )}
            </div>
          </div>

          {confirmFullDownload && (
            <div className="rounded-2xl bg-amber-500/10 border border-amber-500/30 p-3 space-y-2">
              <p className="text-xs text-foreground flex items-start gap-2">
                <AlertTriangle size={16} className="text-amber-600 shrink-0 mt-0.5" />
                <span>
                  {isAr
                    ? "تنبيه المساحة: تحميل جميع السور الـ 114 (6,236 آية) قد يستهلك نحو 230–250 ميجابايت من مساحة جهازك. هل تريد المتابعة؟"
                    : "Storage warning: Downloading all 114 Surahs (6,236 ayahs) for this reciter requires ~230–250 MB of device storage. Continue?"}
                </span>
              </p>
              <div className="flex justify-end gap-2">
                <Button size="sm" variant="ghost" onClick={() => setConfirmFullDownload(false)}>
                  {isAr ? "إلغاء" : "Cancel"}
                </Button>
                <Button size="sm" className="bg-emerald-deep text-ivory" onClick={() => void handleDownloadFullQuran()}>
                  {isAr ? "تأكيد التحميل" : "Confirm Download"}
                </Button>
              </div>
            </div>
          )}

          {fullQuranProgress && (
            <div className="space-y-1">
              <div className="flex justify-between text-xs text-muted-foreground">
                <span>{isAr ? "تحميل المصحف كاملاً..." : "Downloading complete Quran..."}</span>
                <span>{fullQuranProgress.done} / {fullQuranProgress.total}</span>
              </div>
              <Progress value={(fullQuranProgress.done / Math.max(1, fullQuranProgress.total)) * 100} className="h-2" />
            </div>
          )}

          {failedSurahs.length > 0 && (
            <div className="rounded-2xl bg-destructive/10 border border-destructive/20 p-3 flex items-center justify-between gap-2 text-xs">
              <span className="text-destructive font-medium">
                {isAr ? `${failedSurahs.length} سورة فشل تحميلها` : `${failedSurahs.length} Surah download(s) failed`}
              </span>
              <Button size="sm" variant="outline" className="h-8 rounded-xl" onClick={() => void handleDownloadSurah(failedSurahs[0].surahId)}>
                <RefreshCw size={12} className="mr-1" /> {isAr ? "إعادة المحاولة" : "Retry"}
              </Button>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Per-Surah Download List */}
      <Card>
        <CardContent className="p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
            <span>
              {isAr
                ? `التحميل المتوازي التلقائي: ${speedProfile.concurrency} ملفات معاً (${speedProfile.tier === "fast" ? "اتصال سريع" : speedProfile.tier === "medium" ? "اتصال متوسط" : "اتصال بطيء"})`
                : `Speed-adaptive parallel download: ${speedProfile.concurrency} streams (${speedProfile.tier} connection)`}
            </span>
            {Object.keys(activeSurahs).length > 0 && (
              <span className="font-semibold text-primary">
                {isAr
                  ? `${Object.keys(activeSurahs).length} سورة قيد التحميل الآن`
                  : `${Object.keys(activeSurahs).length} downloading now`}
              </span>
            )}
          </div>
          <input
            value={surahFilter}
            onChange={(e) => setSurahFilter(e.target.value)}
            placeholder={isAr ? "ابحث عن سورة للتحميل..." : "Filter Surahs to download..."}
            className="w-full h-10 px-3 rounded-xl bg-muted/50 border border-border text-sm outline-none"
          />

          <div className="space-y-2 max-h-[55vh] overflow-y-auto pr-1">
            {filteredSurahs.map((s) => {
              const rec = recordBySurah.get(s.id);
              const activeProgress = activeSurahs[s.id];
              const isThisActive = Boolean(activeProgress);
              const status: AudioDownloadStatus = isThisActive ? "downloading" : (rec?.status ?? "not_downloaded");

              return (
                <div
                  key={s.id}
                  className="rounded-2xl border border-border bg-card p-3 flex flex-col gap-2"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-foreground truncate">
                        {s.id}. {isAr ? s.name : `${s.transliteration} · ${s.name}`}
                      </p>
                      <div className="flex flex-wrap items-center gap-2 mt-0.5">
                        <span className="text-[11px] text-muted-foreground">
                          {s.total_verses} {isAr ? "آية" : "ayahs"}
                        </span>
                        {statusBadge(status)}
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      {isThisActive ? (
                        <>
                          <Button size="sm" variant="outline" className="h-8 rounded-xl px-2.5" onClick={() => handlePauseOrCancelSurah(s.id, true)}>
                            <Pause size={13} />
                          </Button>
                          <Button size="sm" variant="ghost" className="h-8 rounded-xl px-2.5 text-destructive" onClick={() => handlePauseOrCancelSurah(s.id, false)}>
                            <X size={13} />
                          </Button>
                        </>
                      ) : status === "downloaded" ? (
                        <Button size="sm" variant="ghost" className="h-8 rounded-xl px-2.5 text-destructive hover:bg-destructive/10" onClick={() => void handleDeleteSurah(s.id)}>
                          <Trash2 size={14} />
                        </Button>
                      ) : status === "paused" ? (
                        <Button size="sm" variant="outline" className="h-8 rounded-xl text-xs gap-1" onClick={() => void handleDownloadSurah(s.id)}>
                          <Play size={12} fill="currentColor" /> {isAr ? "استئناف" : "Resume"}
                        </Button>
                      ) : status === "failed" ? (
                        <Button size="sm" variant="outline" className="h-8 rounded-xl text-xs gap-1" onClick={() => void handleDownloadSurah(s.id)}>
                          <RefreshCw size={12} /> {isAr ? "إعادة" : "Retry"}
                        </Button>
                      ) : (
                        <Button size="sm" variant="outline" className="h-8 rounded-xl text-xs gap-1" onClick={() => void handleDownloadSurah(s.id)}>
                          <Download size={12} /> {isAr ? "تحميل" : "Download"}
                        </Button>
                      )}
                    </div>
                  </div>

                  {isThisActive && activeProgress && (
                    <Progress value={(activeProgress.done / Math.max(1, activeProgress.total)) * 100} className="h-1.5" />
                  )}
                </div>
              );
            })}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
