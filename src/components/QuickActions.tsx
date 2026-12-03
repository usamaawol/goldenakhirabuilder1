import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { Moon, Calendar, CalendarCheck, Book, Hash, GraduationCap, BarChart3, MessageSquare } from "lucide-react";
import { useLang } from "@/contexts/langContext";

export default function QuickActions() {
  const navigate = useNavigate();
  const { t } = useLang();

  const actions = [
    { icon: GraduationCap, label: t.islamicEducation, sub: t.structuredLearning, to: "/islamic-learning" },
    { icon: BarChart3, label: t.learningDashboard, sub: t.learningProgress, to: "/learning-progress" },
    { icon: Calendar, label: t.hijriCalendar, sub: t.islamicDates, to: "/hijri-calendar" },
    { icon: Book, label: t.duaLibrary, sub: t.duaLibrarySub, to: "/dua-tasbih" },
    { icon: Hash, label: t.digitalTasbih, sub: t.digitalTasbihSub, to: "/dua-tasbih" },
    { icon: CalendarCheck, label: t.dailyChallenges, sub: t.todaysChallenges, to: "/daily-challenges" },
    { icon: Moon, label: t.azkar, sub: t.dailyDhikr, to: "/azkar" },
    { icon: MessageSquare, label: t.adminFeedbackTitle, sub: t.adminFeedbackHelp, to: "/feedback" },
  ];

  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
      {actions.map(({ icon: Icon, label, sub, to }, i) => (
        <motion.button key={label}
          initial={{ opacity: 0, y: 15 }} animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 + i * 0.08 }}
          onClick={() => navigate(to)}
          className="flex flex-col items-start gap-1 p-4 rounded-2xl bg-card dark:bg-[#17171A] border border-border dark:border-[#28282D] hover:border-primary/30 dark:hover:border-gold-premium/50 transition-all active:scale-95"
        >
          <Icon size={24} className="text-primary mb-1" />
          <span className="text-sm font-semibold text-foreground">{label}</span>
          <span className="text-[10px] text-muted-foreground">{sub}</span>
        </motion.button>
      ))}
    </div>
  );
}
