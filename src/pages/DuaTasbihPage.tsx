import React, { useState } from 'react';
import DuaLibrary from '@/components/DuaLibrary';
import DigitalTasbih from '@/components/DigitalTasbih';
import { motion } from 'framer-motion';
import { useLang } from '@/contexts/langContext';
import { Button } from '@/components/ui/button';
import { ChevronLeft, BookOpen, Hash } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { cn } from '@/lib/utils';

const DuaTasbihPage: React.FC = () => {
  const { t, lang, dir } = useLang();
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState<'dua' | 'tasbih'>('dua');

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
            className="text-center space-y-4"
          >
            <div>
              <h1 className="text-3xl font-bold text-ivory mb-2 font-cairo">
                {activeTab === 'dua' 
                  ? (lang === 'ar' ? 'مكتبة الأدعية' : 'Dua Library') 
                  : (lang === 'ar' ? 'المسبحة الرقمية' : 'Digital Tasbih')}
              </h1>
              <p className="text-ivory/80 text-sm">
                {activeTab === 'dua' 
                  ? (lang === 'ar' ? 'أدعية مأثورة من القرآن الكريم والسنة النبوية.' : 'Authentic supplications from the Quran and Sunnah.')
                  : (lang === 'ar' ? 'تابع أذكارك وتسبيحاتك اليومية.' : 'Track your Dhikr and daily remembrances.')}
              </p>
            </div>

            {/* Sub-navigation Tabs */}
            <div className="flex bg-white/10 backdrop-blur-md rounded-2xl p-1 border border-white/10 max-w-[280px] mx-auto">
              <button
                type="button"
                onClick={() => setActiveTab('dua')}
                className={cn(
                  "flex-1 py-2 text-xs font-bold rounded-xl transition-all flex items-center justify-center gap-2",
                  activeTab === 'dua' ? "bg-ivory text-emerald-deep shadow-lg" : "text-ivory/75 hover:text-ivory"
                )}
              >
                <BookOpen className="w-4 h-4" />
                {lang === 'ar' ? 'أدعية' : 'Duas'}
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('tasbih')}
                className={cn(
                  "flex-1 py-2 text-xs font-bold rounded-xl transition-all flex items-center justify-center gap-2",
                  activeTab === 'tasbih' ? "bg-ivory text-emerald-deep shadow-lg" : "text-ivory/75 hover:text-ivory"
                )}
              >
                <Hash className="w-4 h-4" />
                {lang === 'ar' ? 'تسبيح' : 'Tasbih'}
              </button>
            </div>
          </motion.div>
        </div>
      </div>

      {/* Main Content */}
      <div className="px-4 sm:px-6 -mt-12 relative z-10">
        <div className="max-w-2xl mx-auto">
          <motion.div
            key={activeTab}
            initial={{ opacity: 0, x: activeTab === 'dua' ? -20 : 20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.3 }}
          >
            {activeTab === 'dua' ? <DuaLibrary /> : <DigitalTasbih />}
          </motion.div>
        </div>
      </div>

      {/* Footer Info / Motivation */}
      <div className="max-w-2xl mx-auto mt-10 px-4 sm:px-6">
        <div className="card-elevated text-center">
          <p className="text-xs text-muted-foreground leading-relaxed italic">
            {activeTab === 'dua' 
              ? '"And when My servants ask you concerning Me, then surely I am very near; I answer the prayer of the suppliant when he calls on Me..." (2:186)'
              : '"O you who have believed, remember Allah with much remembrance." (33:41)'}
          </p>
        </div>
      </div>
    </div>
  );
};

export default DuaTasbihPage;
