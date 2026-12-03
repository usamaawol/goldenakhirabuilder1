import React from 'react';
import PrayerTimesDisplay from '@/components/PrayerTimesDisplay';
import { motion } from 'framer-motion';
import { useLang } from '@/contexts/langContext';
import { Button } from '@/components/ui/button';
import { ChevronLeft } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

const PrayerTimesPage: React.FC = () => {
  const { t, lang, dir } = useLang();
  const navigate = useNavigate();

  return (
    <div className="min-h-screen bg-background pb-28 md:pb-10" dir={dir}>
      {/* Header Section */}
      <div className="bg-emerald-deep pt-8 pb-24 px-4 sm:px-6 rounded-b-[3rem] shadow-lg relative">
        <div className="max-w-2xl mx-auto">
          <Button
            variant="ghost"
            size="icon"
            onClick={() => navigate(-1)}
            aria-label={t.back || "Back"}
            className="text-ivory/75 hover:text-ivory hover:bg-white/10 rounded-full mb-4"
          >
            <ChevronLeft className="w-6 h-6" />
          </Button>
          
          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
            className="text-center"
          >
            <h1 className="text-3xl font-bold text-ivory mb-2 font-cairo">{t.prayerTimes}</h1>
            <p className="text-ivory/80 text-sm">
              {lang === 'ar'
                ? 'مواقيت الصلاة الدقيقة بناءً على موقعك الحالي.'
                : 'Accurate prayer timings based on your current location.'}
            </p>
          </motion.div>
        </div>
      </div>

      {/* Main Content */}
      <div className="px-4 sm:px-6 -mt-16 relative z-10">
        <div className="max-w-2xl mx-auto">
          <PrayerTimesDisplay />
        </div>
      </div>

      {/* Footer Info */}
      <div className="max-w-2xl mx-auto mt-8 px-4 sm:px-6">
        <div className="card-elevated text-center">
          <p className="text-xs text-muted-foreground leading-relaxed italic">
            {lang === 'ar'
              ? '«إِنَّ الصَّلَاةَ كَانَتْ عَلَى الْمُؤْمِنِينَ كِتَابًا مَّوْقُوتًا»'
              : '"Verily, the prayer is enjoined on the believers at fixed hours."'}
            <br />
            <span className="font-bold mt-2 block text-foreground not-italic">
              {lang === 'ar' ? '— سورة النساء [4:103]' : '— Surah An-Nisa [4:103]'}
            </span>
          </p>
        </div>
      </div>
    </div>
  );
};

export default PrayerTimesPage;
