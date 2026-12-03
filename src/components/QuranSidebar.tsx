import React, { useState } from "react";
import {
  BookOpen, Search, Settings, Bookmark, StickyNote,
  Brain, Download, ChevronRight, List, Layers, RotateCcw,
  X, Hash, ChevronLeft,
} from "lucide-react";
import { useLang } from "@/contexts/langContext";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { ScrollArea } from "@/components/ui/scroll-area";
import { cn } from "@/lib/utils";

export type QuranBrowseMode = "pages" | "surah" | "juz" | "hizb" | "search" | "memorization" | "downloads" | "bookmarks" | "settings";

interface QuranSidebarProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onNavigate: (mode: QuranBrowseMode) => void;
  currentMode: string;
  currentPage?: number;
}

export default function QuranSidebar({
  open, onOpenChange, onNavigate, currentMode, currentPage = 1,
}: QuranSidebarProps) {
  const { t, lang } = useLang();

  const primaryItems: { id: QuranBrowseMode; icon: typeof BookOpen; label: string }[] = [
    { id: "pages",        icon: BookOpen, label: t.page || "Mushaf Reading" },
    { id: "surah",        icon: List,     label: t.surah || "Surah" },
    { id: "juz",          icon: Layers,   label: t.juz || "Juz" },
    { id: "hizb",         icon: Hash,     label: "Hizb" },
    { id: "search",       icon: Search,   label: t.search || "Search Ayah" },
    { id: "memorization", icon: Brain,    label: t.memorization || "Memorization" },
    { id: "downloads",    icon: Download, label: lang === "ar" ? "التحميلات والعمل بدون إنترنت" : "Offline Downloads" },
    { id: "settings",     icon: Settings, label: t.settings || "Settings" },
  ];

  const readingPct = Math.round(((currentPage - 1) / 603) * 100);

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side={lang === "ar" ? "right" : "left"}
        className="p-0 w-[300px] border-none bg-background dark:bg-card"
      >
        {/* Header */}
        <div className="bg-emerald-deep dark:bg-card px-6 py-5 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <img
              src="/icon-192.png"
              alt="Golden Ahkira"
              className="w-9 h-9 rounded-xl border border-gold-premium/40 shrink-0 object-cover"
            />
            <div>
              <p className="text-white/60 dark:text-muted-foreground text-[10px] font-bold uppercase tracking-widest">
                Golden Ahkira
              </p>
            <h2 className="text-white dark:text-foreground text-lg font-bold font-amiri mt-0.5">
              حامل القرآن
            </h2>
            </div>
          </div>
          <button
            type="button"
            onClick={() => onOpenChange(false)}
            aria-label={lang === "ar" ? "إغلاق القائمة" : "Close menu"}
            className="w-8 h-8 rounded-full bg-white/10 dark:bg-muted flex items-center justify-center text-white dark:text-foreground hover:bg-white/20 transition-colors"
          >
            <X size={16} />
          </button>
        </div>

        <ScrollArea className="h-[calc(100vh-88px)]">
          <div className="p-4 space-y-5">
            {/* Navigation items */}
            <div className="space-y-1">
              {primaryItems.map((item) => (
                <button
                  key={item.id}
                  onClick={() => { onNavigate(item.id); onOpenChange(false); }}
                  className={cn(
                    "w-full flex items-center gap-3 px-3 py-3 rounded-2xl transition-all group text-start",
                    currentMode === item.id
                      ? "bg-primary/10 dark:bg-primary/20 text-primary font-semibold"
                      : "text-muted-foreground hover:bg-secondary/60 hover:text-foreground"
                  )}
                >
                  <div className={cn(
                    "w-9 h-9 rounded-xl flex items-center justify-center shrink-0",
                    currentMode === item.id
                      ? "bg-primary text-primary-foreground"
                      : "bg-secondary/80 dark:bg-muted text-muted-foreground group-hover:text-foreground"
                  )}>
                    <item.icon size={18} />
                  </div>
                  <span className="text-sm">{item.label}</span>
                  {currentMode === item.id && (
                    <div className="ms-auto w-1.5 h-1.5 rounded-full bg-primary" />
                  )}
                </button>
              ))}
            </div>

            {/* Reading Progress */}
            <div className="bg-emerald-deep/5 dark:bg-primary/10 rounded-3xl p-4 border border-primary/10">
              <div className="flex items-center gap-3 mb-3">
                <div className="w-10 h-10 rounded-full bg-amber-500 flex items-center justify-center text-white shadow-lg shadow-amber-500/20">
                  <RotateCcw size={18} />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-bold text-foreground truncate">
                    {lang === "ar" ? "قراءة القرآن" : "Quran Reading"}
                  </p>
                  <p className="text-[10px] text-muted-foreground">
                    {readingPct}% {lang === "ar" ? "مكتمل" : "completed"}
                  </p>
                </div>
              </div>
              <div className="space-y-1.5">
                <div className="flex justify-between text-[9px] font-bold text-muted-foreground uppercase">
                  <span>{lang === "ar" ? "التقدم" : "Progress"}</span>
                  <span>{lang === "ar" ? "صفحة" : "Page"} {currentPage}/604</span>
                </div>
                <div className="h-1.5 w-full bg-muted rounded-full overflow-hidden">
                  <div
                    className="h-full bg-amber-500 rounded-full transition-all duration-500"
                    style={{ width: `${readingPct}%` }}
                  />
                </div>
              </div>
              <button
                onClick={() => { onNavigate("pages"); onOpenChange(false); }}
                className="mt-3 w-full py-2 bg-card dark:bg-muted rounded-xl text-[11px] font-bold text-primary shadow-sm hover:shadow-md transition-all border border-border"
              >
                {lang === "ar" ? "متابعة القراءة" : "Continue Reading"}
              </button>
            </div>

            {/* Quick access to Bookmarks and Notes */}
            <div className="space-y-2">
              <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest px-1">
                {lang === "ar" ? "الوصول السريع" : "Quick Access"}
              </p>
              <button
                onClick={() => { onNavigate("bookmarks"); onOpenChange(false); }}
                className="w-full flex items-center justify-between p-3 rounded-2xl border border-border hover:bg-secondary/60 transition-all group"
              >
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-xl bg-amber-500/10 flex items-center justify-center">
                    <Bookmark size={16} className="text-amber-500" />
                  </div>
                  <span className="text-sm font-medium text-foreground">{t.bookmarks || "Bookmarks"}</span>
                </div>
                <ChevronRight size={14} className={cn("text-muted-foreground", lang === "ar" && "rotate-180")} />
              </button>
              <button
                onClick={() => { onNavigate("bookmarks"); onOpenChange(false); }}
                className="w-full flex items-center justify-between p-3 rounded-2xl border border-border hover:bg-secondary/60 transition-all group"
              >
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-xl bg-primary/10 flex items-center justify-center">
                    <StickyNote size={16} className="text-primary" />
                  </div>
                  <span className="text-sm font-medium text-foreground">{t.notes || "Notes"}</span>
                </div>
                <ChevronRight size={14} className={cn("text-muted-foreground", lang === "ar" && "rotate-180")} />
              </button>
            </div>
          </div>
        </ScrollArea>
      </SheetContent>
    </Sheet>
  );
}
