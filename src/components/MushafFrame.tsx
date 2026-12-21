import React from "react";
import { cn } from "@/lib/utils";

interface MushafFrameProps {
  children: React.ReactNode;
  pageNumber: number;
  juzNumber?: number;
  surahName?: string;
  className?: string;
  viewportRef?: React.RefObject<HTMLDivElement | null>;
  allowFallbackScroll?: boolean;
  onTapNext?: () => void;
  onTapPrev?: () => void;
}

const ARABIC_DIGITS = ["٠", "١", "٢", "٣", "٤", "٥", "٦", "٧", "٨", "٩"];

export function toArabicDigits(num: number): string {
  return String(num)
    .split("")
    .map((ch) => (ch >= "0" && ch <= "9" ? ARABIC_DIGITS[Number(ch)] : ch))
    .join("");
}

const ARABIC_JUZ_NAMES = [
  "الجزء الأول",
  "الجزء الثاني",
  "الجزء الثالث",
  "الجزء الرابع",
  "الجزء الخامس",
  "الجزء السادس",
  "الجزء السابع",
  "الجزء الثامن",
  "الجزء التاسع",
  "الجزء العاشر",
  "الجزء الحادي عشر",
  "الجزء الثاني عشر",
  "الجزء الثالث عشر",
  "الجزء الرابع عشر",
  "الجزء الخامس عشر",
  "الجزء السادس عشر",
  "الجزء السابع عشر",
  "الجزء الثامن عشر",
  "الجزء التاسع عشر",
  "الجزء العشرون",
  "الجزء الحادي والعشرون",
  "الجزء الثاني والعشرون",
  "الجزء الثالث والعشرون",
  "الجزء الرابع والعشرون",
  "الجزء الخامس والعشرون",
  "الجزء السادس والعشرون",
  "الجزء السابع والعشرون",
  "الجزء الثامن والعشرون",
  "الجزء التاسع والعشرون",
  "الجزء الثلاثون",
];

export function getArabicJuzName(juzNumber?: number): string {
  if (!juzNumber || juzNumber < 1 || juzNumber > 30) return "";
  return ARABIC_JUZ_NAMES[juzNumber - 1];
}

export function formatSurahCartoucheName(surahName?: string): string {
  if (!surahName) return "";
  const trimmed = surahName.trim();
  return trimmed.startsWith("سورة") ? trimmed : `سورة ${trimmed}`;
}

/**
 * SVG cross-hatch tile used as the outer border pattern,
 * matching the geometric lattice border in the reference image.
 * Rendered as an inline data URI so there is no network request.
 */
const LATTICE_PATTERN_SVG = `<svg xmlns='http://www.w3.org/2000/svg' width='12' height='12'>
  <rect width='12' height='12' fill='none'/>
  <line x1='0' y1='0' x2='12' y2='12' stroke='%23C8973A' stroke-width='1.1' opacity='0.65'/>
  <line x1='12' y1='0' x2='0' y2='12' stroke='%23C8973A' stroke-width='1.1' opacity='0.65'/>
  <rect x='4' y='4' width='4' height='4' fill='%23C8973A' opacity='0.18'/>
</svg>`;
const LATTICE_DATA_URI = `url("data:image/svg+xml,${LATTICE_PATTERN_SVG}")`;

export default function MushafFrame({
  children,
  pageNumber,
  juzNumber,
  surahName,
  className,
  viewportRef,
  onTapNext,
  onTapPrev,
}: MushafFrameProps) {
  const juzLabel = getArabicJuzName(juzNumber);
  const surahLabel = formatSurahCartoucheName(surahName);
  const pageLabel = toArabicDigits(pageNumber);

  return (
    <div
      className={cn(
        // Outer shell: warm parchment background, strong shadow for depth
        "mushaf-frame relative w-full flex flex-col",
        "rounded-xl sm:rounded-2xl overflow-hidden",
        // Light mode: cream parchment
        "bg-[#F5EDD6]",
        // Dark mode: deep warm dark
        "dark:bg-[#1A1612]",
        "shadow-[0_8px_32px_-6px_rgba(100,60,10,0.28),0_2px_8px_-2px_rgba(100,60,10,0.15)]",
        "dark:shadow-[0_8px_40px_-8px_rgba(0,0,0,0.7)]",
        className,
      )}
    >
      {/*
        ── Layered border system ──────────────────────────────────────
        Layer 1 (outermost): dark crimson/maroon band — 10px
        Layer 2: narrow gold separator line — 3px
        Layer 3: geometric lattice pattern band — ~24px
        Layer 4: narrow gold separator line — 3px
        Layer 5: inner content area
      */}

      {/* Outer crimson band */}
      <div className="absolute inset-0 rounded-xl sm:rounded-2xl border-[5px] sm:border-[8px] border-[#8B1E24] dark:border-[#5A1218] pointer-events-none z-10" />

      {/* Gold separator (outer) */}
      <div className="absolute inset-[5px] sm:inset-[8px] rounded-lg border-[2px] sm:border-[2.5px] border-[#C8973A] dark:border-[#A87830] pointer-events-none z-10" />

      {/* Geometric lattice band */}
      <div
        className="absolute inset-[7px] sm:inset-[10.5px] rounded-md pointer-events-none z-10"
        style={{
          backgroundImage: LATTICE_DATA_URI,
          backgroundSize: "12px 12px",
          border: "10px solid transparent",
          backgroundClip: "padding-box",
        }}
      >
        {/* This creates the lattice band by using an inset shadow to show the parchment inside */}
        <div
          className="absolute inset-0 rounded-sm pointer-events-none"
          style={{
            boxShadow: "inset 0 0 0 10px transparent",
          }}
        />
      </div>

      {/* Gold separator (inner) */}
      <div className="absolute inset-[17px] sm:inset-[26px] rounded-sm border-[2px] sm:border-[2.5px] border-[#C8973A] dark:border-[#A87830] pointer-events-none z-10" />

      {/* Inner parchment page — all actual content lives here */}
      <div
        className="relative z-20 m-[19px] sm:m-[28.5px] flex-1 min-h-0 rounded-sm flex flex-col"
        style={{
          backgroundColor: "#FAF3E0",
          // Subtle vertical gradient for parchment depth
          backgroundImage:
            "linear-gradient(180deg, #FAF3E0 0%, #F7EDD5 60%, #F5E9CC 100%)",
        }}
      >
        {/* Faint noise texture overlay for paper feel */}
        <div
          className="absolute inset-0 pointer-events-none opacity-[0.045] rounded-sm"
          style={{
            backgroundImage:
              "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='200' height='200'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.75' numOctaves='4' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='200' height='200' filter='url(%23n)'/%3E%3C/svg%3E\")",
            backgroundRepeat: "repeat",
          }}
        />

        {/* Dark mode overlay */}
        <div className="absolute inset-0 dark:bg-[#1A1612]/90 pointer-events-none rounded-sm" />

        {/* ── Top cartouche row ── */}
        <div
          dir="rtl"
          className="relative z-30 shrink-0 flex items-stretch justify-between gap-2 sm:gap-3 px-2 sm:px-3 pt-1.5 sm:pt-2.5 pb-1.5 sm:pb-2"
        >
          {/* Juz cartouche */}
          <div className="mushaf-cartouche flex-1 min-w-0 flex items-center justify-center px-2 py-1.5 sm:py-2 rounded-sm">
            <span className="font-quran text-[0.65rem] sm:text-[0.75rem] font-bold text-[#C8973A] dark:text-[#D4A843] whitespace-nowrap leading-none tracking-wide">
              {juzLabel}
            </span>
          </div>

          {/* Centre ornament */}
          <div className="flex items-center justify-center shrink-0 select-none" aria-hidden="true">
            <svg width="22" height="22" viewBox="0 0 22 22" fill="none" className="opacity-60 dark:opacity-40">
              <circle cx="11" cy="11" r="4" fill="#C8973A"/>
              <circle cx="11" cy="11" r="7" fill="none" stroke="#C8973A" strokeWidth="1"/>
              <circle cx="11" cy="11" r="10" fill="none" stroke="#C8973A" strokeWidth="0.5" strokeDasharray="2 2"/>
            </svg>
          </div>

          {/* Surah cartouche */}
          <div className="mushaf-cartouche flex-1 min-w-0 flex items-center justify-center px-2 py-1.5 sm:py-2 rounded-sm">
            <span className="font-quran text-[0.65rem] sm:text-[0.75rem] font-bold text-[#C8973A] dark:text-[#D4A843] whitespace-nowrap leading-none tracking-wide">
              {surahLabel}
            </span>
          </div>
        </div>

        {/* Thin decorative rule below header */}
        <div className="mx-3 sm:mx-4 h-px bg-gradient-to-r from-transparent via-[#C8973A]/50 to-transparent" />

        {/* ── Main Quran text area (never clips text; scrolls only if a dense page exceeds readable min) ── */}
        <div
          ref={viewportRef}
          data-testid="mushaf-page-viewport"
          onClick={(e) => {
            if (!onTapNext && !onTapPrev) return;
            const target = e.target as HTMLElement | null;
            if (target?.closest("[data-testid^='ayah-'], button, a, input, textarea, [role='button']")) {
              return;
            }
            const rect = e.currentTarget.getBoundingClientRect();
            const isLeftHalf = e.clientX < rect.left + rect.width / 2;
            if (isLeftHalf) onTapNext?.();
            else onTapPrev?.();
          }}
          className="relative z-20 flex-1 min-h-0 px-2.5 sm:px-5 md:px-7 pt-1.5 sm:pt-3 pb-1.5 sm:pb-3 flex flex-col overflow-y-auto overscroll-contain"
        >
          {onTapNext && (
            <button
              type="button"
              data-testid="mushaf-tap-next-left"
              aria-label="Next page"
              onClick={(e) => {
                e.stopPropagation();
                onTapNext();
              }}
              className="fixed-edge-tap absolute inset-y-0 left-0 w-4 sm:w-6 z-30 bg-transparent focus:outline-none"
            />
          )}
          {onTapPrev && (
            <button
              type="button"
              data-testid="mushaf-tap-prev-right"
              aria-label="Previous page"
              onClick={(e) => {
                e.stopPropagation();
                onTapPrev();
              }}
              className="fixed-edge-tap absolute inset-y-0 right-0 w-4 sm:w-6 z-30 bg-transparent focus:outline-none"
            />
          )}
          {children}
        </div>

        {/* Thin decorative rule above footer */}
        <div className="mx-3 sm:mx-4 h-px shrink-0 bg-gradient-to-r from-transparent via-[#C8973A]/50 to-transparent" />

        {/* ── Bottom page number ── */}
        <div className="relative z-30 shrink-0 flex items-center justify-center py-1.5 sm:py-2">
          <div className="mushaf-page-number flex items-center justify-center min-w-[2.4rem] sm:min-w-[2.8rem] h-7 sm:h-8 px-3 rounded-sm">
            <span className="font-quran text-sm sm:text-base font-bold text-[#C8973A] dark:text-[#D4A843] leading-none">
              {pageLabel}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
