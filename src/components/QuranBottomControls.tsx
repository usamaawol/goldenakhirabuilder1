import React, { useState } from "react";
import {
  Play, Pause, Square, SkipForward, SkipBack,
  Repeat, Repeat1, Loader2, Menu, ChevronUp,
  ChevronDown, Music2, X, WifiOff,
} from "lucide-react";
import { useLang } from "@/contexts/langContext";
import { cn } from "@/lib/utils";
import { Slider } from "@/components/ui/slider";
import { QURAN_RECITERS } from "@/hooks/useQuranAudio";
import type { RepeatMode } from "@/hooks/useQuranAudio";

interface QuranBottomControlsProps {
  audio: {
    currentAyah: { surahId: number; ayah: number; surahName: string; transliteration: string } | null;
    isPlaying: boolean;
    isLoading: boolean;
    currentTime: number;
    duration: number;
    repeatMode: RepeatMode;
    reciterId: string;
    error?: string | null;
    playlistLength?: number;
    currentIndex: number;
    togglePlay: () => void;
    nextAyah: () => void;
    prevAyah: () => void;
    seek: (t: number) => void;
    cycleRepeatMode: () => void;
    setReciter: (id: string) => void;
    stop?: () => void;
  };
  currentPage: number;
  totalPages?: number;
  isOpen?: boolean;
  isOnline?: boolean;
  onDismiss?: () => void;
  onOpenDownloads?: () => void;
  onOpenSidebar: () => void;
  onPrevPage: () => void;
  onNextPage: () => void;
}

function fmt(s: number) {
  if (!Number.isFinite(s) || s < 0) return "0:00";
  const m = Math.floor(s / 60);
  const sec = Math.floor(s % 60);
  return `${m}:${sec.toString().padStart(2, "0")}`;
}

export default function QuranBottomControls({
  audio,
  currentPage,
  totalPages = 604,
  isOpen = true,
  isOnline = true,
  onDismiss,
  onOpenDownloads,
  onOpenSidebar,
  onPrevPage,
  onNextPage,
}: QuranBottomControlsProps) {
  const { t, lang } = useLang();
  const [showReciter, setShowReciter] = useState(false);

  const RepeatIcon = audio.repeatMode === "ayah" ? Repeat1 : Repeat;
  const repeatActive = audio.repeatMode !== "off";
  const currentReciter = QURAN_RECITERS.find((r) => r.id === audio.reciterId);

  return (
    <>
      {/* Reciter picker sheet / dialog */}
      {showReciter && (
        <div
          className="fixed inset-0 z-[60] bg-black/50 backdrop-blur-sm flex items-end sm:items-center sm:justify-center p-0 sm:p-4"
          onClick={() => setShowReciter(false)}
        >
          <div
            className="w-full sm:max-w-md bg-card border border-border rounded-t-3xl sm:rounded-3xl p-5 space-y-3 shadow-2xl max-h-[80vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-2">
              <h3 className="text-sm font-bold text-foreground flex items-center gap-2">
                <Music2 size={16} className="text-primary" />
                {t.selectReciter || "Select Reciter"}
              </h3>
              <button
                type="button"
                onClick={() => setShowReciter(false)}
                aria-label={lang === "ar" ? "إغلاق" : "Close"}
                className="p-1.5 rounded-full bg-secondary hover:bg-muted transition-colors"
              >
                <X size={16} className="text-muted-foreground" />
              </button>
            </div>
            {QURAN_RECITERS.map((r) => (
              <button
                key={r.id}
                type="button"
                onClick={() => { audio.setReciter(r.id); setShowReciter(false); }}
                className={cn(
                  "w-full flex items-center justify-between px-4 py-3 rounded-2xl border transition-all text-start",
                  audio.reciterId === r.id
                    ? "border-primary bg-primary/10 text-primary"
                    : "border-border text-foreground hover:bg-secondary/60"
                )}
              >
                <div>
                  <p className="text-sm font-semibold">{r.name}</p>
                  <p className="text-xs text-muted-foreground font-amiri">{r.nameAr}</p>
                </div>
                {audio.reciterId === r.id && (
                  <div className="w-2.5 h-2.5 rounded-full bg-primary shrink-0" />
                )}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Sticky bottom audio & reading bar — sits below content without overlapping */}
      {isOpen && (
        <div
          data-testid="ayah-audio-player"
          className="sticky bottom-2 md:bottom-4 z-30 mt-2.5 md:mt-4 pb-1 safe-bottom pointer-events-none px-1.5 sm:px-0"
        >
          <div className="max-w-2xl mx-auto pointer-events-auto">
            <div className="bg-card/95 backdrop-blur-xl border border-border/80 rounded-[1.5rem] sm:rounded-[2rem] shadow-2xl premium-shadow px-3 sm:px-4 pt-2.5 pb-2.5 sm:pt-3 sm:pb-3 space-y-2">
              {/* Contextual Surah & Ayah header + Dismiss */}
              <div className="flex items-center justify-between gap-2 px-1">
                <div className="flex items-center gap-2 min-w-0">
                  <span className="inline-flex items-center justify-center w-6 h-6 rounded-full bg-primary/12 text-primary text-[11px] font-bold shrink-0">
                    ♪
                  </span>
                  {audio.currentAyah ? (
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-foreground truncate">
                        {lang === "ar" ? audio.currentAyah.surahName : audio.currentAyah.transliteration}
                        {" · "}
                        {lang === "ar" ? `الآية ${audio.currentAyah.ayah}` : `Ayah ${audio.currentAyah.ayah}`}
                      </p>
                      <p className="text-[10px] text-muted-foreground truncate">
                        {currentReciter?.name ?? "Mishary Rashid Alafasy"} · {lang === "ar" ? "ص" : "P"}{currentPage}
                      </p>
                    </div>
                  ) : (
                    <p className="text-xs font-semibold text-muted-foreground truncate">
                      {lang === "ar" ? `صفحة ${currentPage}` : `Page ${currentPage}`}
                    </p>
                  )}
                </div>

                <div className="flex items-center gap-1 shrink-0">
                  {!isOnline && (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-700 dark:text-amber-400 text-[10px] font-semibold">
                      <WifiOff size={11} />
                      {lang === "ar" ? "بدون إنترنت" : "Offline"}
                    </span>
                  )}
                  {onDismiss && (
                    <button
                      type="button"
                      onClick={onDismiss}
                      aria-label={lang === "ar" ? "إغلاق مشغل الصوت" : "Dismiss audio player"}
                      className="w-8 h-8 rounded-full bg-secondary/70 hover:bg-secondary flex items-center justify-center text-muted-foreground hover:text-foreground transition-colors"
                    >
                      <X size={15} />
                    </button>
                  )}
                </div>
              </div>

              {/* Audio progress bar — inline timestamps so thumb never overlaps */}
              <div className="flex items-center gap-2.5 px-1">
                <span className="text-[10px] text-muted-foreground font-mono tabular-nums w-8 text-end shrink-0">
                  {fmt(audio.currentTime)}
                </span>
                <Slider
                  value={[Math.min(audio.currentTime, audio.duration || 0)]}
                  max={audio.duration > 0 ? audio.duration : 1}
                  step={0.1}
                  onValueChange={(v) => audio.seek(v[0] ?? 0)}
                  disabled={!audio.currentAyah || audio.duration <= 0}
                  className="flex-1"
                />
                <span className="text-[10px] text-muted-foreground font-mono tabular-nums w-8 shrink-0">
                  {fmt(audio.duration)}
                </span>
              </div>

              {/* Main control row */}
              <div className="flex items-center justify-between gap-1 sm:gap-2">
                <div className="flex items-center gap-1 sm:gap-1.5">
                  {/* Sidebar toggle */}
                  <button
                    type="button"
                    onClick={onOpenSidebar}
                    aria-label={lang === "ar" ? "فتح قائمة القرآن" : "Open Quran menu"}
                    className="w-9 h-9 rounded-full bg-primary/10 flex items-center justify-center text-primary hover:bg-primary/20 transition-colors shrink-0"
                  >
                    <Menu size={17} />
                  </button>

                  {/* Page navigation — previous */}
                  <button
                    type="button"
                    onClick={onPrevPage}
                    disabled={currentPage <= 1}
                    className="w-8 h-8 rounded-full flex items-center justify-center text-muted-foreground hover:text-foreground disabled:opacity-30 transition-colors shrink-0"
                    aria-label={lang === "ar" ? "الصفحة السابقة" : "Previous page"}
                  >
                    {lang === "ar" ? <SkipForward size={16} /> : <SkipBack size={16} />}
                  </button>
                </div>

                <div className="flex items-center gap-1 sm:gap-1.5">
                  {/* Ayah prev */}
                  <button
                    type="button"
                    onClick={audio.prevAyah}
                    className="w-8 h-8 rounded-full flex items-center justify-center text-muted-foreground hover:text-foreground transition-colors shrink-0"
                    aria-label={t.previousAyah || "Previous ayah"}
                  >
                    {lang === "ar" ? <ChevronDown size={18} /> : <ChevronUp size={18} />}
                  </button>

                  {/* Play/Pause */}
                  <button
                    type="button"
                    onClick={audio.togglePlay}
                    className="w-11 h-11 rounded-full bg-emerald-deep dark:bg-primary flex items-center justify-center text-ivory dark:text-primary-foreground shadow-lg shadow-emerald-deep/20 dark:shadow-primary/20 hover:scale-105 active:scale-95 transition-all shrink-0"
                    aria-label={audio.isPlaying ? (t.pauseAudio || "Pause") : (t.playAudio || "Play")}
                  >
                    {audio.isLoading ? (
                      <Loader2 size={19} className="animate-spin" />
                    ) : audio.isPlaying ? (
                      <Pause size={19} fill="currentColor" />
                    ) : (
                      <Play size={19} fill="currentColor" className="ml-0.5" />
                    )}
                  </button>

                  {/* Stop */}
                  {audio.stop && (
                    <button
                      type="button"
                      onClick={audio.stop}
                      disabled={!audio.currentAyah && !audio.isPlaying}
                      className="w-8 h-8 rounded-full flex items-center justify-center text-muted-foreground hover:text-destructive disabled:opacity-30 transition-colors shrink-0"
                      aria-label={lang === "ar" ? "إيقاف" : "Stop"}
                    >
                      <Square size={14} fill="currentColor" />
                    </button>
                  )}

                  {/* Ayah next */}
                  <button
                    type="button"
                    onClick={audio.nextAyah}
                    className="w-8 h-8 rounded-full flex items-center justify-center text-muted-foreground hover:text-foreground transition-colors shrink-0"
                    aria-label={t.nextAyah || "Next ayah"}
                  >
                    {lang === "ar" ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
                  </button>
                </div>

                <div className="flex items-center gap-1 sm:gap-1.5">
                  {/* Page navigation — next */}
                  <button
                    type="button"
                    onClick={onNextPage}
                    disabled={currentPage >= totalPages}
                    className="w-8 h-8 rounded-full flex items-center justify-center text-muted-foreground hover:text-foreground disabled:opacity-30 transition-colors shrink-0"
                    aria-label={lang === "ar" ? "الصفحة التالية" : "Next page"}
                  >
                    {lang === "ar" ? <SkipBack size={16} /> : <SkipForward size={16} />}
                  </button>

                  {/* Repeat */}
                  <button
                    type="button"
                    onClick={audio.cycleRepeatMode}
                    className={cn(
                      "w-8 h-8 rounded-full flex items-center justify-center transition-colors shrink-0",
                      repeatActive ? "text-primary bg-primary/10" : "text-muted-foreground hover:text-foreground"
                    )}
                    aria-label={t.repeatOff || "Repeat"}
                  >
                    <RepeatIcon size={15} />
                  </button>

                  {/* Reciter button */}
                  <button
                    type="button"
                    onClick={() => setShowReciter(true)}
                    className="flex items-center gap-1 px-2 sm:px-2.5 py-1.5 rounded-2xl bg-secondary/70 hover:bg-secondary transition-colors shrink-0"
                    aria-label={t.selectReciter || "Select reciter"}
                  >
                    <Music2 size={13} className="text-primary" />
                    <span className="text-[10px] font-bold text-foreground max-w-[60px] truncate hidden sm:block">
                      {currentReciter?.name.split(" ")[0] ?? "Reciter"}
                    </span>
                  </button>
                </div>
              </div>

              {/* Playback error feedback */}
              {audio.error && (
                <div role="alert" className="flex flex-wrap items-center justify-center gap-2 pt-0.5 px-2 text-[11px] text-destructive">
                  <span>
                    {audio.error === "autoplay-blocked"
                      ? (lang === "ar" ? "اضغط تشغيل لبدء التلاوة" : "Tap Play to start audio")
                      : (lang === "ar" ? "تعذّر تشغيل التلاوة. تحقق من الاتصال أو أعد المحاولة." : "Audio unavailable. Check connection and tap Play to retry.")}
                  </span>
                  {onOpenDownloads && (
                    <button
                      type="button"
                      onClick={onOpenDownloads}
                      className="underline font-semibold text-primary hover:text-primary/80"
                    >
                      {lang === "ar" ? "التحميلات" : "Downloads"}
                    </button>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
