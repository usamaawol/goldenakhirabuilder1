import React, { useState } from "react";
import {
  Play, Pause, SkipForward, SkipBack,
  Repeat, Repeat1, Loader2, Menu, ChevronUp,
  ChevronDown, Music2, X,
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
  };
  currentPage: number;
  totalPages?: number;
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
  audio, currentPage, totalPages = 604, onOpenSidebar, onPrevPage, onNextPage,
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
      <div className="sticky bottom-2 md:bottom-4 z-30 mt-3 md:mt-5 pb-1 safe-bottom pointer-events-none">
        <div className="max-w-2xl mx-auto pointer-events-auto">
          <div className="bg-card/95 backdrop-blur-xl border border-border/80 rounded-[1.75rem] sm:rounded-[2rem] shadow-2xl premium-shadow px-3 sm:px-4 pt-2 pb-2.5 sm:pt-2.5 sm:pb-3 space-y-1.5 sm:space-y-2">
            {/* Audio progress bar — inline timestamps so thumb never overlaps */}
            <div className="flex items-center gap-2.5 px-2">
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
                  className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center text-primary hover:bg-primary/20 transition-colors shrink-0"
                >
                  <Menu size={19} />
                </button>

                {/* Page navigation — previous */}
                <button
                  type="button"
                  onClick={onPrevPage}
                  disabled={currentPage <= 1}
                  className="w-9 h-9 rounded-full flex items-center justify-center text-muted-foreground hover:text-foreground disabled:opacity-30 transition-colors shrink-0"
                  aria-label={lang === "ar" ? "الصفحة السابقة" : "Previous page"}
                >
                  {lang === "ar" ? <SkipForward size={17} /> : <SkipBack size={17} />}
                </button>
              </div>

              <div className="flex items-center gap-1 sm:gap-2">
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
                  className="w-12 h-12 rounded-full bg-emerald-deep dark:bg-primary flex items-center justify-center text-ivory dark:text-primary-foreground shadow-lg shadow-emerald-deep/20 dark:shadow-primary/20 hover:scale-105 active:scale-95 transition-all shrink-0"
                  aria-label={audio.isPlaying ? (t.pauseAudio || "Pause") : (t.playAudio || "Play")}
                >
                  {audio.isLoading ? (
                    <Loader2 size={20} className="animate-spin" />
                  ) : audio.isPlaying ? (
                    <Pause size={20} fill="currentColor" />
                  ) : (
                    <Play size={20} fill="currentColor" className="ml-0.5" />
                  )}
                </button>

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
                  className="w-9 h-9 rounded-full flex items-center justify-center text-muted-foreground hover:text-foreground disabled:opacity-30 transition-colors shrink-0"
                  aria-label={lang === "ar" ? "الصفحة التالية" : "Next page"}
                >
                  {lang === "ar" ? <SkipBack size={17} /> : <SkipForward size={17} />}
                </button>

                {/* Repeat */}
                <button
                  type="button"
                  onClick={audio.cycleRepeatMode}
                  className={cn(
                    "w-9 h-9 rounded-full flex items-center justify-center transition-colors shrink-0",
                    repeatActive ? "text-primary bg-primary/10" : "text-muted-foreground hover:text-foreground"
                  )}
                  aria-label={t.repeatOff || "Repeat"}
                >
                  <RepeatIcon size={16} />
                </button>

                {/* Reciter button */}
                <button
                  type="button"
                  onClick={() => setShowReciter(true)}
                  className="flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-2xl bg-secondary/70 hover:bg-secondary transition-colors shrink-0"
                  aria-label={t.selectReciter || "Select reciter"}
                >
                  <Music2 size={13} className="text-primary" />
                  <span className="text-[10px] font-bold text-foreground max-w-[64px] truncate hidden sm:block">
                    {currentReciter?.name.split(" ")[0] ?? "Reciter"}
                  </span>
                </button>
              </div>
            </div>

            {/* Now playing + page indicator */}
            {audio.currentAyah && (
              <div className="flex items-center justify-center gap-3 pt-0.5 px-2">
                <span className="text-[10px] text-muted-foreground truncate max-w-[220px]">
                  ♪ {lang === "ar" ? audio.currentAyah.surahName : audio.currentAyah.transliteration}
                  {" "}:{audio.currentAyah.ayah}
                </span>
                <span className="text-[9px] font-bold text-muted-foreground/70 uppercase shrink-0">
                  {lang === "ar" ? "ص" : "P"}{currentPage}
                </span>
              </div>
            )}

            {/* Playback error feedback */}
            {audio.error && (
              <div role="alert" className="flex items-center justify-center gap-2 pt-0.5 px-2 text-[11px] text-destructive">
                <span>
                  {audio.error === "autoplay-blocked"
                    ? (lang === "ar" ? "اضغط تشغيل لبدء التلاوة" : "Tap Play to start audio")
                    : (lang === "ar" ? "تعذّر تشغيل التلاوة. تحقق من الاتصال أو أعد المحاولة." : "Audio unavailable. Check connection and tap Play to retry.")}
                </span>
              </div>
            )}
          </div>
        </div>
      </div>
    </>
  );
}
