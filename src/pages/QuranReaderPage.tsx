import { motion, AnimatePresence } from "framer-motion";
import { Search, ChevronRight, ChevronLeft } from "lucide-react";
import { useState, useEffect, useMemo, useCallback } from "react";
import { useLang } from "@/contexts/LanguageContext";
import { getPageContent, getSurahStartPage, getJuzStartPage } from "@/lib/tanzilMushafData";

interface Verse { id: number; text: string; }
interface Surah { id: number; name: string; transliteration: string; type: string; total_verses: number; verses: Verse[]; }

type BrowseMode = "pages" | "surah" | "juz";

export default function QuranReaderPage() {
  const { t } = useLang();
  const [quranData, setQuranData] = useState<Surah[]>([]);
  const [browseMode, setBrowseMode] = useState<BrowseMode>("pages");
  const [currentPage, setCurrentPage] = useState(1); // Start at page 1
  const [showSearch, setShowSearch] = useState(false);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/quran-text.json")
      .then(r => r.json())
      .then((data: Surah[]) => { setQuranData(data); setLoading(false); })
      .catch(() => setLoading(false));
  }, []);

  const filteredSurahs = useMemo(() =>
    quranData.filter(s =>
      s.name.includes(search) ||
      s.transliteration.toLowerCase().includes(search.toLowerCase())
    ), [quranData, search]);

  const pageVerses = useMemo(() => {
    if (currentPage < 1) return [];
    return getPageContent(currentPage, quranData);
  }, [currentPage, quranData]);

  const goToPage = useCallback((p: number) => {
    setCurrentPage(Math.max(1, Math.min(604, p)));
    setBrowseMode("pages");
  }, []);

  // Group verses by surah for display
  const surahGroups: { surahId: number; surahName: string; transliteration: string; verses: { ayah: number; text: string }[] }[] = [];
  for (const v of pageVerses) {
    const last = surahGroups[surahGroups.length - 1];
    if (last && last.surahId === v.surahId) {
      last.verses.push({ ayah: v.ayah, text: v.text });
    } else {
      surahGroups.push({ surahId: v.surahId, surahName: v.surahName, transliteration: v.transliteration, verses: [{ ayah: v.ayah, text: v.text }] });
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen pb-24 px-4 pt-6 max-w-lg mx-auto flex items-center justify-center">
        <p className="text-muted-foreground animate-pulse">{t.loading}</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen pb-24 px-4 pt-4 max-w-lg mx-auto">
      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
        {/* Top Navigation Tabs */}
        <div className="flex items-center justify-between mb-4 gap-2">
          <div className="flex gap-2">
            {(["pages", "surah", "juz"] as BrowseMode[]).map(m => (
              <button key={m} onClick={() => setBrowseMode(m)}
                className={`px-6 py-2.5 rounded-xl text-sm font-medium transition-all ${
                  browseMode === m ? "gold-gradient-bg text-primary-foreground" : "bg-card border border-border text-muted-foreground"
                }`}
              >
                {m === "pages" ? "Pages" : m === "surah" ? t.surah : t.juz}
              </button>
            ))}
          </div>
          <button 
            onClick={() => setShowSearch(!showSearch)}
            className="w-10 h-10 rounded-xl bg-card border border-border flex items-center justify-center text-muted-foreground hover:border-primary/40 transition-colors"
          >
            <Search size={18} />
          </button>
        </div>

        {/* Search Dialog */}
        <AnimatePresence>
          {showSearch && (
            <motion.div
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="mb-4 card-elevated"
            >
              <input
                value={search} 
                onChange={e => setSearch(e.target.value)}
                placeholder="Search surah, ayah, or juz..."
                autoFocus
                className="w-full bg-transparent border-none outline-none text-sm text-foreground placeholder:text-muted-foreground"
              />
            </motion.div>
          )}
        </AnimatePresence>

        {/* Pages Mode - Show current page */}
        {browseMode === "pages" && (
          <div>
            {/* Page Navigation */}
            <div className="flex items-center justify-between mb-4 card-elevated">
              <button
                onClick={() => goToPage(currentPage - 1)}
                disabled={currentPage <= 1}
                className="w-12 h-12 rounded-xl flex items-center justify-center disabled:opacity-30 active:scale-95 transition-transform"
              >
                <ChevronLeft size={20} className="text-foreground" />
              </button>
              <span className="text-base font-semibold text-foreground">Pages {currentPage} / 604</span>
              <button
                onClick={() => goToPage(currentPage + 1)}
                disabled={currentPage >= 604}
                className="w-12 h-12 rounded-xl flex items-center justify-center disabled:opacity-30 active:scale-95 transition-transform"
              >
                <ChevronRight size={20} className="text-foreground" />
              </button>
            </div>

            {/* Page Content */}
            <motion.div 
              key={currentPage}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="card-elevated min-h-[65vh] p-6"
            >
              {surahGroups.map((group, idx) => (
                <div key={`${group.surahId}-${group.verses[0]?.ayah}`} className={idx > 0 ? "mt-6" : ""}>
                  {/* Show surah header if first ayah is 1 */}
                  {group.verses[0]?.ayah === 1 && (
                    <div className="text-center py-4 mb-4 border-b border-primary/20">
                      <p className="text-xl font-bold text-primary mb-1">{group.transliteration}</p>
                      <p className="text-base font-amiri text-primary/80">{group.surahName}</p>
                      {group.surahId !== 1 && group.surahId !== 9 && (
                        <p className="text-foreground font-amiri text-lg mt-3 leading-loose">
                          بِسۡمِ ٱللَّهِ ٱلرَّحۡمَٰنِ ٱلرَّحِيمِ
                        </p>
                      )}
                    </div>
                  )}
                  <div className="text-right" dir="rtl">
                    {group.verses.map(v => (
                      <span key={`${group.surahId}-${v.ayah}`} className="text-foreground font-amiri text-xl leading-[2.5] inline">
                        {v.text}{" "}
                        <span className="inline-flex items-center justify-center w-7 h-7 rounded-full bg-primary/10 text-primary text-xs font-sans align-middle mx-1">
                          {v.ayah}
                        </span>{" "}
                      </span>
                    ))}
                  </div>
                </div>
              ))}
            </motion.div>
          </div>
        )}

        {/* Surah List Mode */}
        {browseMode === "surah" && (
          <div className="space-y-2">
            {filteredSurahs.map((s, i) => (
              <motion.div key={s.id}
                initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }}
                transition={{ delay: Math.min(i * 0.015, 0.5) }}
                onClick={() => goToPage(getSurahStartPage(s.id))}
                className="card-elevated flex items-center justify-between cursor-pointer hover:border-primary/40 transition-colors"
              >
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center text-sm font-bold text-primary">{s.id}</div>
                  <div>
                    <p className="text-sm font-semibold text-foreground">{s.transliteration}</p>
                    <p className="text-xs text-muted-foreground font-amiri">{s.name}</p>
                    <p className="text-[10px] text-muted-foreground">{s.type} • {s.total_verses} {t.verses}</p>
                  </div>
                </div>
                <ChevronRight size={16} className="text-muted-foreground" />
              </motion.div>
            ))}
          </div>
        )}

        {/* Juz Grid Mode */}
        {browseMode === "juz" && (
          <div className="grid grid-cols-3 gap-3">
            {Array.from({ length: 30 }, (_, i) => (
              <motion.button key={i}
                initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }}
                transition={{ delay: i * 0.02 }}
                onClick={() => goToPage(getJuzStartPage(i + 1))}
                className="py-6 rounded-xl bg-card border border-border text-center hover:border-primary/40 transition-all active:scale-95"
              >
                <p className="text-2xl font-bold text-primary mb-1">{i + 1}</p>
                <p className="text-xs text-muted-foreground">{t.juz}</p>
              </motion.button>
            ))}
          </div>
        )}
      </motion.div>
    </div>
  );
}
