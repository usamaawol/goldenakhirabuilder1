import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { RotateCcw, Plus, Minus, Settings2, CheckCircle2, Volume2, Fingerprint } from 'lucide-react';
import { useTasbih, DHIKR_PRESETS } from '@/hooks/useTasbih';
import { useLang } from '@/contexts/langContext';
import { tr } from '@/lib/i18n';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { cn } from '@/lib/utils';

const DigitalTasbih: React.FC = () => {
  const { t, lang } = useLang();
  const {
    count,
    target,
    setTarget,
    selectedDhikr,
    increment,
    decrement,
    reset,
    changeDhikr
  } = useTasbih();

  const [showConfirmReset, setShowConfirmReset] = useState(false);
  const progress = Math.min((count / target) * 100, 100);

  return (
    <div className="flex flex-col items-center space-y-8 w-full max-w-md mx-auto">
      {/* Header / Preset Selector */}
      <div className="w-full flex flex-col items-center space-y-4">
        <div className="flex flex-wrap justify-center gap-2">
          {DHIKR_PRESETS.map((d) => (
            <Button
              key={d.id}
              variant={selectedDhikr.id === d.id ? "default" : "outline"}
              size="sm"
              onClick={() => changeDhikr(d.id)}
              className={cn(
                "rounded-full text-[10px] font-bold h-8 px-4",
                selectedDhikr.id === d.id 
                  ? "bg-emerald-deep text-white shadow-lg shadow-emerald-deep/20 dark:bg-gold-premium dark:text-primary-foreground dark:shadow-gold-premium/20" 
                  : "border-emerald-deep/10 text-emerald-soft hover:bg-emerald-soft/5 dark:border-border dark:bg-card/70 dark:text-muted-foreground dark:hover:text-foreground dark:hover:border-gold-premium/30"
              )}
            >
              {lang === 'ar' ? d.ar : d.en}
            </Button>
          ))}
        </div>
        
        <div className="text-center space-y-1">
          <h2 className="text-2xl font-bold text-emerald-deep dark:text-ivory font-amiri">
            {selectedDhikr.ar}
          </h2>
          <p className="text-xs text-muted-foreground uppercase tracking-widest font-medium">
            {selectedDhikr.en}
          </p>
        </div>
      </div>

      {/* Main Counter Display */}
      <div className="relative w-64 h-64 md:w-72 md:h-72">
        {/* Progress Ring Background */}
        <svg className="w-full h-full transform -rotate-90">
          <circle
            cx="50%"
            cy="50%"
            r="45%"
            className="stroke-emerald-deep/5 dark:stroke-white/10 fill-none"
            strokeWidth="8"
          />
          <motion.circle
            cx="50%"
            cy="50%"
            r="45%"
            className="stroke-gold-premium fill-none"
            strokeWidth="8"
            strokeDasharray="283"
            initial={{ strokeDashoffset: 283 }}
            animate={{ strokeDashoffset: 283 - (283 * progress) / 100 }}
            transition={{ duration: 0.5, ease: "easeOut" }}
            strokeLinecap="round"
          />
        </svg>

        {/* Counter Content */}
        <div className="absolute inset-0 flex flex-col items-center justify-center space-y-1">
          <motion.span 
            key={count}
            initial={{ scale: 0.8, opacity: 0.5 }}
            animate={{ scale: 1, opacity: 1 }}
            className="text-6xl md:text-7xl font-bold text-emerald-deep dark:text-gold-premium tabular-nums dark:drop-shadow-[0_0_16px_rgba(229,184,75,0.25)]"
          >
            {count}
          </motion.span>
          <div className="flex items-center gap-2 text-gold-premium">
            <span className="text-xs font-bold uppercase tracking-widest">{tr(lang, { en: 'Target', ar: 'الهدف', om: 'Galma', am: 'ግብ' })}: {target}</span>
            {count >= target && <CheckCircle2 className="w-4 h-4" />}
          </div>
        </div>

        {/* Big Tap Area */}
        <button
          onClick={increment}
          className="absolute inset-0 rounded-full z-10 active:bg-emerald-deep/5 dark:active:bg-gold-premium/10 transition-colors focus:outline-none"
          aria-label="Increment counter"
        />
      </div>

      {/* Controls */}
      <div className="flex items-center justify-center gap-8 w-full">
        <Button
          variant="outline"
          size="icon"
          onClick={() => setShowConfirmReset(true)}
          className="w-12 h-12 rounded-2xl border-emerald-deep/10 text-emerald-soft hover:bg-red-50 hover:text-red-500 hover:border-red-100 dark:border-border dark:bg-card/80 dark:text-muted-foreground dark:hover:bg-destructive/15 dark:hover:text-destructive dark:hover:border-destructive/40"
        >
          <RotateCcw className="w-5 h-5" />
        </Button>

        <div className="relative group">
          <div className="absolute -inset-1 bg-gradient-to-r from-emerald-deep to-gold-premium rounded-[2.5rem] blur opacity-25 group-hover:opacity-40 transition duration-1000 group-hover:duration-200"></div>
          <Button
            size="lg"
            onClick={increment}
            className="relative w-20 h-20 rounded-[2rem] bg-emerald-deep text-white shadow-xl shadow-emerald-deep/30 dark:bg-gradient-to-br dark:from-[#F4C835] dark:to-[#D9A720] dark:text-[#111113] dark:border dark:border-gold-premium/60 dark:shadow-gold-premium/20 active:scale-90 transition-transform flex flex-col items-center justify-center gap-1"
          >
            <Fingerprint className="w-8 h-8" />
            <span className="text-[8px] uppercase font-bold tracking-tighter">{tr(lang, { en: 'Tap', ar: 'تسبيح', om: 'Tuqi', am: 'ንኪ' })}</span>
          </Button>
        </div>

        <Button
          variant="outline"
          size="icon"
          onClick={decrement}
          className="w-12 h-12 rounded-2xl border-emerald-deep/10 text-emerald-soft hover:bg-emerald-soft/5 dark:border-border dark:bg-card/80 dark:text-muted-foreground dark:hover:bg-secondary dark:hover:text-foreground"
        >
          <Minus className="w-5 h-5" />
        </Button>
      </div>

      {/* Target Settings */}
      <Card className="w-full bg-white/50 dark:bg-card/85 backdrop-blur-sm border-emerald-deep/5 dark:border-border rounded-3xl overflow-hidden">
        <CardContent className="p-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Settings2 className="w-4 h-4 text-emerald-soft dark:text-gold-premium" />
            <span className="text-xs font-bold text-emerald-deep dark:text-foreground uppercase tracking-wider">{tr(lang, { en: 'Custom Target', ar: 'الهدف المخصص', om: 'Galma Filatame', am: 'ብጁ ግብ' })}</span>
          </div>
          <div className="flex gap-2">
            {[33, 99, 100].map(t => (
              <button
                key={t}
                onClick={() => setTarget(t)}
                className={cn(
                  "px-3 py-1 rounded-lg text-[10px] font-bold transition-all",
                  target === t ? "bg-emerald-deep text-white shadow-sm dark:bg-gold-premium dark:text-primary-foreground" : "bg-emerald-soft/5 text-emerald-soft hover:bg-emerald-soft/10 dark:bg-secondary/70 dark:text-muted-foreground dark:hover:text-foreground"
                )}
              >
                {t}
              </button>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Reset Confirmation Dialog */}
      <AnimatePresence>
        {showConfirmReset && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center p-6 bg-emerald-deep/20 dark:bg-black/60 backdrop-blur-sm"
          >
            <motion.div
              initial={{ scale: 0.9, y: 20 }}
              animate={{ scale: 1, y: 0 }}
              className="bg-white dark:bg-card dark:border dark:border-border rounded-[2rem] p-8 max-w-xs w-full shadow-2xl text-center space-y-6"
            >
              <div className="w-16 h-16 bg-red-50 dark:bg-destructive/15 rounded-full flex items-center justify-center mx-auto">
                <RotateCcw className="w-8 h-8 text-red-500" />
              </div>
              <div className="space-y-2">
                <h3 className="text-xl font-bold text-emerald-deep dark:text-foreground">{tr(lang, { en: 'Reset Counter?', ar: 'إعادة ضبط العداد؟', om: 'Lakkofsicha Haquu?', am: 'መቁጠሪያውን ዳግም ማስጀመር?' })}</h3>
                <p className="text-sm text-muted-foreground">{tr(lang, { en: 'This will clear your current progress for this session.', ar: 'سيتم مسح عداد هذه الجلسة.', om: 'Kun lakkoofsa ammaa ni haqa.', am: 'ይህ የአሁኑን ቆጠራ ያጠፋል።' })}</p>
              </div>
              <div className="flex gap-3">
                <Button 
                  variant="outline" 
                  className="flex-1 rounded-xl"
                  onClick={() => setShowConfirmReset(false)}
                >
                  {tr(lang, { en: 'Cancel', ar: 'إلغاء', om: 'Dhiisi', am: 'ሰርዝ' })}
                </Button>
                <Button 
                  className="flex-1 rounded-xl bg-red-500 hover:bg-red-600 text-white"
                  onClick={() => {
                    reset();
                    setShowConfirmReset(false);
                  }}
                >
                  {tr(lang, { en: 'Reset', ar: 'إعادة ضبط', om: 'Haqi', am: 'ዳግም አስጀምር' })}
                </Button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default DigitalTasbih;
