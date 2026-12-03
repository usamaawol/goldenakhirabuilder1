import React from 'react';
import HijriCalendar from '@/components/HijriCalendar';
import { motion } from 'framer-motion';
import { useLang } from '@/contexts/langContext';
import { Button } from '@/components/ui/button';
import { ChevronLeft, Info } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { cn } from '@/lib/utils';

const HijriCalendarPage: React.FC = () => {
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
            <ChevronLeft className={cn("w-6 h-6", lang === 'ar' && "rotate-180")} />
          </Button>
          
          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
            className="text-center"
          >
            <h1 className="text-3xl font-bold text-ivory mb-2 font-cairo">
              {lang === 'ar' ? 'التقويم الهجري' : 'Hijri Calendar'}
            </h1>
            <p className="text-ivory/80 text-sm">
              {lang === 'ar'
                ? 'التقويم القمري الإسلامي مع المناسبات والتواريخ المهمة.'
                : 'Islamic lunar calendar with important dates and occasions.'}
            </p>
          </motion.div>
        </div>
      </div>

      {/* Main Content */}
      <div className="px-4 sm:px-6 -mt-16 relative z-10">
        <div className="max-w-2xl mx-auto">
          <HijriCalendar />
        </div>
      </div>

      {/* Footer Info */}
      <div className="max-w-2xl mx-auto mt-8 px-4 sm:px-6">
        <div className="card-elevated">
          <h4 className="text-foreground font-bold mb-2 flex items-center gap-2 text-sm">
            <Info className="w-4 h-4 text-gold-premium" />
            {lang === 'ar' ? 'حول التقويم الهجري' : 'About the Hijri Calendar'}
          </h4>
          <p className="text-xs text-muted-foreground leading-relaxed">
            {lang === 'ar' 
              ? 'يعتمد التقويم الهجري على الدورة القمرية. نظراً لأن رؤية الهلال قد تختلف من مكان لآخر، فقد تختلف التواريخ المعروضة هنا عن الإعلانات المحلية الرسمية.'
              : 'The Hijri calendar is based on the lunar cycle. Since the sighting of the new moon can vary by location, the dates displayed here may differ from official local announcements.'}
          </p>
        </div>
      </div>
    </div>
  );
};

export default HijriCalendarPage;
