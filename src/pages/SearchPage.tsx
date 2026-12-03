import { useState, useMemo } from "react";
import { motion } from "framer-motion";
import { Search, ArrowRight, BookOpen, GraduationCap, Moon, Clock } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useLang } from "@/contexts/langContext";

interface SearchResult {
  title: string;
  description: string;
  route: string;
  category: string;
  icon: React.ElementType;
}

const ALL_RESULTS: SearchResult[] = [
  { title: "Quran Reader", description: "Read and listen to the Holy Quran", route: "/quran", category: "Quran", icon: BookOpen },
  { title: "Prayer Times", description: "Daily salah times based on your location", route: "/prayer-times", category: "Worship", icon: Clock },
  { title: "Azkar", description: "Morning, evening and after-salah adhkar", route: "/azkar", category: "Dhikr", icon: Moon },
  { title: "Dua Library", description: "Supplications from Quran and Sunnah", route: "/dua-tasbih", category: "Dhikr", icon: Moon },
  { title: "Digital Tasbih", description: "Count your dhikr digitally", route: "/dua-tasbih", category: "Dhikr", icon: Moon },
  { title: "Qibla Compass", description: "Find the direction of the Kaaba", route: "/qibla", category: "Worship", icon: Clock },
  { title: "Hijri Calendar", description: "Islamic calendar and important dates", route: "/hijri-calendar", category: "Calendar", icon: Clock },
  { title: "Islamic Education", description: "Structured learning tracks and lessons", route: "/islamic-learning", category: "Education", icon: GraduationCap },
  { title: "Five Pillars", description: "Learn the foundations of Islam", route: "/five-pillars", category: "Education", icon: GraduationCap },
  { title: "Islamic Quizzes", description: "Test your Islamic knowledge", route: "/islamic-quizzes", category: "Education", icon: GraduationCap },
  { title: "Learning Progress", description: "Track your learning achievements", route: "/learning-progress", category: "Education", icon: GraduationCap },
  { title: "Daily Challenges", description: "Complete daily Islamic challenges", route: "/daily-challenges", category: "Goals", icon: BookOpen },
  { title: "Personal Journal", description: "Write your Islamic reflections", route: "/journal", category: "Personal", icon: BookOpen },
  { title: "Community", description: "Connect with other Muslims", route: "/community", category: "Community", icon: BookOpen },
  { title: "Education Articles", description: "Read Islamic content and tips", route: "/education", category: "Education", icon: GraduationCap },
  { title: "Notifications", description: "Manage your prayer and reminder alerts", route: "/notifications", category: "Settings", icon: Clock },
  { title: "Profile & Settings", description: "Manage your account, language, and theme", route: "/profile", category: "Settings", icon: Clock },
  { title: "Feedback", description: "Send feedback or report an issue", route: "/feedback", category: "Settings", icon: Clock },
];

export default function SearchPage() {
  const { t } = useLang();
  const navigate = useNavigate();
  const [query, setQuery] = useState("");

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return ALL_RESULTS;
    return ALL_RESULTS.filter(
      (r) =>
        r.title.toLowerCase().includes(q) ||
        r.description.toLowerCase().includes(q) ||
        r.category.toLowerCase().includes(q)
    );
  }, [query]);

  const categories = useMemo(() => {
    const q = query.trim().toLowerCase();
    const filtered = q
      ? ALL_RESULTS.filter(
          (r) =>
            r.title.toLowerCase().includes(q) ||
            r.description.toLowerCase().includes(q) ||
            r.category.toLowerCase().includes(q)
        )
      : ALL_RESULTS;
    return [...new Set(filtered.map((r) => r.category))];
  }, [query]);

  return (
    <div className="min-h-screen bg-background pb-28 md:pb-10 px-4 pt-6 max-w-2xl mx-auto">
      <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }}>
        <h1 className="text-2xl font-bold text-foreground mb-1">{t.search || "Search"}</h1>
        <p className="text-xs text-muted-foreground mb-4">Find features, pages and more</p>

        {/* Search input */}
        <div className="relative mb-6">
          <Search size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-muted-foreground pointer-events-none" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search features, prayers, learning..."
            className="w-full pl-11 pr-4 py-3 rounded-2xl bg-card border border-border text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary text-sm"
            autoFocus
          />
        </div>

        {results.length === 0 ? (
          <div className="text-center py-16 text-muted-foreground">
            <Search size={40} className="mx-auto mb-3 opacity-30" />
            <p className="text-sm">No results found for &ldquo;{query}&rdquo;</p>
          </div>
        ) : (
          <div className="space-y-6">
            {categories.map((cat) => {
              const catResults = results.filter((r) => r.category === cat);
              return (
                <div key={cat}>
                  <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest mb-2 px-1">
                    {cat}
                  </p>
                  <div className="space-y-2">
                    {catResults.map((item) => (
                      <motion.button
                        key={item.route + item.title}
                        initial={{ opacity: 0, x: -8 }}
                        animate={{ opacity: 1, x: 0 }}
                        onClick={() => navigate(item.route)}
                        className="w-full flex items-center gap-3 p-4 rounded-2xl bg-card border border-border hover:border-primary/30 hover:bg-primary/5 transition-all active:scale-[0.98] text-left"
                      >
                        <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center shrink-0">
                          <item.icon size={18} className="text-primary" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-semibold text-foreground truncate">{item.title}</p>
                          <p className="text-[11px] text-muted-foreground truncate">{item.description}</p>
                        </div>
                        <ArrowRight size={16} className="text-muted-foreground shrink-0" />
                      </motion.button>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </motion.div>
    </div>
  );
}
