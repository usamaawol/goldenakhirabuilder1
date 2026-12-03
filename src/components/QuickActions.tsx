import { useNavigate } from "react-router-dom";
import {
  Moon, Calendar, CalendarCheck, Book, Hash, GraduationCap, BarChart3,
  MessageSquare, BookOpen, Clock, Compass, Heart, Download, Users, Landmark, Brain,
} from "lucide-react";
import { useLang } from "@/contexts/langContext";
import { tr } from "@/lib/i18n";

export default function QuickActions() {
  const navigate = useNavigate();
  const { t, lang } = useLang();

  const actions = [
    { icon: BookOpen, label: t.quranReader || "Qur'an Reader", sub: tr(lang, { en: "Read & Listen", ar: "قراءة واستماع", om: "Dubbisii fi Dhaggeeffadhu", am: "ማንበብ እና ማዳመጥ" }), to: "/quran" },
    { icon: Clock, label: t.prayerTimes || "Prayer Times", sub: tr(lang, { en: "Schedule & Azan", ar: "المواقيت والأذان", om: "Yeroo Salaataa fi Azaana", am: "የሶላት ጊዜ እና አዛን" }), to: "/prayer-times" },
    { icon: Compass, label: t.qibla || "Qibla", sub: tr(lang, { en: "Kaaba Direction", ar: "اتجاه القبلة", om: "Kallattii Qiblaa", am: "የቂብላ አቅጣጫ" }), to: "/qibla" },
    { icon: Moon, label: t.azkar, sub: t.dailyDhikr, to: "/azkar" },
    { icon: Landmark, label: t.fivePillarsTitle || "Five Pillars", sub: tr(lang, { en: "Core Foundations", ar: "أركان الإسلام", om: "Utubaawwan Islaamaa", am: "የእስልምና መሰረቶች" }), to: "/five-pillars" },
    { icon: GraduationCap, label: t.islamicEducation, sub: t.structuredLearning, to: "/islamic-learning" },
    { icon: Brain, label: t.openIslamicQuizzes || "Islamic Quizzes", sub: tr(lang, { en: "Test Knowledge", ar: "اختبر معلوماتك", om: "Beekumsa Qori", am: "እውቀትን ይፈትሹ" }), to: "/islamic-quizzes" },
    { icon: BarChart3, label: t.learningDashboard, sub: t.learningProgress, to: "/learning-progress" },
    { icon: Calendar, label: t.hijriCalendar, sub: t.islamicDates, to: "/hijri-calendar" },
    { icon: Book, label: t.duaLibrary, sub: t.duaLibrarySub, to: "/dua-tasbih" },
    { icon: Hash, label: t.digitalTasbih, sub: t.digitalTasbihSub, to: "/dua-tasbih" },
    { icon: CalendarCheck, label: t.dailyChallenges, sub: t.todaysChallenges, to: "/daily-challenges" },
    { icon: Heart, label: tr(lang, { en: "Journal", ar: "المجلة", om: "Jurnaalii", am: "ማስታወሻ" }), sub: tr(lang, { en: "Daily Reflections", ar: "تأملات يومية", om: "Yaadannoo Guyyaa", am: "ዕለታዊ ማስታወሻ" }), to: "/journal" },
    { icon: Download, label: tr(lang, { en: "Recitations", ar: "التلاوات", om: "Qiraatiiwwan", am: "ቅራቶች" }), sub: tr(lang, { en: "Offline Audio", ar: "صوت بدون إنترنت", om: "Sagalee Offline", am: "ያለ ኢንተርኔት" }), to: "/quran?mode=downloads" },
    { icon: Users, label: t.community || "Community", sub: tr(lang, { en: "Share & Connect", ar: "تواصل ومشاركة", om: "Hawaasa", am: "ማህበረሰብ" }), to: "/community" },
    { icon: MessageSquare, label: t.adminFeedbackTitle, sub: t.adminFeedbackHelp, to: "/feedback" },
  ];

  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
      {actions.map(({ icon: Icon, label, sub, to }) => (
        <button
          key={label}
          type="button"
          onClick={() => navigate(to)}
          className="flex flex-col items-start text-start gap-1 p-4 rounded-2xl bg-card dark:bg-[#17171A] border border-border dark:border-[#28282D] hover:border-primary/30 dark:hover:border-gold-premium/50 transition-all active:scale-95"
        >
          <Icon size={24} className="text-primary mb-1" />
          <span className="text-sm font-semibold text-foreground">{label}</span>
          <span className="text-[10px] text-muted-foreground">{sub}</span>
        </button>
      ))}
    </div>
  );
}
