import React from "react";
import { cn } from "@/lib/utils";

interface MushafFrameProps {
  children: React.ReactNode;
  pageNumber: number;
  juzNumber?: number;
  surahName?: string;
  className?: string;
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

export default function MushafFrame({
  children,
  pageNumber,
  juzNumber,
  surahName,
  className,
}: MushafFrameProps) {
  const juzLabel = getArabicJuzName(juzNumber);
  const surahLabel = formatSurahCartoucheName(surahName);
  const pageLabel = toArabicDigits(pageNumber);

  return (
    <div
      className={cn(
        "relative w-full rounded-lg sm:rounded-xl bg-[#FCF8EE] dark:bg-[#121215] shadow-[0_14px_40px_-12px_rgba(16,60,50,0.22)] dark:shadow-[0_18px_50px_-12px_rgba(0,0,0,0.75)] p-0.5 sm:p-3 transition-colors flex flex-col",
        className,
      )}
    >
      {/* Ornate Madinah Mushaf outer border (teal & gold in light mode, obsidian & gold in night mode) */}
      <div
        className="relative flex-1 min-h-0 flex flex-col rounded-md sm:rounded-lg p-[4px] sm:p-[12px] border-2 border-[#246A6E] dark:border-gold-premium/45 shadow-[inset_0_0_0_2px_#C8A24A] dark:shadow-[inset_0_0_0_1px_rgba(244,200,53,0.22)] bg-[repeating-linear-gradient(45deg,rgba(28,102,108,0.22)_0px,rgba(28,102,108,0.22)_2px,transparent_2px,transparent_7px),repeating-linear-gradient(-45deg,rgba(200,162,74,0.22)_0px,rgba(200,162,74,0.22)_2px,transparent_2px,transparent_7px)] dark:bg-none dark:bg-[#101013]"
      >
        {/* Top header cartouches (RTL: Juz on right, Surah on left) */}
        <div
          dir="rtl"
          className="relative z-10 flex items-center justify-between gap-2 px-1.5 sm:px-4 -mt-4 sm:-mt-5 mb-1.5 sm:mb-2"
        >
          <div className="px-3.5 py-0.5 rounded-full bg-[#FCF8EE] dark:bg-[#18181B] border-2 border-[#246A6E] dark:border-gold-premium/50 shadow-sm">
            <span className="font-amiri text-xs sm:text-sm font-bold text-[#1A4E52] dark:text-gold-premium">
              {juzLabel}
            </span>
          </div>

          <div className="px-3.5 py-0.5 rounded-full bg-[#FCF8EE] dark:bg-[#18181B] border-2 border-[#246A6E] dark:border-gold-premium/50 shadow-sm">
            <span className="font-amiri text-xs sm:text-sm font-bold text-[#1A4E52] dark:text-gold-premium">
              {surahLabel}
            </span>
          </div>
        </div>

        {/* Inner page frame */}
        <div className="relative flex-1 flex flex-col justify-center rounded bg-[#FFFDF7] dark:bg-[#151518] border-[1.5px] border-[#246A6E] dark:border-gold-premium/35 shadow-[inset_0_0_0_2px_rgba(200,162,74,0.45)] dark:shadow-[inset_0_0_0_1px_rgba(244,200,53,0.14)] px-2.5 py-3 sm:px-8 sm:py-6">
          {children}
        </div>

        {/* Bottom center page number cartouche */}
        <div className="relative z-10 flex items-center justify-center -mb-4 sm:-mb-5 mt-1.5 sm:mt-2">
          <div className="min-w-[3.25rem] px-4 py-0.5 rounded-full bg-[#FCF8EE] dark:bg-[#18181B] border-2 border-[#246A6E] dark:border-gold-premium/50 shadow-sm text-center">
            <span className="font-amiri text-xs sm:text-sm font-bold text-[#1A4E52] dark:text-gold-premium">
              {pageLabel}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
