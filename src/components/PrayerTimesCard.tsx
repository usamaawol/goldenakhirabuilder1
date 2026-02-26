import { motion } from "framer-motion";
import { MapPin } from "lucide-react";
import { useLang } from "@/contexts/LanguageContext";
import { useState, useEffect } from "react";

// Addis Ababa approximate prayer times
const prayerData = [
  { en: "Fajr", ar: "الفجر", time: "5:12" },
  { en: "Dhuhr", ar: "الظهر", time: "12:30" },
  { en: "Asr", ar: "العصر", time: "15:45" },
  { en: "Maghrib", ar: "المغرب", time: "18:15" },
  { en: "Isha", ar: "العشاء", time: "19:45" },
];

function getNextPrayerIdx() {
  const now = new Date();
  const mins = now.getHours() * 60 + now.getMinutes();
  const times = [312, 750, 945, 1095, 1185]; // approx minutes
  for (let i = 0; i < times.length; i++) {
    if (mins < times[i]) return i;
  }
  return 0; // next day fajr
}

function getTimeRemaining(prayerIdx: number) {
  const now = new Date();
  const mins = now.getHours() * 60 + now.getMinutes();
  const times = [312, 750, 945, 1095, 1185];
  let diff = times[prayerIdx] - mins;
  if (diff < 0) diff += 1440;
  const h = Math.floor(diff / 60);
  const m = diff % 60;
  return h > 0 ? `${h}h ${m}m` : `${m}m`;
}

export default function PrayerTimesCard() {
  const { t, lang } = useLang();
  const [nextIdx, setNextIdx] = useState(getNextPrayerIdx());
  const [remaining, setRemaining] = useState(getTimeRemaining(nextIdx));

  useEffect(() => {
    const interval = setInterval(() => {
      const idx = getNextPrayerIdx();
      setNextIdx(idx);
      setRemaining(getTimeRemaining(idx));
    }, 30000);
    return () => clearInterval(interval);
  }, []);

  const next = prayerData[nextIdx];

  return (
    <motion.div initial={{ opacity: 0, y: 15 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}
      className="space-y-3">
      
      {/* Next Prayer Card */}
      <div className="card-elevated gold-border-glow text-center py-5">
        <p className="text-xs text-muted-foreground mb-1">{t.nextPrayer}</p>
        <p className="text-2xl font-bold text-foreground">{lang === "ar" ? next.ar : next.en}</p>
        <p className="text-sm text-muted-foreground font-amiri">{lang === "ar" ? next.en : next.ar}</p>
        <div className="flex items-center justify-center gap-1 mt-2">
          <div className="w-2 h-2 rounded-full gold-gradient-bg" />
          <span className="text-sm text-primary font-medium">{remaining} {t.away}</span>
        </div>
      </div>

      {/* All prayers */}
      <div className="card-elevated">
        <div className="flex items-center justify-between mb-3">
          <h3 className="text-sm font-semibold text-foreground">{t.prayerTimes}</h3>
          <span className="text-xs text-muted-foreground flex items-center gap-1">
            <MapPin size={12} /> {t.addisAbaba}
          </span>
        </div>
        <div className="flex justify-between">
          {prayerData.map((p, i) => (
            <div key={p.en}
              className={`flex flex-col items-center gap-1.5 px-2 py-2 rounded-xl transition-all ${
                i === nextIdx ? "gold-gradient-bg" : ""
              }`}
            >
              <span className={`text-[10px] font-semibold ${i === nextIdx ? "text-primary-foreground" : "text-muted-foreground"}`}>
                {lang === "ar" ? p.ar : p.en}
              </span>
              <span className={`text-xs font-bold ${i === nextIdx ? "text-primary-foreground" : "text-foreground/70"}`}>
                {p.time}
              </span>
            </div>
          ))}
        </div>
      </div>
    </motion.div>
  );
}
