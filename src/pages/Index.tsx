import { motion } from "framer-motion";
import { Bell, MapPin } from "lucide-react";
import StreakCard from "@/components/StreakCard";
import PrayerTimesCard from "@/components/PrayerTimesCard";
import QuickActions from "@/components/QuickActions";
import { useAuth } from "@/contexts/AuthContext";
import { useLang } from "@/contexts/LanguageContext";
import { useState, useEffect } from "react";

export default function HomePage() {
  const { userData, user } = useAuth();
  const { t, lang } = useLang();

  const [now, setNow] = useState(new Date());
  useEffect(() => {
    const interval = setInterval(() => setNow(new Date()), 30000);
    return () => clearInterval(interval);
  }, []);

  const timeStr = now.toLocaleTimeString(lang === "ar" ? "ar" : "en-US", { hour: "2-digit", minute: "2-digit", hour12: false });
  const dateStr = now.toLocaleDateString(lang === "ar" ? "ar" : "en-US", { weekday: "long", month: "long", day: "numeric" });

  return (
    <div className="min-h-screen pb-24 px-4 pt-6 max-w-lg mx-auto">
      {/* Header */}
      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="mb-5">
        <div className="flex items-start justify-between">
          <div>
            <p className="text-xs text-muted-foreground mb-0.5">{t.assalamuAlaikum}</p>
            <h1 className="text-xl font-bold text-foreground">
              {userData ? userData.name.split(" ")[0] : "User"} 👋
            </h1>
            <p className="text-xs text-muted-foreground flex items-center gap-1 mt-0.5">
              <MapPin size={10} /> {t.addisAbaba}, Ethiopia ET
            </p>
          </div>
          <button className="w-10 h-10 rounded-xl border border-border flex items-center justify-center text-muted-foreground">
            <Bell size={18} />
          </button>
        </div>

        {/* Big Clock */}
        <div className="text-center mt-4">
          <p className="text-5xl font-bold text-foreground tracking-wider">{timeStr}</p>
          <p className="text-sm text-muted-foreground mt-1">{dateStr}</p>
        </div>
      </motion.div>

      <div className="space-y-4">
        <PrayerTimesCard />

        <StreakCard
          streak={userData?.streak ?? 0}
          totalPoints={userData?.totalPoints ?? 0}
        />

        <motion.div initial={{ opacity: 0, y: 15 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.25 }}>
          <h3 className="text-sm font-semibold text-foreground mb-3">{t.quickActions}</h3>
          <QuickActions />
        </motion.div>

        {/* Daily Reminder */}
        <motion.div initial={{ opacity: 0, y: 15 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.4 }}
          className="card-elevated text-center">
          <p className="text-xs text-muted-foreground mb-1">{t.dailyReminder}</p>
          <p className="text-sm text-foreground font-amiri leading-relaxed">
            "وَمَن يَتَّقِ اللَّهَ يَجْعَل لَّهُ مَخْرَجًا"
          </p>
          <p className="text-xs text-muted-foreground mt-1">
            And whoever fears Allah — He will make for him a way out. (65:2)
          </p>
        </motion.div>
      </div>
    </div>
  );
}
