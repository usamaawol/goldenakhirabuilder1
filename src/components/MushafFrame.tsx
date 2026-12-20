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
        "relative w-full rounded-2xl bg-[#FDFBF7] dark:bg-[#0B0B0D] shadow-[0_20px_50px_-12px_rgba(0,0,0,0.15)] p-1 sm:p-4 transition-all duration-500 flex flex-col",
        className,
      )}
    >
      {/* Traditional Ornate Border Container */}
      <div className="relative flex-1 flex flex-col rounded-xl p-2 sm:p-5 border-[3px] border-[#103C32] dark:border-gold-premium/40 bg-[#FCF8EE] dark:bg-[#111113]">
        
        {/* The Ornate Patterns (Corner Ornaments) */}
        <div className="absolute top-0 left-0 w-12 h-12 border-t-[3px] border-l-[3px] border-[#D5B66D] rounded-tl-lg pointer-events-none z-20" />
        <div className="absolute top-0 right-0 w-12 h-12 border-t-[3px] border-r-[3px] border-[#D5B66D] rounded-tr-lg pointer-events-none z-20" />
        <div className="absolute bottom-0 left-0 w-12 h-12 border-b-[3px] border-l-[3px] border-[#D5B66D] rounded-bl-lg pointer-events-none z-20" />
        <div className="absolute bottom-0 right-0 w-12 h-12 border-b-[3px] border-r-[3px] border-[#D5B66D] rounded-br-lg pointer-events-none z-20" />

        {/* Top Header Cartouches */}
        <div
          dir="rtl"
          className="relative z-30 flex items-center justify-between gap-4 px-2 -mt-6 sm:-mt-9 mb-4"
        >
          {/* Juz Label */}
          <div className="relative px-5 py-1.5 bg-[#103C32] rounded-full border-2 border-[#D5B66D] shadow-lg transform hover:scale-105 transition-transform duration-300">
            <div className="absolute -inset-1 border border-[#D5B66D]/30 rounded-full" />
            <span className="font-quran text-sm sm:text-base font-bold text-[#D5B66D] drop-shadow-sm whitespace-nowrap">
              {juzLabel}
            </span>
          </div>

          {/* Surah Label */}
          <div className="relative px-5 py-1.5 bg-[#103C32] rounded-full border-2 border-[#D5B66D] shadow-lg transform hover:scale-105 transition-transform duration-300">
            <div className="absolute -inset-1 border border-[#D5B66D]/30 rounded-full" />
            <span className="font-quran text-sm sm:text-base font-bold text-[#D5B66D] drop-shadow-sm whitespace-nowrap">
              {surahLabel}
            </span>
          </div>
        </div>

        {/* Main Mushaf Page Content Area */}
        <div className="relative flex-1 flex flex-col rounded-lg bg-[#FCF8EE] dark:bg-[#151518] border border-[#D5B66D]/30 shadow-[inset_0_2px_10px_rgba(0,0,0,0.05)] px-3 py-6 sm:px-10 sm:py-10 min-h-[500px]">
          {/* Subtle Background Pattern */}
          <div className="absolute inset-0 opacity-[0.03] pointer-events-none bg-[url('https://www.transparenttextures.com/patterns/papyros.png')]" />
          
          <div className="relative z-10 flex-1">
            {children}
          </div>
        </div>

        {/* Bottom Page Number */}
        <div className="relative z-30 flex items-center justify-center -mb-6 sm:-mb-8 mt-4">
          <div className="relative min-w-[4rem] h-10 flex items-center justify-center bg-[#103C32] rounded-full border-2 border-[#D5B66D] shadow-lg transform hover:scale-110 transition-transform duration-300">
             <div className="absolute -inset-1 border border-[#D5B66D]/30 rounded-full" />
             <span className="font-quran text-lg font-bold text-[#D5B66D]">
               {pageLabel}
             </span>
          </div>
        </div>
      </div>

      {/* Outer Glow Effect */}
      <div className="absolute -inset-1 bg-gradient-to-b from-[#D5B66D]/10 to-transparent rounded-3xl blur-2xl -z-10 pointer-events-none" />
    </div>
  );
}
