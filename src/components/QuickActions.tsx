import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { BookOpen, Target, Moon, Trophy } from "lucide-react";
import { useLang } from "@/contexts/LanguageContext";

export default function QuickActions() {
  const navigate = useNavigate();
  const { t } = useLang();

  const actions = [
    { icon: BookOpen, label: t.readQuran, sub: t.quranReader, to: "/quran" },
    { icon: Target, label: t.quranGoal, sub: t.quranChallenge, to: "/quran-challenge" },
    { icon: Moon, label: t.azkar, sub: t.dailyDhikr, to: "/azkar" },
    { icon: Trophy, label: t.leaderboard, sub: t.rankings, to: "/leaderboard" },
  ];

  return (
    <div className="grid grid-cols-2 gap-3">
      {actions.map(({ icon: Icon, label, sub, to }, i) => (
        <motion.button key={label}
          initial={{ opacity: 0, y: 15 }} animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 + i * 0.08 }}
          onClick={() => navigate(to)}
          className="flex flex-col items-start gap-1 p-4 rounded-2xl bg-card border border-border hover:border-primary/30 transition-all active:scale-95"
        >
          <Icon size={24} className="text-primary mb-1" />
          <span className="text-sm font-semibold text-foreground">{label}</span>
          <span className="text-[10px] text-muted-foreground">{sub}</span>
        </motion.button>
      ))}
    </div>
  );
}
