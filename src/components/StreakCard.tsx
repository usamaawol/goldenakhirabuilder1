import { motion } from "framer-motion";
import { Flame } from "lucide-react";
import { useLang } from "@/contexts/LanguageContext";

interface StreakCardProps {
  streak: number;
  totalPoints: number;
}

export default function StreakCard({ streak, totalPoints }: StreakCardProps) {
  const { t } = useLang();

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }}
      className="rounded-2xl gold-gradient-bg p-4 relative overflow-hidden gold-glow-strong"
    >
      <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/5 to-transparent animate-shimmer bg-[length:200%_100%] pointer-events-none" />
      
      <div className="flex items-center justify-between relative z-10">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-xl bg-primary-foreground/20 flex items-center justify-center">
            <Flame size={24} className="text-primary-foreground" />
          </div>
          <div>
            <motion.p key={streak} initial={{ y: 20, opacity: 0 }} animate={{ y: 0, opacity: 1 }}
              className="text-2xl font-bold text-primary-foreground">
              {streak} {t.dailyStreak} 🔥
            </motion.p>
            <p className="text-xs text-primary-foreground/70">{t.keepBuilding}</p>
          </div>
        </div>

        <div className="text-right">
          <motion.p key={totalPoints} initial={{ y: 20, opacity: 0 }} animate={{ y: 0, opacity: 1 }}
            className="text-2xl font-bold text-primary-foreground">
            {totalPoints}
          </motion.p>
          <p className="text-xs text-primary-foreground/70">{t.totalSAS}</p>
        </div>
      </div>
    </motion.div>
  );
}
