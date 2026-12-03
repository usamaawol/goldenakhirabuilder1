import { Bell, Moon, Sun, Star, Heart, Calendar, Target, Search, Download, Compass } from "lucide-react";
import { triggerAppTour } from "@/lib/onboarding";
import PrayerTimesDisplay from "@/components/PrayerTimesDisplay";
import QuickActions from "@/components/QuickActions";
import AnnouncementsPanel from "@/components/AnnouncementsPanel";
import { useAuth } from "@/contexts/authContext";
import { useLang } from "@/contexts/langContext";
import { useTheme } from "@/contexts/ThemeContext";
import { tr } from "@/lib/i18n";
import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";

// Islamic feature spotlight items — no human pictures
const FEATURES = [
  { icon: Moon,     labelEn: "Azkar",            labelAr: "أذكار",           labelOm: "Azkaara",          labelAm: "አዝካር",          to: "/azkar",                 bg: "bg-white/15 dark:bg-secondary",        iconColor: "text-ivory dark:text-ivory" },
  { icon: Target,   labelEn: "Daily Challenges", labelAr: "التحديات اليومية", labelOm: "Qormaata Guyyaa", labelAm: "ዕለታዊ ፈተናዎች", to: "/quran-challenge",       bg: "bg-gold-premium/20 dark:bg-primary/20", iconColor: "text-gold-premium dark:text-primary" },
  { icon: Calendar, labelEn: "Hijri",            labelAr: "الهجري",          labelOm: "Hijraa",           labelAm: "ሂጅሪ",          to: "/hijri-calendar",        bg: "bg-white/15 dark:bg-secondary",        iconColor: "text-ivory dark:text-ivory" },
  { icon: Star,     labelEn: "Learn",            labelAr: "تعلّم",           labelOm: "Baradhu",          labelAm: "ተማር",           to: "/islamic-learning",      bg: "bg-gold-premium/20 dark:bg-primary/20", iconColor: "text-gold-premium dark:text-primary" },
  { icon: Heart,    labelEn: "Journal",          labelAr: "مجلة",            labelOm: "Jurnaalii",        labelAm: "ማስታወሻ",         to: "/journal",               bg: "bg-white/15 dark:bg-secondary",        iconColor: "text-ivory dark:text-ivory" },
  { icon: Download, labelEn: "Recitation",       labelAr: "تحميل التلاوة",   labelOm: "Buufata Qiraa'aa", labelAm: "ቅራት አውርድ",    to: "/quran?mode=downloads",  bg: "bg-gold-premium/20 dark:bg-primary/20", iconColor: "text-gold-premium dark:text-primary" },
];

export default function HomePage() {
  const navigate = useNavigate();
  const { userData } = useAuth();
  const { t, lang, dir } = useLang();
  const { theme, toggleTheme } = useTheme();

  const [now, setNow] = useState(new Date());
  useEffect(() => {
    const interval = setInterval(() => setNow(new Date()), 30000);
    return () => clearInterval(interval);
  }, []);

  const displayName = userData?.name ?? userData?.email?.split("@")[0] ?? t.assalamuAlaikum;

  return (
    <div className="min-h-screen bg-background pb-28 md:pb-10" dir={dir}>
      {/* ── Header ── */}
      <div className="bg-emerald-deep dark:bg-gradient-to-b dark:from-[#141417] dark:to-[#0C0C0E] dark:border-b dark:border-[#27272C] text-white dark:text-foreground px-4 sm:px-6 pt-8 sm:pt-10 pb-8 sm:pb-10 rounded-b-[2rem] sm:rounded-b-[2.5rem] relative overflow-hidden transition-colors">
        {/* Decorative blobs */}
        <div className="absolute top-0 right-0 w-64 h-64 bg-white/5 dark:bg-primary/5 rounded-full -mr-20 -mt-20 blur-3xl pointer-events-none" />
        <div className="absolute bottom-0 left-0 w-48 h-48 bg-amber-500/10 dark:bg-primary/10 rounded-full -ml-10 -mb-10 blur-2xl pointer-events-none" />

        <div className="relative z-10 max-w-7xl mx-auto">
          <div className="flex items-start justify-between mb-8">
            <div>
              <h1 className="text-2xl font-bold mb-1">
                {t.assalamuAlaikum}!
              </h1>
              <p className="text-white/70 dark:text-muted-foreground text-sm">
                {displayName}
              </p>
            </div>
            <div className="flex items-center gap-1.5 sm:gap-2">
              <button
                type="button"
                data-tour="tour-btn"
                onClick={triggerAppTour}
                className="w-10 h-10 sm:w-11 sm:h-11 rounded-full bg-white/15 dark:bg-muted backdrop-blur-md flex items-center justify-center hover:bg-white/25 transition-colors"
                aria-label={tr(lang, { en: "App Tour", ar: "جولة التطبيق", om: "Daawwannaa Appii", am: "የመተግበሪያ ጉብኝት" })}
                title={tr(lang, { en: "App Tour", ar: "جولة التطبيق", om: "Daawwannaa Appii", am: "የመተግበሪያ ጉብኝት" })}
              >
                <Compass size={20} className="text-gold-premium" />
              </button>
              <button
                type="button"
                data-tour="theme-btn"
                onClick={toggleTheme}
                className="w-10 h-10 sm:w-11 sm:h-11 rounded-full bg-white/15 dark:bg-muted backdrop-blur-md flex items-center justify-center hover:bg-white/25 transition-colors"
                aria-label={
                  theme === "dark"
                    ? (lang === "ar" ? "التبديل إلى الوضع النهاري" : "Switch to light mode")
                    : (lang === "ar" ? "التبديل إلى الوضع الليلي" : "Switch to night mode")
                }
                title={
                  theme === "dark"
                    ? (lang === "ar" ? "الوضع النهاري" : "Light Mode")
                    : (lang === "ar" ? "الوضع الليلي" : "Night Mode")
                }
              >
                {theme === "dark" ? (
                  <Sun size={20} className="text-gold-premium" />
                ) : (
                  <Moon size={20} className="text-white" />
                )}
              </button>
              <button
                type="button"
                data-tour="search-btn"
                onClick={() => navigate("/search")}
                className="w-11 h-11 rounded-full bg-white/15 dark:bg-muted backdrop-blur-md flex items-center justify-center hover:bg-white/25 transition-colors"
                aria-label={t.search || "Search"}
              >
                <Search size={20} className="text-white dark:text-foreground" />
              </button>
              <button
                type="button"
                data-tour="notifications-btn"
                onClick={() => navigate("/notifications")}
                className="w-11 h-11 rounded-full bg-white/15 dark:bg-muted backdrop-blur-md flex items-center justify-center relative hover:bg-white/25 transition-colors"
                aria-label={t.notifications || "Notifications"}
              >
                <Bell size={20} className="text-white dark:text-foreground" />
                <span className="absolute top-2.5 right-2.5 w-2.5 h-2.5 bg-amber-500 dark:bg-primary border-2 border-emerald-deep dark:border-card rounded-full" />
              </button>
            </div>
          </div>

          {/* Islamic feature spotlight — responsive across mobile, tablet, desktop */}
          <div data-tour="spotlight-features" className="grid grid-cols-6 sm:flex sm:flex-wrap gap-1.5 sm:gap-5 pb-1">
            {FEATURES.map(({ icon: Icon, labelEn, labelAr, labelOm, labelAm, to, bg, iconColor }) => (
              <button
                key={labelEn}
                type="button"
                onClick={() => navigate(to)}
                className="flex flex-col items-center gap-1.5 sm:gap-2 group focus:outline-none min-w-0"
              >
                <div className="w-11 h-11 sm:w-16 sm:h-16 rounded-full border-2 border-gold-premium/50 dark:border-primary/40 p-0.5 sm:p-1 shadow-md shadow-black/15 group-hover:border-gold-premium group-hover:scale-105 transition-all">
                  <div className={`w-full h-full rounded-full ${bg} backdrop-blur-sm flex items-center justify-center`}>
                    <Icon className={`w-5 h-5 sm:w-[26px] sm:h-[26px] ${iconColor}`} />
                  </div>
                </div>
                <span className="text-[11px] sm:text-xs text-ivory/95 dark:text-foreground font-semibold tracking-wide text-center leading-tight truncate max-w-full group-hover:text-gold-premium transition-colors">
                  {tr(lang, { en: labelEn, ar: labelAr, om: labelOm, am: labelAm })}
                </span>
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* ── Content ── */}
      <div className="px-4 sm:px-6 mt-6 relative z-20 space-y-6 max-w-7xl mx-auto">

        {/* Prayer Times */}
        <div data-tour="prayer-card">
          <PrayerTimesDisplay />
        </div>

        {/* Quick Actions */}
        <div data-tour="quick-actions">
          <h3 className="text-xs font-bold text-muted-foreground uppercase tracking-widest px-1 mb-3">
            {t.quickActions}
          </h3>
          <QuickActions />
        </div>

        {/* Islamic Reminders / Hadith card */}
        <div className="card-elevated">
          <div className="flex items-center gap-3 mb-3">
            <div className="w-9 h-9 rounded-xl bg-primary/10 flex items-center justify-center">
              <Star size={18} className="text-primary" />
            </div>
            <p className="text-sm font-bold text-foreground">
              {tr(lang, { en: "Hadith of the Day", ar: "حديث اليوم", om: "Hadiisa Har'aa", am: "የዕለቱ ሐዲስ" })}
            </p>
          </div>
          <p className="text-sm text-foreground font-amiri text-right leading-loose mb-2" dir="rtl">
            «إِنَّمَا الأَعْمَالُ بِالنِّيَّاتِ»
          </p>
          <p className="text-xs text-muted-foreground leading-relaxed">
            {tr(lang, {
              en: "\"Actions are but by intentions, and each person shall have only that which they intended.\" (Bukhari)",
              ar: "إنما الأعمال بالنيات، وإنما لكل امرئ ما نوى. (رواه البخاري)",
              om: "\"Dalagaan niyyaa irratti hundaa'a, namni hundis waan niyyate qofa argata.\" (Bukhaarii)",
              am: "\"ሥራዎች ሁሉ በኒያ (በፍላጎት) ላይ የተመሰረቱ ናቸው፤ ለእያንዳንዱም ሰው ያሰበው ብቻ አለው።\" (ቡኻሪ)",
            })}
          </p>
        </div>

        {/* Announcements */}
        <div>
          <AnnouncementsPanel />
        </div>
      </div>
    </div>
  );
}
