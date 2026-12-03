import { motion } from "framer-motion";
import { Clock, Volume2 } from "lucide-react";
import { useLang } from "@/contexts/langContext";
import { usePrayerTimes } from "@/hooks/usePrayerTimes";
import { useNavigate } from "react-router-dom";
import { DateTime } from "luxon";
import { cn } from "@/lib/utils";

export default function PrayerTimesCard() {
  const { t, lang } = useLang();
  const navigate = useNavigate();
  const { prayerTimes, nextPrayer, isLoading } = usePrayerTimes();

  if (isLoading) {
    return (
      <div className="card-elevated py-8 flex flex-col items-center justify-center space-y-2">
        <div className="w-6 h-6 border-2 border-primary border-t-transparent rounded-full animate-spin" />
        <p className="text-xs text-muted-foreground">{t.loading}</p>
      </div>
    );
  }

  const prayers = prayerTimes
    ? [
        { name: "Fajr", time: prayerTimes.fajr, ar: "الفجر" },
        { name: "Dhuhr", time: prayerTimes.dhuhr, ar: "الظهر" },
        { name: "Asr", time: prayerTimes.asr, ar: "العصر" },
        { name: "Maghrib", time: prayerTimes.maghrib, ar: "المغرب" },
        { name: "Isha", time: prayerTimes.isha, ar: "العشاء" },
      ]
    : [];

  return (
    <motion.div
      initial={{ opacity: 0, y: 15 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.1 }}
      className="space-y-4"
    >
      {/* Next-prayer hero card — uses primary (emerald light / gold dark) */}
      <div
        onClick={() => navigate("/prayer-times")}
        className="bg-primary text-primary-foreground rounded-[3rem] p-8 relative overflow-hidden shadow-xl cursor-pointer active:scale-[0.98] transition-transform"
      >
        <div className="absolute top-0 right-0 w-32 h-32 bg-white/5 rounded-full -mr-16 -mt-16 blur-2xl" />

        <div className="relative z-10 flex flex-col items-center">
          <p className="text-xs font-bold text-primary-foreground/60 uppercase tracking-widest mb-6">
            {t.prayerTimes}
          </p>

          {/* Circular Gauge */}
          <div className="relative w-48 h-24 mb-6">
            <svg viewBox="0 0 100 50" className="w-full h-full">
              <path
                d="M 10 45 A 35 35 0 0 1 90 45"
                fill="none"
                stroke="currentColor"
                strokeOpacity="0.15"
                strokeWidth="8"
                strokeLinecap="round"
              />
              <path
                d="M 10 45 A 35 35 0 0 1 90 45"
                fill="none"
                stroke="url(#gauge-gradient)"
                strokeWidth="8"
                strokeLinecap="round"
                strokeDasharray="125.6"
                strokeDashoffset="40"
                className="transition-all duration-1000 ease-out"
              />
              <defs>
                <linearGradient id="gauge-gradient" x1="0%" y1="0%" x2="100%" y2="0%">
                  <stop offset="0%" stopColor="rgba(255,255,255,0.4)" />
                  <stop offset="100%" stopColor="rgba(255,255,255,0.9)" />
                </linearGradient>
              </defs>
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-end pb-2">
              <p className="text-4xl font-bold tracking-tighter tabular-nums text-primary-foreground">
                {nextPrayer?.time
                  ? DateTime.fromJSDate(nextPrayer.time).toFormat("HH:mm")
                  : "--:--"}
              </p>
            </div>
          </div>

          <div className="w-full flex justify-between items-center px-4">
            <div className="text-left">
              <p className="text-[10px] font-bold text-primary-foreground/50 uppercase">
                {lang === "ar" ? "الفجر" : "Fajr"}
              </p>
              <p className="text-xs font-bold text-primary-foreground">
                {prayerTimes ? DateTime.fromJSDate(prayerTimes.fajr).toFormat("hh:mm a") : "--"}
              </p>
            </div>
            <div className="text-right">
              <p className="text-[10px] font-bold text-primary-foreground/50 uppercase">
                {lang === "ar" ? "العشاء" : "Isha"}
              </p>
              <p className="text-xs font-bold text-primary-foreground">
                {prayerTimes ? DateTime.fromJSDate(prayerTimes.isha).toFormat("hh:mm a") : "--"}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Prayer list */}
      <div className="bg-card rounded-[3rem] p-8 shadow-sm border border-border/40">
        <div className="space-y-6">
          {prayers.map((p, idx) => {
            const isNext =
              nextPrayer?.name.toLowerCase() === p.name.toLowerCase();
            return (
              <div key={p.name} className="flex items-center gap-4 relative">
                {idx < prayers.length - 1 && (
                  <div className="absolute left-2 top-8 bottom-[-1.5rem] w-[2px] bg-muted/50" />
                )}

                <div
                  className={cn(
                    "w-4 h-4 rounded-full border-4 relative z-10 shrink-0",
                    isNext
                      ? "bg-primary border-primary/20"
                      : "bg-muted border-card"
                  )}
                />

                <div
                  className={cn(
                    "flex-1 flex items-center justify-between p-4 rounded-2xl transition-all",
                    isNext
                      ? "bg-primary/10 shadow-sm border border-primary/20"
                      : "bg-muted/10 border border-transparent"
                  )}
                >
                  <div className="flex items-center gap-3">
                    <div
                      className={cn(
                        "w-10 h-10 rounded-xl flex items-center justify-center",
                        isNext
                          ? "bg-card text-primary"
                          : "bg-card text-muted-foreground"
                      )}
                    >
                      <Clock size={20} />
                    </div>
                    <div>
                      <p
                        className={cn(
                          "text-xs font-bold",
                          isNext ? "text-primary" : "text-foreground"
                        )}
                      >
                        {lang === "ar" ? p.ar : p.name}
                      </p>
                      <p className="text-[10px] text-muted-foreground font-medium">
                        {DateTime.fromJSDate(p.time).toFormat("hh:mm a")}
                      </p>
                    </div>
                  </div>
                  <div
                    className={cn(
                      "w-8 h-8 rounded-lg flex items-center justify-center",
                      isNext ? "text-primary" : "text-muted"
                    )}
                  >
                    <Volume2 size={16} />
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </motion.div>
  );
}
