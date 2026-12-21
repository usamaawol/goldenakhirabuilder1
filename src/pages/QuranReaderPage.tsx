import { motion, AnimatePresence } from "framer-motion";
import {
  Search, ChevronRight, ChevronLeft, Play, Bookmark, BookmarkCheck,
  StickyNote, Pencil, Trash2, BookOpen, Download, XCircle, Menu,
  Loader2, Settings as SettingsIcon, Wifi, WifiOff, Hash,
  Moon, Sun, Type, AlignCenter, Home,
} from "lucide-react";
import { useState, useEffect, useMemo, useCallback, useRef, type TouchEvent, type PointerEvent } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { toast } from "sonner";
import { useAuth } from "@/contexts/authContext";
import { useLang } from "@/contexts/langContext";
import {
  getPageContent, getPageForAyah, getSurahStartPage,
  getJuzStartPage, getHizbStartPage, getHizbInfo, getJuzForPage, normalizeArabicForSearch,
} from "@/lib/tanzilMushafData";
import { useQuranAudio, type AudioAyah } from "@/hooks/useQuranAudio";
import {
  downloadAudioScope, isAudioScopeCached, isAyahAudioCached, isQuranTextCached,
  removeAudioScope, warmQuranOfflineCache,
} from "@/lib/offlineQuranService";
import { getPendingSyncItems, syncPendingQuranData } from "@/lib/quranOfflineDb";
import QuranDownloadManager from "@/components/QuranDownloadManager";
import {
  deleteBookmark, deleteNote, getBookmarks, getNotes,
  saveBookmark, saveNote,
  type QuranBookmark, type QuranNote,
} from "@/lib/quranBookmarkNoteService";
import { loadLastReadPosition, saveLastReadPosition } from "@/lib/quranLastRead";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import QuranMemorization from "@/components/QuranMemorization";
import { cn } from "@/lib/utils";
import QuranSidebar, { type QuranBrowseMode } from "@/components/QuranSidebar";
import MushafFrame, { formatSurahCartoucheName, toArabicDigits } from "@/components/MushafFrame";
import QuranBottomControls from "@/components/QuranBottomControls";
import { useMushafPageFit } from "@/hooks/useMushafPageFit";

interface Verse { id: number; text: string; }
interface Surah {
  id: number; name: string; transliteration: string;
  type: string; total_verses: number; verses: Verse[];
}

type FontSize = "sm" | "md" | "lg" | "xl";
// Font sizes tuned for optimal Mushaf readability on mobile-first screens.
// The clamp lower-bound ensures comfortable reading even on 320 px wide phones.
// Line-height is kept generous (2.2–2.5) to give diacritics enough vertical room.
const FONT_SIZES: Record<FontSize, string> = {
  sm: "font-quran text-[clamp(1.3rem,5vw,1.65rem)] leading-[2.3] md:text-2xl md:leading-[2.4]",
  md: "font-quran text-[clamp(1.55rem,5.8vw,1.95rem)] leading-[2.4] md:text-[1.9rem] md:leading-[2.55]",
  lg: "font-quran text-[clamp(1.75rem,6.5vw,2.2rem)] leading-[2.5] md:text-[2.15rem] md:leading-[2.65]",
  xl: "font-quran text-[clamp(1.95rem,7.5vw,2.5rem)] leading-[2.55] md:text-[2.4rem] md:leading-[2.7]",
};

const FONT_SIZE_LABELS: Record<FontSize, string> = {
  sm: "Small", md: "Medium", lg: "Large", xl: "Extra Large",
};

export default function QuranReaderPage() {
  const { t, lang } = useLang();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  // ── Data ──────────────────────────────────────────────────────
  const [quranData, setQuranData] = useState<Surah[]>([]);
  const [loading, setLoading] = useState(true);

  // ── Navigation ───────────────────────────────────────────────
  const [browseMode, setBrowseMode] = useState<QuranBrowseMode>("pages");
  const [currentPage, setCurrentPage] = useState(1);
  const [activeNavTab, setActiveNavTab] = useState<"surah" | "juz" | "hizb" | "page">("surah");
  const [search, setSearch] = useState("");
  const [showSearch, setShowSearch] = useState(false);
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);

  // ── Settings ─────────────────────────────────────────────────
  const [fontSize, setFontSize] = useState<FontSize>("md");
  const [nightMode, setNightMode] = useState(false);

  // ── Bookmarks / Notes ────────────────────────────────────────
  const [bookmarks, setBookmarks] = useState<QuranBookmark[]>([]);
  const [notes, setNotes] = useState<QuranNote[]>([]);
  const [bookmarkNoteLoading, setBookmarkNoteLoading] = useState(false);
  const [noteEditor, setNoteEditor] = useState<{ surahId: number; ayah: number } | null>(null);
  const [noteDraft, setNoteDraft] = useState("");
  const [highlightAyah, setHighlightAyah] = useState<{ surahId: number; ayah: number } | null>(null);
  const [selectedAyah, setSelectedAyah] = useState<{
    surahId: number;
    ayah: number;
    text: string;
    surahName: string;
    transliteration: string;
  } | null>(null);

  // ── Offline ──────────────────────────────────────────────────
  const [isOnline, setIsOnline] = useState(typeof navigator !== "undefined" ? navigator.onLine : true);
  const [quranOfflineReady, setQuranOfflineReady] = useState<boolean | null>(null);
  const [audioScopeCached, setAudioScopeCached] = useState<boolean | null>(null);
  const [audioDownloadProgress, setAudioDownloadProgress] = useState<{ done: number; total: number } | null>(null);
  const [audioDownloading, setAudioDownloading] = useState(false);
  const [pendingSyncCount, setPendingSyncCount] = useState(0);
  const [bookmarkLabelDraft, setBookmarkLabelDraft] = useState("");
  const audioDownloadAbortRef = useRef<AbortController | null>(null);

  // ── Swipe & Continuous Audio / Last-Read / Long-Press ────────
  const touchStartX = useRef<number | null>(null);
  const touchStartY = useRef<number | null>(null);
  const pendingAutoPlayNextPageRef = useRef(false);
  const restoredLastReadRef = useRef(false);
  const [audioPlayerOpen, setAudioPlayerOpen] = useState(false);
  const longPressTimerRef = useRef<number | null>(null);
  const longPressStartRef = useRef<{ x: number; y: number } | null>(null);
  const longPressTriggeredKeyRef = useRef<string | null>(null);
  const mushafViewportRef = useRef<HTMLDivElement | null>(null);
  const mushafContentRef = useRef<HTMLDivElement | null>(null);

  // ── Load Quran text ──────────────────────────────────────────
  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      try {
        const res = await fetch("/quran-text.json");
        if (!res.ok) throw new Error("fetch failed");
        const data: Surah[] = await res.json();
        if (!cancelled) { setQuranData(data); setLoading(false); }
        return;
      } catch {
        try {
          if (typeof caches !== "undefined") {
            for (const key of await caches.keys()) {
              const cache = await caches.open(key);
              const match = await cache.match("/quran-text.json");
              if (match) {
                const data: Surah[] = await match.json();
                if (!cancelled) { setQuranData(data); setLoading(false); }
                return;
              }
            }
          }
        } catch { /* ignore */ }
      }
      if (!cancelled) setLoading(false);
    };
    void load();
    return () => { cancelled = true; };
  }, []);

  // ── URL params & Last-Read Restore ───────────────────────────
  useEffect(() => {
    const modeParam = searchParams.get("mode");
    if (modeParam === "downloads") {
      restoredLastReadRef.current = true;
      setBrowseMode("downloads");
      return;
    }
    const pageParam = Number(searchParams.get("page"));
    if (Number.isFinite(pageParam) && pageParam >= 1 && pageParam <= 604) {
      restoredLastReadRef.current = true;
      setCurrentPage(Math.floor(pageParam));
      setBrowseMode("pages");
      return;
    }
    const surahParam = Number(searchParams.get("surah"));
    const ayahParam = Number(searchParams.get("ayah"));
    if (Number.isFinite(surahParam) && surahParam > 0 && Number.isFinite(ayahParam) && ayahParam > 0) {
      restoredLastReadRef.current = true;
      setCurrentPage(getPageForAyah(surahParam, ayahParam));
      setBrowseMode("pages");
      setHighlightAyah({ surahId: surahParam, ayah: ayahParam });
      return;
    }
    if (!restoredLastReadRef.current) {
      restoredLastReadRef.current = true;
      const saved = loadLastReadPosition(user?.uid);
      if (saved) {
        setCurrentPage(saved.page);
        setHighlightAyah({ surahId: saved.surahId, ayah: saved.ayah });
      }
    }
  }, [searchParams, user?.uid]);

  // ── Bookmarks / notes load (supports signed-in users and offline guests) ──
  const storageUserId = user?.uid ?? "guest";
  const loadBookmarksAndNotes = useCallback(async () => {
    setBookmarkNoteLoading(true);
    try {
      const [bm, nt] = await Promise.all([getBookmarks(storageUserId), getNotes(storageUserId)]);
      setBookmarks(bm);
      setNotes(nt);
    } catch (err) {
      console.error(err);
    } finally {
      setBookmarkNoteLoading(false);
    }
  }, [storageUserId]);
  useEffect(() => { void loadBookmarksAndNotes(); }, [loadBookmarksAndNotes]);

  // ── Offline status ───────────────────────────────────────────
  const refreshOfflineStatus = useCallback(async () => {
    const ready = await isQuranTextCached();
    setQuranOfflineReady(ready);
    if (!ready && navigator.onLine) {
      const warmed = await warmQuranOfflineCache();
      setQuranOfflineReady(warmed);
    }
  }, []);
  useEffect(() => {
    void refreshOfflineStatus();
    const onOnline = () => { setIsOnline(true); void refreshOfflineStatus(); };
    const onOffline = () => setIsOnline(false);
    window.addEventListener("online", onOnline);
    window.addEventListener("offline", onOffline);
    return () => { window.removeEventListener("online", onOnline); window.removeEventListener("offline", onOffline); };
  }, [refreshOfflineStatus]);

  // ── Page data ────────────────────────────────────────────────
  const pageVerses = useMemo(() => {
    if (currentPage < 1) return [];
    return getPageContent(currentPage, quranData);
  }, [currentPage, quranData]);

  const globalAyahMap = useMemo(() => {
    const map = new Map<string, number>();
    let count = 0;
    for (const s of quranData) {
      for (const v of s.verses) {
        count++;
        map.set(`${s.id}:${v.id}`, count);
      }
    }
    return map;
  }, [quranData]);

  const audioPlaylist = useMemo<AudioAyah[]>(() =>
    pageVerses.flatMap((v) => {
      const g = globalAyahMap.get(`${v.surahId}:${v.ayah}`);
      if (!g) return [];
      return [{ surahId: v.surahId, ayah: v.ayah, text: v.text, surahName: v.surahName, transliteration: v.transliteration, globalNumber: g }];
    }),
    [pageVerses, globalAyahMap]);

  const handlePlaylistEnd = useCallback(() => {
    if (currentPage < 604) {
      pendingAutoPlayNextPageRef.current = true;
      setCurrentPage((p) => Math.min(604, p + 1));
      return true;
    }
    return false;
  }, [currentPage]);

  const audio = useQuranAudio(audioPlaylist, { onPlaylistEnd: handlePlaylistEnd });

  // Continue playing automatically when advancing to the next page
  useEffect(() => {
    if (!pendingAutoPlayNextPageRef.current || audioPlaylist.length === 0) return;
    pendingAutoPlayNextPageRef.current = false;
    const first = audioPlaylist[0];
    audio.playAyah(first.surahId, first.ayah, true);
  }, [audioPlaylist, audio]);

  // Persist last reading position whenever page or active ayah changes
  useEffect(() => {
    if (loading || pageVerses.length === 0) return;
    const active = audio.currentAyah ?? selectedAyah;
    const fallback = pageVerses[0];
    const targetSurahId = active?.surahId ?? fallback.surahId;
    const targetAyah = active?.ayah ?? fallback.ayah;
    const targetSurahName = active?.surahName ?? fallback.surahName;
    const targetTranslit = active?.transliteration ?? fallback.transliteration;
    saveLastReadPosition(user?.uid, {
      page: currentPage,
      surahId: targetSurahId,
      ayah: targetAyah,
      surahName: targetSurahName,
      transliteration: targetTranslit,
      updatedAt: new Date().toISOString(),
    });
  }, [loading, currentPage, pageVerses, audio.currentAyah, selectedAyah, user?.uid]);

  const currentJuz = useMemo(() => getJuzForPage(currentPage), [currentPage]);

  const currentSurahName = useMemo(() => {
    if (pageVerses.length === 0) return "";
    return pageVerses[0].surahName ?? "";
  }, [pageVerses]);

  // ── Audio scope / cache ──────────────────────────────────────
  const currentAudioScope = useMemo(() => {
    if (pageVerses.length === 0) return null;
    const firstSurahId = pageVerses[0].surahId;
    const ayahs = pageVerses.filter((v) => v.surahId === firstSurahId).map((v) => v.ayah);
    if (ayahs.length === 0) return null;
    return { reciterId: audio.reciterId, surahId: firstSurahId, fromAyah: Math.min(...ayahs), toAyah: Math.max(...ayahs) };
  }, [audio.reciterId, pageVerses]);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      if (!currentAudioScope || quranData.length === 0) { if (!cancelled) setAudioScopeCached(null); return; }
      const cached = await isAudioScopeCached(currentAudioScope, quranData);
      if (!cancelled) setAudioScopeCached(cached);
    })();
    return () => { cancelled = true; };
  }, [currentAudioScope, quranData, audioDownloadProgress?.done]);

  // ── Follow audio page ────────────────────────────────────────
  useEffect(() => {
    if (!audio.currentAyah) return;
    const target = getPageForAyah(audio.currentAyah.surahId, audio.currentAyah.ayah);
    if (target !== currentPage) { setCurrentPage(target); setBrowseMode("pages"); }
  }, [audio.currentAyah, currentPage]);

  // ── Highlight scroll ─────────────────────────────────────────
  useEffect(() => {
    if (!highlightAyah) return;
    const onPage = pageVerses.some((v) => v.surahId === highlightAyah.surahId && v.ayah === highlightAyah.ayah);
    if (!onPage) return;
    const el = document.getElementById(`ayah-${highlightAyah.surahId}-${highlightAyah.ayah}`);
    if (el) {
      el.scrollIntoView?.({ behavior: "smooth", block: "center" });
      const timer = setTimeout(() => setHighlightAyah(null), 2500);
      return () => clearTimeout(timer);
    }
  }, [highlightAyah, pageVerses]);

  // ── Navigation helpers ───────────────────────────────────────
  const cancelLongPress = useCallback(() => {
    if (longPressTimerRef.current !== null) {
      window.clearTimeout(longPressTimerRef.current);
      longPressTimerRef.current = null;
    }
    longPressStartRef.current = null;
  }, []);

  useEffect(() => {
    return () => cancelLongPress();
  }, [cancelLongPress, currentPage, browseMode]);

  const goToPage = useCallback((p: number) => {
    cancelLongPress();
    setCurrentPage(Math.max(1, Math.min(604, p)));
    setBrowseMode("pages");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, [cancelLongPress]);

  // ── Swipe gesture on reading area ───────────────────────────
  const handleTouchStart = useCallback((e: TouchEvent<HTMLDivElement>) => {
    touchStartX.current = e.touches[0]?.clientX ?? null;
    touchStartY.current = e.touches[0]?.clientY ?? null;
  }, []);
  const handleTouchEnd = useCallback((e: TouchEvent<HTMLDivElement>) => {
    if (longPressTriggeredKeyRef.current) {
      touchStartX.current = null;
      touchStartY.current = null;
      return;
    }
    if (touchStartX.current === null || touchStartY.current === null || browseMode !== "pages") return;
    const deltaX = (e.changedTouches[0]?.clientX ?? 0) - touchStartX.current;
    const deltaY = Math.abs((e.changedTouches[0]?.clientY ?? 0) - touchStartY.current);
    touchStartX.current = null;
    touchStartY.current = null;
    // Require a horizontal swipe of ≥60 px that is more horizontal than vertical
    // (ratio < 0.5 means horizontal intent). This prevents accidental navigation
    // while the user is scrolling up/down through the page content.
    if (Math.abs(deltaX) < 60 || deltaY > Math.abs(deltaX) * 0.6) return;
    if (deltaX < 0) goToPage(currentPage + 1);
    else goToPage(currentPage - 1);
  }, [browseMode, currentPage, goToPage]);

  // ── Build surah groups for a given Madinah Mushaf page ──────
  const buildPageData = useCallback((pageNum: number) => {
    const verses = getPageContent(pageNum, quranData);
    const groups: { surahId: number; surahName: string; transliteration: string; verses: { ayah: number; text: string }[] }[] = [];
    for (const v of verses) {
      const last = groups[groups.length - 1];
      if (last && last.surahId === v.surahId) last.verses.push({ ayah: v.ayah, text: v.text });
      else groups.push({ surahId: v.surahId, surahName: v.surahName, transliteration: v.transliteration, verses: [{ ayah: v.ayah, text: v.text }] });
    }
    return {
      juzNumber: getJuzForPage(pageNum),
      surahName: verses[0]?.surahName ?? "",
      groups,
    };
  }, [quranData]);

  const surahGroups = useMemo(() => buildPageData(currentPage).groups, [buildPageData, currentPage]);

  const {
    fontSizePx,
    lineHeight,
    needsFallbackScroll,
  } = useMushafPageFit(mushafViewportRef, mushafContentRef, fontSize, [
    loading,
    currentPage,
    browseMode,
    surahGroups.length,
    audioPlayerOpen,
    Boolean(selectedAyah),
    Boolean(noteEditor),
    showSearch,
  ]);

  const bookmarkSet = useMemo(() => new Set(bookmarks.map((b) => `${b.surahId}:${b.ayah}`)), [bookmarks]);
  const noteMap = useMemo(() => new Map(notes.map((n) => [`${n.surahId}:${n.ayah}`, n])), [notes]);

  const filteredSurahs = useMemo(() => {
    const q = search.trim();
    if (!q) return quranData;
    const normQ = normalizeArabicForSearch(q);
    const lowerQ = q.toLowerCase();
    return quranData.filter(
      (s) =>
        normalizeArabicForSearch(s.name).includes(normQ) ||
        s.transliteration.toLowerCase().includes(lowerQ) ||
        String(s.id) === q,
    );
  }, [quranData, search]);

  const ayahSearchResults = useMemo(() => {
    const q = search.trim();
    if (!q || quranData.length === 0) return [];

    // Support direct surah:ayah lookup (e.g. "2:255" or "9:93")
    const refMatch = q.match(/^(\d{1,3})\s*:\s*(\d{1,3})$/);
    if (refMatch) {
      const sId = Number(refMatch[1]);
      const aId = Number(refMatch[2]);
      const surah = quranData.find((s) => s.id === sId);
      const verse = surah?.verses.find((v) => v.id === aId);
      if (surah && verse) {
        const page = getPageForAyah(sId, aId);
        return [{
          surahId: sId,
          ayah: aId,
          surahName: surah.name,
          transliteration: surah.transliteration,
          text: verse.text,
          page,
          juz: getJuzForPage(page),
        }];
      }
      return [];
    }

    const normQ = normalizeArabicForSearch(q);
    if (normQ.length < 2) return [];
    const results: Array<{
      surahId: number;
      ayah: number;
      surahName: string;
      transliteration: string;
      text: string;
      page: number;
      juz: number;
    }> = [];

    for (const s of quranData) {
      for (const v of s.verses) {
        if (normalizeArabicForSearch(v.text).includes(normQ)) {
          const page = getPageForAyah(s.id, v.id);
          results.push({
            surahId: s.id,
            ayah: v.id,
            surahName: s.name,
            transliteration: s.transliteration,
            text: v.text,
            page,
            juz: getJuzForPage(page),
          });
          if (results.length >= 25) return results;
        }
      }
    }
    return results;
  }, [quranData, search]);

  const pageJumpMatch = useMemo(() => {
    const num = Number(search.trim());
    if (Number.isInteger(num) && num >= 1 && num <= 604) {
      return { page: num, juz: getJuzForPage(num) };
    }
    return null;
  }, [search]);

  useEffect(() => {
    const refreshSync = async () => {
      if (!user?.uid) { setPendingSyncCount(0); return; }
      const items = await getPendingSyncItems(user.uid);
      setPendingSyncCount(items.length);
    };
    const handleOnline = () => {
      setIsOnline(true);
      if (user?.uid) {
        void syncPendingQuranData(user.uid).then(({ synced, remaining }) => {
          setPendingSyncCount(remaining);
          if (synced > 0) void loadBookmarksAndNotes();
        });
      }
    };
    const handleOffline = () => setIsOnline(false);

    void refreshSync();
    if (typeof navigator !== "undefined" && navigator.onLine && user?.uid) {
      void syncPendingQuranData(user.uid).then(({ remaining }) => setPendingSyncCount(remaining));
    }

    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);
    window.addEventListener("golden-akhira-sync-queue-changed", refreshSync);
    return () => {
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
      window.removeEventListener("golden-akhira-sync-queue-changed", refreshSync);
    };
  }, [user?.uid, loadBookmarksAndNotes]);

  const playAyahGuarded = useCallback(async (surahId: number, ayah: number, autoplay = true) => {
    if (autoplay && typeof navigator !== "undefined" && !navigator.onLine) {
      const g = globalAyahMap.get(`${surahId}:${ayah}`);
      const cached = g ? await isAyahAudioCached(g, audio.reciterId) : false;
      if (!cached) {
        audio.setError("playback-error");
        toast.error(
          lang === "ar"
            ? "الصوت غير محمّل للاستماع بدون إنترنت. افتح التحميلات لتحميل هذه السورة."
            : "Audio not downloaded for offline playback. Open Offline Downloads to download this Surah.",
        );
        return;
      }
    }
    audio.playAyah(surahId, ayah, autoplay);
  }, [audio, globalAyahMap, lang]);

  const startLongPress = useCallback((
    e: PointerEvent<HTMLSpanElement>,
    surahId: number,
    ayah: number,
    text: string,
    surahName: string,
    transliteration: string,
  ) => {
    if (e.pointerType === "mouse" && e.button !== 0) return;
    cancelLongPress();
    longPressTriggeredKeyRef.current = null;
    longPressStartRef.current = { x: e.clientX, y: e.clientY };

    longPressTimerRef.current = window.setTimeout(() => {
      longPressTimerRef.current = null;
      longPressStartRef.current = null;
      longPressTriggeredKeyRef.current = `${surahId}:${ayah}`;
      if (typeof navigator !== "undefined" && "vibrate" in navigator) {
        try {
          navigator.vibrate(15);
        } catch {
          // Ignore unsupported vibration
        }
      }
      setSelectedAyah({ surahId, ayah, text, surahName, transliteration });
      setAudioPlayerOpen(true);
      void playAyahGuarded(surahId, ayah, false);
    }, 900);
  }, [cancelLongPress, playAyahGuarded]);

  const handleAyahPointerMove = useCallback((e: PointerEvent<HTMLSpanElement>) => {
    if (!longPressStartRef.current) return;
    const dist = Math.hypot(e.clientX - longPressStartRef.current.x, e.clientY - longPressStartRef.current.y);
    if (dist > 10) {
      cancelLongPress();
    }
  }, [cancelLongPress]);

  // ── Actions ──────────────────────────────────────────────────
  const toggleBookmark = async (surahId: number, ayah: number, text: string, surahName: string, transliteration: string, label?: string) => {
    const key = `${surahId}:${ayah}`;
    const isBookmarked = bookmarkSet.has(key);
    try {
      if (isBookmarked) {
        await deleteBookmark(storageUserId, surahId, ayah);
        setBookmarks((prev) => prev.filter((b) => !(b.surahId === surahId && b.ayah === ayah)));
        toast.success(t.bookmarkRemoved);
      } else {
        await saveBookmark(storageUserId, { surahId, surahName, surahTransliteration: transliteration, ayah, textPreview: text, label });
        setBookmarkLabelDraft("");
        await loadBookmarksAndNotes();
        toast.success(t.bookmarkSaved);
      }
    } catch (err) { console.error(err); toast.error("Failed to update bookmark"); }
  };

  const openNoteEditor = (surahId: number, ayah: number) => {
    setNoteEditor({ surahId, ayah });
    setNoteDraft(noteMap.get(`${surahId}:${ayah}`)?.note ?? "");
  };

  const handleSaveNote = async (surahId: number, ayah: number, text: string, surahName: string, transliteration: string) => {
    const trimmed = noteDraft.trim();
    if (!trimmed) return;
    try {
      await saveNote(storageUserId, { surahId, surahName, surahTransliteration: transliteration, ayah, textPreview: text, note: trimmed });
      await loadBookmarksAndNotes();
      setNoteEditor(null); setNoteDraft("");
      toast.success(t.noteSaved);
    } catch (err) { console.error(err); toast.error("Failed to save note"); }
  };

  const handleDeleteNote = async (surahId: number, ayah: number) => {
    try {
      await deleteNote(storageUserId, surahId, ayah);
      setNotes((prev) => prev.filter((n) => !(n.surahId === surahId && n.ayah === ayah)));
      if (noteEditor?.surahId === surahId && noteEditor?.ayah === ayah) { setNoteEditor(null); setNoteDraft(""); }
      toast.success(t.noteDeleted);
    } catch (err) { console.error(err); toast.error("Failed to delete note"); }
  };

  const openAyahInReader = (surahId: number, ayah: number) => {
    setCurrentPage(getPageForAyah(surahId, ayah));
    setBrowseMode("pages");
    setHighlightAyah({ surahId, ayah });
  };

  const handleDownloadAudioScope = async () => {
    if (!currentAudioScope || quranData.length === 0 || audioDownloading) return;
    const controller = new AbortController();
    audioDownloadAbortRef.current = controller;
    setAudioDownloading(true); setAudioDownloadProgress({ done: 0, total: 0 });
    try {
      const res = await downloadAudioScope(currentAudioScope, quranData, (done, total) => setAudioDownloadProgress({ done, total }), controller.signal);
      if (res.ok) { setAudioScopeCached(true); toast.success(t.downloadComplete); }
      else if (res.error === "storage-low") toast.error(t.storageLow);
      else if (res.error === "cancelled") toast.message(t.downloadCancelled);
      else toast.error(t.downloadFailed);
    } finally {
      setAudioDownloading(false); audioDownloadAbortRef.current = null; setAudioDownloadProgress(null);
      if (currentAudioScope) { const c = await isAudioScopeCached(currentAudioScope, quranData); setAudioScopeCached(c); }
    }
  };

  const handleRemoveAudioScope = async () => {
    if (!currentAudioScope || quranData.length === 0) return;
    await removeAudioScope(currentAudioScope, quranData);
    setAudioScopeCached(false); toast.success(t.removeOfflineAudio);
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="text-center">
          <div className="w-12 h-12 border-4 border-primary border-t-transparent rounded-full animate-spin mx-auto mb-4" />
          <p className="text-muted-foreground text-sm animate-pulse">{t.loading}</p>
        </div>
      </div>
    );
  }

  return (
    <div
      className={cn(
        "w-full overflow-x-hidden flex flex-col bg-background text-foreground transition-colors",
        browseMode === "pages"
          ? "h-[100dvh] overflow-hidden bg-[#EDE8DF] dark:bg-[#111010] pb-[calc(0.375rem+env(safe-area-inset-bottom))]"
          : "min-h-[100dvh] pb-10",
        nightMode && "dark"
      )}
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
    >
      {/* Sidebar */}
      <QuranSidebar
        open={isSidebarOpen}
        onOpenChange={setIsSidebarOpen}
        onNavigate={(mode) => { setBrowseMode(mode); setIsSidebarOpen(false); }}
        currentMode={browseMode}
        currentPage={currentPage}
      />

      <div
        className={cn(
          "w-full max-w-4xl mx-auto flex-1 flex flex-col min-w-0",
          browseMode === "pages"
            ? "min-h-0 overflow-hidden px-0 sm:px-4 pt-[max(0.25rem,env(safe-area-inset-top))] sm:pt-3"
            : "px-3 sm:px-4 pt-4"
        )}
      >
        {/* ── Top header ── */}
        <div className={cn("flex items-center justify-between shrink-0", browseMode === "pages" ? "px-2.5 sm:px-0 mb-2 sm:mb-3" : "mb-5")}>
          <div className="flex items-center gap-2 sm:gap-3">
            <button
              type="button"
              onClick={() => navigate("/")}
              aria-label={t.home || "Home"}
              className={cn(
                "md:hidden w-9 h-9 rounded-xl flex items-center justify-center transition-colors",
                browseMode === "pages"
                  ? "bg-[#103C32] border border-[#C8973A]/60 text-[#C8973A]"
                  : "bg-card border border-border text-foreground hover:bg-secondary"
              )}
            >
              <Home size={17} />
            </button>
            <button
              type="button"
              onClick={() => setIsSidebarOpen(true)}
              aria-label={lang === "ar" ? "فتح قائمة القرآن" : "Open Quran menu"}
              className={cn(
                "w-9 h-9 sm:w-10 sm:h-10 rounded-xl flex items-center justify-center transition-colors",
                browseMode === "pages"
                  ? "bg-[#103C32] border border-[#C8973A]/60 text-[#C8973A]"
                  : "bg-card border border-border text-foreground hover:bg-secondary"
              )}
            >
              <Menu size={18} />
            </button>
            <div>
              <h1 className={cn(
                "text-base font-bold",
                browseMode === "pages" ? "text-[#103C32] dark:text-[#D4A843]" : "text-foreground"
              )}>
                {browseMode === "pages" ? currentSurahName || (t.quranReader || "Quran Reader")
                  : browseMode === "surah" ? (t.surah || "Surah")
                    : browseMode === "juz" ? (t.juz || "Juz")
                      : browseMode === "hizb" ? "Hizb"
                        : browseMode === "search" ? (t.search || "Search")
                          : browseMode === "memorization" ? (t.memorization || "Memorization")
                            : browseMode === "bookmarks" ? (t.bookmarksAndNotes || "Bookmarks & Notes")
                              : (t.settings || "Settings")}
              </h1>
              {browseMode === "pages" && (
                <p className="text-[10px] font-bold text-[#103C32]/60 dark:text-[#C8973A]/70 uppercase tracking-widest">
                  {lang === "ar" ? "جزء" : "JUZ"} {currentJuz} · {lang === "ar" ? "صفحة" : "PAGE"} {currentPage}/604
                </p>
              )}
            </div>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            {/* Online indicator */}
            <div className={cn("w-2 h-2 rounded-full", isOnline ? "bg-emerald-500" : "bg-destructive")} title={isOnline ? "Online" : "Offline"} />

            {browseMode === "pages" && (
              <button
                type="button"
                data-testid="quran-header-note-btn"
                onClick={() => {
                  const target = selectedAyah ?? (pageVerses[0]
                    ? {
                      surahId: pageVerses[0].surahId,
                      ayah: pageVerses[0].ayah,
                      surahName: pageVerses[0].surahName,
                      transliteration: pageVerses[0].transliteration,
                      text: pageVerses[0].text,
                    }
                    : null);
                  if (!target) {
                    setBrowseMode("bookmarks");
                    return;
                  }
                  setSelectedAyah(target);
                  openNoteEditor(target.surahId, target.ayah);
                }}
                aria-label={t.note || "Note"}
                title={t.note || "Note"}
                className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-[#103C32] border border-[#C8973A]/60 flex items-center justify-center text-[#C8973A] hover:bg-[#1A5444] transition-colors"
              >
                <StickyNote size={18} />
              </button>
            )}

            {browseMode === "pages" && (
              <button
                type="button"
                onClick={() => setShowSearch(!showSearch)}
                aria-label={t.search || "Search"}
                className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-[#103C32] border border-[#C8973A]/60 flex items-center justify-center text-[#C8973A] hover:bg-[#1A5444] transition-colors"
              >
                <Search size={18} />
              </button>
            )}

            {browseMode === "pages" && (
              <button
                type="button"
                onClick={() => setBrowseMode("settings")}
                aria-label={t.settings || "Settings"}
                className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-[#103C32] border border-[#C8973A]/60 flex items-center justify-center text-[#C8973A] hover:bg-[#1A5444] transition-colors"
              >
                <SettingsIcon size={18} />
              </button>
            )}
          </div>
        </div>

        {/* ── Inline search ── */}
        <AnimatePresence>
          {showSearch && browseMode === "pages" && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
              exit={{ opacity: 0, height: 0 }}
              className="mb-4 overflow-hidden"
            >
              <div className="card-elevated flex items-center gap-3 px-4 py-2">
                <Search size={18} className="text-muted-foreground shrink-0" />
                <input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder={t.searchSurah || "Search surah..."}
                  autoFocus
                  className="flex-1 h-10 bg-transparent border-none outline-none text-sm text-foreground placeholder:text-muted-foreground"
                />
              </div>
              {search && filteredSurahs.length > 0 && (
                <div className="mt-2 card-elevated space-y-1 max-h-60 overflow-y-auto">
                  {filteredSurahs.slice(0, 10).map((s) => (
                    <button
                      key={s.id}
                      onClick={() => { goToPage(getSurahStartPage(s.id)); setSearch(""); setShowSearch(false); }}
                      className="w-full flex items-center gap-3 p-3 rounded-xl hover:bg-secondary/60 text-left"
                    >
                      <span className="w-7 h-7 rounded-lg bg-primary/10 flex items-center justify-center text-xs font-bold text-primary shrink-0">{s.id}</span>
                      <div>
                        <p className="text-sm font-semibold text-foreground">{s.transliteration}</p>
                        <p className="text-xs text-muted-foreground font-amiri">{s.name}</p>
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </motion.div>
          )}
        </AnimatePresence>

        {/* ═══════════════════════════════════════════════════════════
            PAGES MODE — Main Madinah Mushaf reading experience
        ═══════════════════════════════════════════════════════════ */}
        {browseMode === "pages" && (() => {
          const headerFontPx = Math.max(14, Math.round(fontSizePx * 0.92));
          const bismillahFontPx = Math.max(13, Math.round(fontSizePx * 0.9));
          const renderMushafGroups = (groups: typeof surahGroups) => (
            <div className="space-y-2 sm:space-y-3">
              {groups.map((group) => (
                <div key={`${group.surahId}-${group.verses[0]?.ayah}`}>
                  {group.verses[0]?.ayah === 1 && (
                    <div className="mb-1.5 sm:mb-2.5 text-center" dir="rtl">
                      <div className="mushaf-surah-header mx-auto my-1 sm:my-2 py-1 sm:py-2 px-4 sm:px-6 rounded-xl flex items-center justify-center">
                        <p
                          className="font-quran font-bold leading-none"
                          style={{ fontSize: `${headerFontPx}px` }}
                        >
                          {formatSurahCartoucheName(group.surahName)}
                        </p>
                      </div>
                      {group.surahId !== 1 && group.surahId !== 9 && (
                        <p
                          className="mushaf-bismillah font-quran mt-1 sm:mt-2 mb-1 sm:mb-1.5 leading-normal"
                          style={{ fontSize: `${bismillahFontPx}px` }}
                        >
                          بِسۡمِ ٱللَّهِ ٱلرَّحۡمَٰنِ ٱلرَّحِيمِ
                        </p>
                      )}
                    </div>
                  )}

                  <div
                    className="text-justify quran-text-shaping quran-page-text font-quran"
                    style={{
                      fontSize: `${fontSizePx}px`,
                      lineHeight,
                    }}
                    dir="rtl"
                  >
                    {group.verses.map((v) => {
                      const isActive = audio.currentAyah?.surahId === group.surahId && audio.currentAyah?.ayah === v.ayah;
                      const isHighlighted = highlightAyah?.surahId === group.surahId && highlightAyah?.ayah === v.ayah;
                      const isSelected = selectedAyah?.surahId === group.surahId && selectedAyah?.ayah === v.ayah;
                      const key = `${group.surahId}:${v.ayah}`;
                      const isBookmarked = bookmarkSet.has(key);
                      const hasNote = noteMap.has(key);

                      return (
                        <span
                          key={`${group.surahId}-${v.ayah}`}
                          id={`ayah-${group.surahId}-${v.ayah}`}
                          data-testid={`ayah-${group.surahId}-${v.ayah}`}
                          role="button"
                          tabIndex={0}
                          onContextMenu={(e) => e.preventDefault()}
                          onPointerDown={(e) => startLongPress(e, group.surahId, v.ayah, v.text, group.surahName, group.transliteration)}
                          onPointerMove={handleAyahPointerMove}
                          onPointerUp={cancelLongPress}
                          onPointerCancel={cancelLongPress}
                          onPointerLeave={cancelLongPress}
                          onClick={() => {
                            if (longPressTriggeredKeyRef.current === key) {
                              longPressTriggeredKeyRef.current = null;
                              return;
                            }
                            longPressTriggeredKeyRef.current = null;
                            setSelectedAyah({
                              surahId: group.surahId,
                              ayah: v.ayah,
                              text: v.text,
                              surahName: group.surahName,
                              transliteration: group.transliteration,
                            });
                            void playAyahGuarded(group.surahId, v.ayah, audioPlayerOpen && audio.isPlaying);
                          }}
                          onKeyDown={(e) => {
                            if (e.key === "Enter" || e.key === " ") {
                              e.preventDefault();
                              setSelectedAyah({
                                surahId: group.surahId,
                                ayah: v.ayah,
                                text: v.text,
                                surahName: group.surahName,
                                transliteration: group.transliteration,
                              });
                              void playAyahGuarded(group.surahId, v.ayah, audioPlayerOpen && audio.isPlaying);
                            }
                          }}
                          style={{ WebkitTouchCallout: "none", WebkitUserSelect: "none" }}
                          className={cn(
                            "inline cursor-pointer select-none touch-manipulation rounded px-0.5 transition-colors duration-200",
                            isActive && "ayah-active font-semibold shadow-[0_0_12px_rgba(139,30,36,0.12)]",
                            !isActive && isSelected && "bg-[#C8973A]/20 ring-2 ring-[#C8973A]/40",
                            isHighlighted && "bg-amber-500/20 underline underline-offset-8 decoration-amber-500/60",
                          )}
                        >
                          {v.text}{" "}
                          <span
                            className={cn(
                              "inline-flex items-center justify-center align-middle mx-1 font-quran text-[0.85em] select-none relative ayah-number",
                              isActive && "font-bold opacity-80",
                              isBookmarked && "text-amber-600 dark:text-amber-400 font-bold",
                            )}
                            title={`${group.transliteration} ${v.ayah}${isBookmarked ? " ★" : ""}${hasNote ? " ✎" : ""}`}
                          >
                            {isActive && audio.isLoading ? (
                              <Loader2 size={13} className="animate-spin inline" />
                            ) : (
                              <span className="relative flex items-center justify-center min-w-[1.8em]">
                                <span className="opacity-40 text-[1.4em]">۝</span>
                                <span className="absolute inset-0 flex items-center justify-center text-[0.7em] mt-0.5">
                                  {toArabicDigits(v.ayah)}
                                </span>
                              </span>
                            )}
                          </span>{" "}
                        </span>
                      );
                    })}
                  </div>

                  {/* Notes & Note Editor for ayahs in this group */}
                  {group.verses.some((v) => noteMap.has(`${group.surahId}:${v.ayah}`) || (noteEditor?.surahId === group.surahId && noteEditor?.ayah === v.ayah)) && (
                    <div className="mt-4 pt-3 border-t border-[#246A6E]/15 space-y-2">
                      {group.verses.map((v) => {
                        const key = `${group.surahId}:${v.ayah}`;
                        const existingNote = noteMap.get(key);
                        const isEditingNote = noteEditor?.surahId === group.surahId && noteEditor?.ayah === v.ayah;
                        if (!existingNote && !isEditingNote) return null;

                        return (
                          <div key={`note-${key}`}>
                            {existingNote && !isEditingNote && (
                              <div className="rounded-xl bg-primary/5 border border-primary/15 p-3 text-sm flex items-start justify-between gap-2" dir={lang === "ar" ? "rtl" : "ltr"}>
                                <div>
                                  <p className="text-[10px] font-bold text-primary/70 uppercase tracking-wider mb-0.5">
                                    {t.note || "Note"} · {group.transliteration} {v.ayah}
                                  </p>
                                  <p className="leading-relaxed text-foreground/85 text-xs">{existingNote.note}</p>
                                </div>
                                <button
                                  type="button"
                                  onClick={() => openNoteEditor(group.surahId, v.ayah)}
                                  className="p-1.5 rounded-lg text-muted-foreground hover:text-primary hover:bg-primary/10 shrink-0"
                                  title={lang === "ar" ? "تعديل" : "Edit"}
                                >
                                  <Pencil size={13} />
                                </button>
                              </div>
                            )}
                            {isEditingNote && (
                              <div className="rounded-xl bg-card border border-primary/20 p-3 space-y-2 shadow-md" dir={lang === "ar" ? "rtl" : "ltr"}>
                                <p className="text-[10px] font-bold text-primary/70 uppercase tracking-wider">
                                  {group.transliteration} · {v.ayah}
                                </p>
                                <Textarea
                                  value={noteDraft}
                                  onChange={(e) => setNoteDraft(e.target.value)}
                                  placeholder={t.notePlaceholder || "Write a reflection..."}
                                  className="min-h-[80px] text-sm border-none bg-secondary/40 focus-visible:ring-0 rounded-xl"
                                />
                                <div className="flex items-center gap-2 justify-end">
                                  <Button type="button" variant="ghost" size="sm" className="text-destructive hover:bg-destructive/5" onClick={() => void handleDeleteNote(group.surahId, v.ayah)}>
                                    <Trash2 size={13} />
                                  </Button>
                                  <Button type="button" variant="outline" size="sm" className="rounded-lg" onClick={() => { setNoteEditor(null); setNoteDraft(""); }}>
                                    {t.cancel || "Cancel"}
                                  </Button>
                                  <Button type="button" size="sm" className="rounded-lg bg-primary text-primary-foreground" disabled={!noteDraft.trim()} onClick={() => void handleSaveNote(group.surahId, v.ayah, v.text, group.surahName, group.transliteration)}>
                                    {t.saveNote || "Save"}
                                  </Button>
                                </div>
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              ))}
            </div>
          );

          return (
            <div className="flex-1 flex flex-col min-w-0 min-h-0 overflow-hidden">
              {/* Selected Ayah quick action bar (above Mushaf so Play, Bookmark, Note are immediately visible on mobile) */}
              {selectedAyah && (
                <div className="max-w-2xl w-[calc(100%-1rem)] sm:w-full mx-auto mb-1.5 px-2.5 sm:px-4 py-1.5 rounded-2xl bg-card border border-border shadow-sm shrink-0 flex flex-wrap items-center justify-between gap-1.5">
                  <span className="text-xs font-semibold text-foreground">
                    {selectedAyah.surahName} · {t.ayah || "Ayah"} {selectedAyah.ayah}
                  </span>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        setAudioPlayerOpen(true);
                        void playAyahGuarded(selectedAyah.surahId, selectedAyah.ayah, true);
                      }}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-xs font-medium bg-primary/10 text-primary hover:bg-primary/20 transition-colors"
                    >
                      <Play size={13} fill="currentColor" /> {t.playAudio || "Play"}
                    </button>
                    {!bookmarkSet.has(`${selectedAyah.surahId}:${selectedAyah.ayah}`) && (
                      <input
                        value={bookmarkLabelDraft}
                        onChange={(e) => setBookmarkLabelDraft(e.target.value)}
                        placeholder={lang === "ar" ? "تسمية اختيارية..." : "Optional label..."}
                        className="h-8 w-28 px-2 rounded-xl text-xs bg-secondary border border-border outline-none"
                      />
                    )}
                    <button
                      type="button"
                      onClick={() =>
                        void toggleBookmark(
                          selectedAyah.surahId,
                          selectedAyah.ayah,
                          selectedAyah.text,
                          selectedAyah.surahName,
                          selectedAyah.transliteration,
                          bookmarkLabelDraft,
                        )
                      }
                      className={cn(
                        "inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-xs font-medium transition-colors",
                        bookmarkSet.has(`${selectedAyah.surahId}:${selectedAyah.ayah}`)
                          ? "bg-amber-500/15 text-amber-600 dark:text-amber-400"
                          : "bg-secondary text-muted-foreground hover:text-foreground",
                      )}
                    >
                      {bookmarkSet.has(`${selectedAyah.surahId}:${selectedAyah.ayah}`) ? (
                        <BookmarkCheck size={14} />
                      ) : (
                        <Bookmark size={14} />
                      )}
                      {t.addBookmark || "Bookmark"}
                    </button>
                    <button
                      type="button"
                      onClick={() => openNoteEditor(selectedAyah.surahId, selectedAyah.ayah)}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-xs font-medium bg-secondary text-muted-foreground hover:text-foreground transition-colors"
                    >
                      <StickyNote size={14} /> {t.note || "Note"}
                    </button>
                    <button
                      type="button"
                      onClick={() => setSelectedAyah(null)}
                      className="p-1.5 rounded-xl text-muted-foreground hover:text-foreground hover:bg-secondary transition-colors"
                      aria-label={lang === "ar" ? "إغلاق" : "Close"}
                    >
                      <XCircle size={15} />
                    </button>
                  </div>
                </div>
              )}

              {/* Single-page Madinah Mushaf (fits 100% inside reading viewport without vertical scroll) */}
              <div className="max-w-3xl w-full mx-auto my-1 sm:my-2 flex-1 min-h-0 flex flex-col min-w-0">
                <MushafFrame
                  pageNumber={currentPage}
                  juzNumber={currentJuz}
                  surahName={currentSurahName}
                  viewportRef={mushafViewportRef}
                  allowFallbackScroll={needsFallbackScroll}
                  onTapNext={() => goToPage(currentPage + 1)}
                  onTapPrev={() => goToPage(currentPage - 1)}
                  className={cn("flex-1 min-h-0", nightMode && "night-mode")}
                >
                  <div ref={mushafContentRef} className="my-auto w-full">
                    <motion.div
                      key={currentPage}
                      initial={{ opacity: 0.4 }}
                      animate={{ opacity: 1 }}
                      transition={{ duration: 0.18 }}
                    >
                      {renderMushafGroups(surahGroups)}
                    </motion.div>
                  </div>
                </MushafFrame>
              </div>

              {/* Page navigation bar below mushaf — RTL order: Prev on right, pages R→L, Next on left */}
              <div
                dir="rtl"
                data-testid="mushaf-page-nav-bar"
                className="flex items-center justify-between gap-2 mt-1.5 mb-0.5 px-2.5 sm:px-0 min-w-0 shrink-0"
              >
                <button
                  type="button"
                  onClick={() => goToPage(currentPage - 1)}
                  disabled={currentPage <= 1}
                  className="mushaf-nav-btn"
                >
                  <ChevronRight size={15} />
                  <span>{lang === "ar" ? "السابقة" : "Prev"}</span>
                </button>

                <div dir="rtl" className="flex items-center gap-1.5">
                  {[-2, -1, 0, 1, 2].map((offset) => {
                    const p = currentPage + offset;
                    if (p < 1 || p > 604) return null;
                    return (
                      <button
                        key={p}
                        type="button"
                        onClick={() => goToPage(p)}
                        className={cn(
                          "mushaf-page-pill",
                          p === currentPage
                            ? "mushaf-page-pill-active"
                            : "mushaf-page-pill-inactive"
                        )}
                      >
                        {p}
                      </button>
                    );
                  })}
                </div>

                <button
                  type="button"
                  onClick={() => goToPage(currentPage + 1)}
                  disabled={currentPage >= 604}
                  className="mushaf-nav-btn"
                >
                  <span>{lang === "ar" ? "التالية" : "Next"}</span>
                  <ChevronLeft size={15} />
                </button>
              </div>

              {/* Offline / download audio & sync status strip (compact; hidden on mobile when idle so Mushaf fills screen) */}
              {currentAudioScope && (
                <div
                  className={cn(
                    "flex-wrap items-center justify-between gap-2 mt-1 px-2.5 sm:px-1 shrink-0",
                    (!isOnline || audioDownloading || pendingSyncCount > 0) ? "flex" : "hidden sm:flex",
                  )}
                >
                  <div className="flex flex-wrap items-center gap-2">
                    {isOnline ? <Wifi size={14} className="text-emerald-500" /> : <WifiOff size={14} className="text-amber-500" />}
                    <span className="text-[10px] text-muted-foreground">
                      {isOnline
                        ? (quranOfflineReady ? (t.offlineReady || "Available offline") : (t.offlineNotReady || "Download required"))
                        : (lang === "ar" ? "وضع عدم الاتصال" : "Offline mode")}
                    </span>
                    {audioScopeCached === true ? (
                      <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-700 dark:text-emerald-400">
                        {lang === "ar" ? "الصوت محمّل" : "Audio offline"}
                      </span>
                    ) : audioScopeCached === false ? (
                      <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-secondary text-muted-foreground">
                        {lang === "ar" ? "بث عبر الإنترنت" : "Online audio"}
                      </span>
                    ) : null}
                    {pendingSyncCount > 0 && (
                      <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-700 dark:text-amber-400">
                        {lang === "ar" ? `مزامنة معلّقة (${pendingSyncCount})` : `Sync pending (${pendingSyncCount})`}
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-2">
                    {audioScopeCached === false && isOnline && !audioDownloading && (
                      <button type="button" onClick={() => void handleDownloadAudioScope()} className="flex items-center gap-1 text-[10px] font-semibold text-primary hover:text-primary/80">
                        <Download size={12} /> {t.downloadForOffline || "Download audio"}
                      </button>
                    )}
                    {audioDownloading && audioDownloadProgress && (
                      <div className="flex items-center gap-2">
                        <span className="text-[10px] text-muted-foreground">
                          {audioDownloadProgress.done}/{audioDownloadProgress.total}
                        </span>
                        <button type="button" onClick={() => audioDownloadAbortRef.current?.abort()} className="text-[10px] text-destructive">
                          <XCircle size={12} />
                        </button>
                      </div>
                    )}
                    {audioScopeCached === true && (
                      <button type="button" onClick={() => void handleRemoveAudioScope()} className="text-[10px] text-muted-foreground hover:text-destructive">
                        {t.removeOfflineAudio || "Remove offline audio"}
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => setBrowseMode("downloads")}
                      className="text-[10px] font-semibold text-primary hover:underline"
                    >
                      {lang === "ar" ? "إدارة التحميلات" : "Downloads"}
                    </button>
                  </div>
                </div>
              )}
            </div>
          );
        })()}

        {/* ═══════════════════════════════════════════════════════════
            SURAH / JUZ / HIZB / SEARCH navigation
        ═══════════════════════════════════════════════════════════ */}
        {(browseMode === "surah" || browseMode === "juz" || browseMode === "hizb" || browseMode === "search") && (
          <div className="space-y-4 pb-24">
            {/* Tab switcher */}
            <div className="flex gap-1 p-1 bg-secondary rounded-2xl">
              {(["surah", "juz", "hizb", "search"] as const).map((tab) => (
                <button
                  key={tab}
                  onClick={() => { setBrowseMode(tab); setActiveNavTab(tab as typeof activeNavTab); }}
                  className={cn(
                    "flex-1 py-2.5 rounded-xl text-xs font-bold uppercase tracking-wider transition-all",
                    browseMode === tab
                      ? "bg-card text-primary shadow-sm"
                      : "text-muted-foreground hover:text-foreground"
                  )}
                >
                  {tab === "surah" ? (t.surah || "Surah")
                    : tab === "juz" ? (t.juz || "Juz")
                      : tab === "hizb" ? "Hizb"
                        : (t.search || "Search")}
                </button>
              ))}
            </div>

            {/* Surah list */}
            {browseMode === "surah" && (
              <div className="space-y-1">
                <div className="card-elevated flex items-center gap-3 px-4 py-2 mb-3">
                  <Search size={16} className="text-muted-foreground shrink-0" />
                  <input
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder={t.searchSurah || "Search surah..."}
                    className="flex-1 h-10 bg-transparent border-none outline-none text-sm text-foreground placeholder:text-muted-foreground"
                  />
                </div>
                {filteredSurahs.map((s, i) => (
                  <motion.div
                    key={s.id}
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: Math.min(i * 0.015, 0.3) }}
                    onClick={() => goToPage(getSurahStartPage(s.id))}
                    className="flex items-center gap-3 p-3 rounded-2xl cursor-pointer hover:bg-secondary/60 transition-all border-b border-border/30 last:border-0"
                  >
                    <div className="relative w-10 h-10 shrink-0">
                      <svg viewBox="0 0 100 100" fill="currentColor" className="absolute inset-0 text-primary/15 w-full h-full">
                        <path d="M50 0 L64 36 L100 50 L64 64 L50 100 L36 64 L0 50 L36 36 Z" />
                      </svg>
                      <span className="absolute inset-0 flex items-center justify-center text-[11px] font-bold text-primary">{s.id}</span>
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <p className="text-sm font-bold text-foreground">{s.transliteration}</p>
                        <span className="text-sm font-amiri text-primary">{s.name}</span>
                      </div>
                      <p className="text-[10px] text-muted-foreground uppercase tracking-wider">{s.type} · {s.total_verses} {t.verses || "verses"}</p>
                    </div>
                    <ChevronRight size={16} className={cn("text-muted-foreground shrink-0", lang === "ar" && "rotate-180")} />
                  </motion.div>
                ))}
              </div>
            )}

            {/* Juz grid */}
            {browseMode === "juz" && (
              <div className="grid grid-cols-3 sm:grid-cols-5 gap-3">
                {Array.from({ length: 30 }, (_, i) => i + 1).map((j) => (
                  <motion.button
                    key={j}
                    initial={{ opacity: 0, scale: 0.9 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ delay: j * 0.02 }}
                    onClick={() => goToPage(getJuzStartPage(j))}
                    className="aspect-square rounded-3xl bg-card border border-border flex flex-col items-center justify-center hover:border-primary/40 hover:shadow-md active:scale-95 transition-all"
                  >
                    <div className="w-11 h-11 rounded-2xl bg-primary/8 dark:bg-primary/15 flex items-center justify-center text-xl font-bold text-primary mb-1">
                      {j}
                    </div>
                    <p className="text-[9px] font-bold text-muted-foreground uppercase tracking-widest">{t.juz || "Juz"}</p>
                  </motion.button>
                ))}
              </div>
            )}

            {/* Hizb grid */}
            {browseMode === "hizb" && (
              <div className="grid grid-cols-3 sm:grid-cols-5 gap-2.5">
                {Array.from({ length: 60 }, (_, i) => i + 1).map((h) => {
                  const info = getHizbInfo(h);
                  return (
                    <motion.button
                      key={h}
                      initial={{ opacity: 0, scale: 0.9 }}
                      animate={{ opacity: 1, scale: 1 }}
                      transition={{ delay: Math.min(h * 0.012, 0.35) }}
                      onClick={() => {
                        goToPage(info.page);
                        setHighlightAyah({ surahId: info.surah, ayah: info.ayah });
                      }}
                      className="rounded-2xl bg-card border border-border p-2.5 flex flex-col items-center justify-center hover:border-primary/40 active:scale-95 transition-all"
                    >
                      <div className="w-9 h-9 rounded-xl bg-secondary flex items-center justify-center text-sm font-bold text-primary">
                        {h}
                      </div>
                      <p className="text-[10px] font-bold text-foreground mt-1">
                        {lang === "ar" ? `الحزب ${h}` : `Hizb ${h}`}
                      </p>
                      <p className="text-[9px] text-muted-foreground tabular-nums">
                        {info.surah}:{info.ayah} · {lang === "ar" ? `ص ${info.page}` : `P.${info.page}`}
                      </p>
                    </motion.button>
                  );
                })}
              </div>
            )}

            {/* Ayah & Surah Search */}
            {browseMode === "search" && (
              <div className="space-y-3">
                <div className="card-elevated flex items-center gap-3 px-4 py-2">
                  <Search size={16} className="text-muted-foreground shrink-0" />
                  <input
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder={lang === "ar" ? "ابحث باسم السورة، الآية، 2:255، أو رقم الصفحة..." : "Search surah, ayah text, 2:255, or page 1-604..."}
                    autoFocus
                    className="flex-1 h-10 bg-transparent border-none outline-none text-sm text-foreground placeholder:text-muted-foreground"
                  />
                </div>

                {pageJumpMatch && (
                  <button
                    type="button"
                    onClick={() => { goToPage(pageJumpMatch.page); setSearch(""); }}
                    className="w-full flex items-center justify-between p-3 rounded-2xl bg-primary/10 border border-primary/25 hover:bg-primary/15 transition-all text-left"
                  >
                    <span className="text-sm font-semibold text-primary">
                      {lang === "ar" ? `الانتقال إلى صفحة ${pageJumpMatch.page}` : `Go to Madinah Mushaf Page ${pageJumpMatch.page}`}
                    </span>
                    <span className="text-xs text-muted-foreground">
                      {lang === "ar" ? `الجزء ${pageJumpMatch.juz}` : `Juz ${pageJumpMatch.juz}`}
                    </span>
                  </button>
                )}

                {search && filteredSurahs.length > 0 && (
                  <div className="space-y-1">
                    {filteredSurahs.slice(0, 10).map((s) => {
                      const startPage = getSurahStartPage(s.id);
                      const startJuz = getJuzForPage(startPage);
                      return (
                        <button
                          key={s.id}
                          onClick={() => { goToPage(startPage); setSearch(""); }}
                          className="w-full flex items-center justify-between gap-3 p-3 rounded-2xl bg-card border border-border hover:border-primary/30 transition-all text-left"
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <span className="w-9 h-9 rounded-xl bg-primary/10 flex items-center justify-center text-xs font-bold text-primary shrink-0">{s.id}</span>
                            <div className="min-w-0">
                              <p className="text-sm font-semibold text-foreground truncate">{s.transliteration}</p>
                              <p className="text-xs text-muted-foreground font-amiri">{s.name} · {s.total_verses} {t.verses || "verses"}</p>
                            </div>
                          </div>
                          <span className="text-[11px] text-muted-foreground shrink-0 tabular-nums">
                            {lang === "ar" ? `ص ${startPage} · ج ${startJuz}` : `P.${startPage} · Juz ${startJuz}`}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                )}

                {search && ayahSearchResults.length > 0 && (
                  <div className="space-y-2">
                    <p className="text-xs font-bold text-muted-foreground uppercase tracking-wider px-1">
                      {lang === "ar" ? "نتائج الآيات" : "Matching Ayahs"} ({ayahSearchResults.length})
                    </p>
                    {ayahSearchResults.map((res) => (
                      <button
                        key={`${res.surahId}:${res.ayah}`}
                        type="button"
                        onClick={() => {
                          goToPage(res.page);
                          setHighlightAyah({ surahId: res.surahId, ayah: res.ayah });
                          setSearch("");
                        }}
                        className="w-full p-3.5 rounded-2xl bg-card border border-border hover:border-primary/35 transition-all text-right space-y-1.5"
                      >
                        <div className="flex items-center justify-between gap-2 text-xs text-muted-foreground" dir={lang === "ar" ? "rtl" : "ltr"}>
                          <span className="font-semibold text-primary">
                            {lang === "ar" ? res.surahName : res.transliteration} · {res.surahId}:{res.ayah}
                          </span>
                          <span className="tabular-nums">
                            {lang === "ar" ? `صفحة ${res.page} · الجزء ${res.juz}` : `Page ${res.page} · Juz ${res.juz}`}
                          </span>
                        </div>
                        <p className="font-amiri text-base leading-relaxed text-foreground line-clamp-2" dir="rtl">
                          {res.text}
                        </p>
                      </button>
                    ))}
                  </div>
                )}

                {search && !pageJumpMatch && filteredSurahs.length === 0 && ayahSearchResults.length === 0 && (
                  <p className="text-center text-sm text-muted-foreground py-8">{t.noLessonsFound || "No results found."}</p>
                )}
              </div>
            )}
          </div>
        )}

        {/* ═══════════════════════════════════════════════════════════
            MEMORIZATION
        ═══════════════════════════════════════════════════════════ */}
        {browseMode === "memorization" && (
          <div className="pb-24">
            <QuranMemorization />
          </div>
        )}

        {/* ═══════════════════════════════════════════════════════════
            OFFLINE DOWNLOADS MANAGER
        ═══════════════════════════════════════════════════════════ */}
        {browseMode === "downloads" && (
          <QuranDownloadManager
            quranData={quranData}
            reciterId={audio.reciterId}
            onSelectReciter={audio.setReciter}
            isOnline={isOnline}
            quranTextReady={quranOfflineReady}
            onRefreshStatus={() => {
              void isQuranTextCached().then(setQuranOfflineReady);
              if (currentAudioScope) {
                void isAudioScopeCached(currentAudioScope, quranData).then(setAudioScopeCached);
              }
            }}
            pendingSyncCount={pendingSyncCount}
            onSyncNow={() => {
              if (!user?.uid) return;
              void syncPendingQuranData(user.uid).then(({ synced, remaining }) => {
                setPendingSyncCount(remaining);
                if (synced > 0) {
                  void loadBookmarksAndNotes();
                  toast.success(lang === "ar" ? "تمت مزامنة البيانات" : "Quran data synced");
                }
              });
            }}
          />
        )}

        {/* ═══════════════════════════════════════════════════════════
            BOOKMARKS & NOTES
        ═══════════════════════════════════════════════════════════ */}
        {browseMode === "bookmarks" && (
          <div className="space-y-6 pb-24">
            {/* Bookmarks section */}
            <section>
              <div className="flex items-center gap-2 mb-3">
                <div className="w-8 h-8 rounded-xl bg-amber-500/15 flex items-center justify-center">
                  <Bookmark size={16} className="text-amber-500" />
                </div>
                <h2 className="text-base font-bold text-foreground">{t.bookmarks || "Bookmarks"}</h2>
                <span className="text-xs text-muted-foreground">({bookmarks.length})</span>
              </div>
              {!user ? (
                <div className="card-elevated py-10 text-center text-sm text-muted-foreground">{t.loginToAccess || "Sign in to view bookmarks"}</div>
              ) : bookmarkNoteLoading ? (
                <div className="card-elevated py-10 text-center"><div className="w-6 h-6 border-2 border-primary border-t-transparent rounded-full animate-spin mx-auto" /></div>
              ) : bookmarks.length === 0 ? (
                <div className="card-elevated py-10 text-center text-sm text-muted-foreground">{t.noBookmarks || "No bookmarks yet."}</div>
              ) : (
                <div className="space-y-3">
                  {bookmarks.map((b) => (
                    <div key={b.id} className="card-elevated relative overflow-hidden">
                      <div className="absolute top-0 left-0 w-1 h-full bg-amber-500 rounded-l-3xl" />
                      <div className="pl-3 flex items-start justify-between gap-3">
                        <div className="flex-1 min-w-0">
                          <p className="text-xs font-bold text-primary mb-1 flex flex-wrap items-center gap-2">
                            <span>{b.surahId}. {lang === "ar" ? b.surahName : b.surahTransliteration} · {t.ayah || "Ayah"} {b.ayah}</span>
                            {b.label && (
                              <span className="px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-700 dark:text-amber-300 text-[10px]">
                                {b.label}
                              </span>
                            )}
                          </p>
                          <p className="text-lg font-amiri leading-loose text-foreground text-right line-clamp-2" dir="rtl">{b.textPreview}</p>
                        </div>
                        <button onClick={() => void toggleBookmark(b.surahId, b.ayah, b.textPreview, b.surahName, b.surahTransliteration)} className="p-2 rounded-xl text-destructive hover:bg-destructive/8 transition-colors shrink-0">
                          <Trash2 size={15} />
                        </button>
                      </div>
                      <div className="mt-3 flex gap-2 pl-3">
                        <Button size="sm" variant="outline" className="rounded-xl h-8 text-xs" onClick={() => openAyahInReader(b.surahId, b.ayah)}>
                          <BookOpen size={13} className="mr-1.5" /> {t.openAyah || "Open"}
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>

            {/* Notes section */}
            <section>
              <div className="flex items-center gap-2 mb-3">
                <div className="w-8 h-8 rounded-xl bg-primary/10 flex items-center justify-center">
                  <StickyNote size={16} className="text-primary" />
                </div>
                <h2 className="text-base font-bold text-foreground">{t.notes || "Notes"}</h2>
                <span className="text-xs text-muted-foreground">({notes.length})</span>
              </div>
              {bookmarkNoteLoading ? (
                <div className="card-elevated py-10 text-center"><div className="w-6 h-6 border-2 border-primary border-t-transparent rounded-full animate-spin mx-auto" /></div>
              ) : notes.length === 0 ? (
                <div className="card-elevated py-10 text-center text-sm text-muted-foreground">{t.noNotes || "No notes yet."}</div>
              ) : (
                <div className="space-y-3">
                  {notes.map((n) => (
                    <div key={n.id} className="card-elevated relative overflow-hidden">
                      <div className="absolute top-0 left-0 w-1 h-full bg-primary/60 rounded-l-3xl" />
                      <div className="pl-3">
                        <div className="flex items-start justify-between gap-2">
                          <p className="text-xs font-bold text-primary mb-1">
                            {n.surahId}. {lang === "ar" ? n.surahName : n.surahTransliteration} · {t.ayah || "Ayah"} {n.ayah}
                          </p>
                          <div className="flex gap-1 shrink-0">
                            <button onClick={() => { openAyahInReader(n.surahId, n.ayah); setTimeout(() => openNoteEditor(n.surahId, n.ayah), 300); }} className="p-1.5 rounded-lg text-primary hover:bg-primary/10 transition-colors"><Pencil size={14} /></button>
                            <button onClick={() => void handleDeleteNote(n.surahId, n.ayah)} className="p-1.5 rounded-lg text-destructive hover:bg-destructive/8 transition-colors"><Trash2 size={14} /></button>
                          </div>
                        </div>
                        <p className="text-base font-amiri text-muted-foreground leading-relaxed text-right line-clamp-1 mb-2" dir="rtl">{n.textPreview}</p>
                        <div className="bg-primary/5 rounded-2xl p-3 border border-primary/10">
                          <p className="text-xs text-foreground/80 leading-relaxed">{n.note}</p>
                        </div>
                        <div className="mt-2">
                          <Button size="sm" variant="outline" className="rounded-xl h-8 text-xs" onClick={() => openAyahInReader(n.surahId, n.ayah)}>
                            <BookOpen size={13} className="mr-1.5" /> {t.openAyah || "Open"}
                          </Button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </div>
        )}

        {/* ═══════════════════════════════════════════════════════════
            SETTINGS
        ═══════════════════════════════════════════════════════════ */}
        {browseMode === "settings" && (
          <div className="space-y-4 pb-24">
            <div className="card-elevated">
              <h3 className="text-sm font-bold text-foreground mb-4 flex items-center gap-2">
                <Type size={16} className="text-primary" />
                {lang === "ar" ? "حجم الخط" : "Arabic Font Size"}
              </h3>
              <div className="flex gap-2 flex-wrap">
                {(["sm", "md", "lg", "xl"] as FontSize[]).map((size) => (
                  <button
                    key={size}
                    onClick={() => setFontSize(size)}
                    className={cn(
                      "flex-1 py-3 rounded-2xl border text-sm font-bold transition-all",
                      fontSize === size
                        ? "bg-primary text-primary-foreground border-transparent"
                        : "border-border text-muted-foreground hover:border-primary/30"
                    )}
                  >
                    {FONT_SIZE_LABELS[size]}
                  </button>
                ))}
              </div>
              {/* Preview */}
              <div className="mt-4 p-4 bg-secondary/40 rounded-2xl text-right" dir="rtl">
                <p className={cn("font-amiri text-foreground leading-loose", FONT_SIZES[fontSize])}>
                  بِسۡمِ ٱللَّهِ ٱلرَّحۡمَٰنِ ٱلرَّحِيمِ
                </p>
              </div>
            </div>

            <div className="card-elevated">
              <h3 className="text-sm font-bold text-foreground mb-4 flex items-center gap-2">
                <Moon size={16} className="text-primary" />
                {lang === "ar" ? "وضع القراءة الليلي" : "Night Reading Mode"}
              </h3>
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-foreground">{lang === "ar" ? "خلفية داكنة للقراءة الليلية" : "Dark background for night reading"}</p>
                  <p className="text-xs text-muted-foreground">{lang === "ar" ? "يقلل إجهاد العينين في الإضاءة المنخفضة" : "Reduces eye strain in low light"}</p>
                </div>
                <button
                  onClick={() => setNightMode(!nightMode)}
                  className={cn(
                    "relative w-12 h-6 rounded-full transition-colors",
                    nightMode ? "bg-primary" : "bg-secondary border border-border"
                  )}
                >
                  <span className={cn("absolute top-0.5 left-0.5 w-5 h-5 rounded-full bg-background shadow-sm transition-transform", nightMode && "translate-x-6")} />
                </button>
              </div>
            </div>

            <div className="card-elevated">
              <h3 className="text-sm font-bold text-foreground mb-3 flex items-center gap-2">
                <AlignCenter size={16} className="text-primary" />
                {lang === "ar" ? "معلومات الصفحة" : "Page Information"}
              </h3>
              <div className="grid grid-cols-2 gap-3 text-sm">
                <div className="bg-secondary/50 rounded-2xl p-3">
                  <p className="text-xs text-muted-foreground">{lang === "ar" ? "الصفحة الحالية" : "Current Page"}</p>
                  <p className="font-bold text-foreground text-lg">{currentPage} <span className="text-muted-foreground text-sm font-normal">/ 604</span></p>
                </div>
                <div className="bg-secondary/50 rounded-2xl p-3">
                  <p className="text-xs text-muted-foreground">{lang === "ar" ? "الجزء" : "Current Juz"}</p>
                  <p className="font-bold text-foreground text-lg">{currentJuz} <span className="text-muted-foreground text-sm font-normal">/ 30</span></p>
                </div>
                <div className="bg-secondary/50 rounded-2xl p-3">
                  <p className="text-xs text-muted-foreground">{lang === "ar" ? "الإشارات المرجعية" : "Bookmarks"}</p>
                  <p className="font-bold text-foreground text-lg">{bookmarks.length}</p>
                </div>
                <div className="bg-secondary/50 rounded-2xl p-3">
                  <p className="text-xs text-muted-foreground">{lang === "ar" ? "الملاحظات" : "Notes"}</p>
                  <p className="font-bold text-foreground text-lg">{notes.length}</p>
                </div>
              </div>
            </div>

            <Button
              variant="outline"
              className="w-full rounded-2xl"
              onClick={() => setBrowseMode("pages")}
            >
              <BookOpen size={16} className="mr-2" />
              {lang === "ar" ? "العودة إلى القراءة" : "Back to Reading"}
            </Button>
          </div>
        )}
        {/* ── Contextual Ayah Audio Player (triggered by Ayah long-press or Play) ── */}
        <QuranBottomControls
          audio={{ ...audio, playlistLength: audioPlaylist.length }}
          currentPage={currentPage}
          totalPages={604}
          isOpen={browseMode === "pages" && (audioPlayerOpen || audio.isPlaying)}
          isOnline={isOnline}
          onDismiss={() => {
            audio.stop();
            setAudioPlayerOpen(false);
          }}
          onOpenDownloads={() => setBrowseMode("downloads")}
          onOpenSidebar={() => setIsSidebarOpen(true)}
          onPrevPage={() => goToPage(currentPage - 1)}
          onNextPage={() => goToPage(currentPage + 1)}
        />
      </div>
    </div >
  );
}
