import React from 'react';
import QiblaCompass from '@/components/QiblaCompass';
import { motion } from 'framer-motion';
import { Compass } from 'lucide-react';
import { useLang } from '@/contexts/langContext';

const QiblaPage: React.FC = () => {
  const { lang, dir } = useLang();

  return (
    <div className="min-h-screen bg-background pb-36 md:pb-12" dir={dir}>
      {/* Header */}
      <div className="bg-emerald-deep dark:bg-card text-ivory dark:text-foreground px-4 sm:px-6 pt-7 pb-14 rounded-b-[2.5rem] relative overflow-hidden transition-colors">
        <div className="absolute top-0 right-0 w-56 h-56 bg-white/5 dark:bg-primary/5 rounded-full -mr-16 -mt-16 blur-3xl pointer-events-none" />
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="relative z-10 max-w-2xl mx-auto"
        >
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-white/15 dark:bg-muted flex items-center justify-center">
              <Compass size={22} className="text-ivory dark:text-foreground" />
            </div>
            <div>
              <h1 className="text-xl font-bold">
                {lang === 'ar' ? 'اتجاه القبلة' : 'Qibla Direction'}
              </h1>
              <p className="text-xs text-ivory/80 dark:text-muted-foreground">
                {lang === 'ar'
                  ? 'اتجاه الكعبة الدقيق باستخدام GPS'
                  : 'Accurate Kaaba direction using GPS and sensors'}
              </p>
            </div>
          </div>
        </motion.div>
      </div>

      {/* Compass card — overlaps header */}
      <div className="px-4 -mt-10 relative z-10 max-w-2xl mx-auto">
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: 0.2, duration: 0.5 }}
        >
          <QiblaCompass />
        </motion.div>
      </div>

      {/* Info card */}
      <div className="max-w-2xl mx-auto mt-6 px-4">
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.35 }}
          className="bg-card border border-border rounded-3xl p-6 premium-shadow"
        >
          <h3 className="text-sm font-bold text-foreground mb-2">
            {lang === 'ar' ? 'لماذا الدقة مهمة؟' : 'Why is accuracy important?'}
          </h3>
          <p className="text-xs text-muted-foreground leading-relaxed">
            {lang === 'ar'
              ? 'القبلة هي الاتجاه الثابت نحو الكعبة المشرفة في المسجد الحرام بمكة المكرمة. يجب على كل مسلم استقبالها عند أداء الصلاة أينما كان في العالم.'
              : 'The Qibla is the fixed direction towards the Kaaba in the Grand Mosque in Makkah, Saudi Arabia. All Muslims face this direction when performing their prayers, wherever they are in the world.'}
          </p>
        </motion.div>
      </div>
    </div>
  );
};

export default QiblaPage;
