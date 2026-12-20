import { AnimatePresence, motion } from 'framer-motion';
import { Volume2, VolumeX, Play, RotateCcw, AlertTriangle, Loader2 } from 'lucide-react';
import { useAzan } from '@/contexts/azanContext';
import { useLang } from '@/contexts/langContext';
import { syncAndroidAzanAndReminders } from '@/lib/androidBridge';
import { Button } from '@/components/ui/button';
import { Slider } from '@/components/ui/slider';

export default function AzanPlayerBanner() {
  const { settings, state, silenceAzan, replayAzan, setVolume } = useAzan();
  const { lang, dir } = useLang();

  const visible = state.status !== 'idle' && state.activeAzan !== null;
  if (!visible || !state.activeAzan) return null;

  const { activeAzan, status, errorMessage, volume } = state;
  const prayerTitle = lang === 'ar' ? activeAzan.prayerNameAr : activeAzan.prayerNameEn;

  return (
    <AnimatePresence>
      <motion.div
        dir={dir}
        data-testid="azan-player-banner"
        initial={{ opacity: 0, y: -16 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: -16 }}
        className="fixed top-4 left-4 right-4 md:left-auto md:right-6 md:w-[390px] z-[70] rounded-3xl bg-emerald-deep text-ivory border border-gold-premium/40 shadow-2xl p-4 space-y-3"
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-2xl bg-gold-premium/20 border border-gold-premium/40 flex items-center justify-center shrink-0">
              {status === 'loading' ? (
                <Loader2 className="w-5 h-5 text-gold-premium animate-spin" />
              ) : status === 'error' || status === 'blocked' ? (
                <AlertTriangle className="w-5 h-5 text-gold-premium" />
              ) : (
                <Volume2 className="w-5 h-5 text-gold-premium animate-pulse" />
              )}
            </div>
            <div className="min-w-0">
              <p className="text-[10px] font-bold uppercase tracking-widest text-gold-premium">
                {lang === 'ar' ? 'أذان مكة المكرمة' : 'Makkah Azan'}
              </p>
              <h3 className="text-sm font-bold text-ivory truncate">
                {prayerTitle} · {activeAzan.prayerTimeFormatted}
              </h3>
              <p className="text-[11px] text-ivory/80 truncate">
                {status === 'playing'
                  ? lang === 'ar'
                    ? 'جاري تشغيل الأذان...'
                    : 'Playing Makkah Azan...'
                  : status === 'loading'
                    ? lang === 'ar'
                      ? 'جاري تحميل الصوت...'
                      : 'Loading Azan audio...'
                    : errorMessage}
              </p>
            </div>
          </div>
        </div>

        {/* Volume control */}
        <div className="flex items-center gap-3 px-1">
          <Volume2 className="w-4 h-4 text-ivory/75 shrink-0" />
          <Slider
            value={[Math.round(volume * 100)]}
            max={100}
            step={5}
            onValueChange={([v]) => setVolume((v ?? 85) / 100)}
            onValueCommit={([v]) =>
              syncAndroidAzanAndReminders({
                enabled: settings.azanEnabled,
                notificationsEnabled: settings.notificationsEnabled,
                prayers: settings.prayers,
                volume: (v ?? 85) / 100,
              })
            }
            aria-label={lang === 'ar' ? 'مستوى صوت الأذان' : 'Azan volume'}
            className="flex-1 [&_[role=slider]]:border-gold-premium [&_[role=slider]]:bg-ivory [&>span]:bg-ivory/25 [&>span>span]:bg-gold-premium"
          />
          <span className="text-[11px] font-mono text-ivory/80 w-9 text-end tabular-nums">
            {Math.round(volume * 100)}%
          </span>
        </div>

        {/* Controls */}
        <div className="flex items-center gap-2">
          <Button
            type="button"
            data-testid="silence-azan-button"
            onClick={silenceAzan}
            className="flex-1 bg-gold-premium hover:bg-gold-premium/90 text-emerald-deep font-bold rounded-xl"
          >
            <VolumeX className="w-4 h-4 mr-1.5" />
            {lang === 'ar' ? 'إيقاف الأذان' : 'Silence Azan'}
          </Button>
          <Button
            type="button"
            variant="outline"
            data-testid="replay-azan-button"
            onClick={() => void replayAzan()}
            className="border-ivory/30 bg-white/10 hover:bg-white/20 text-ivory rounded-xl"
            aria-label={lang === 'ar' ? 'إعادة تشغيل الأذان' : 'Replay Azan'}
          >
            {status === 'blocked' || status === 'error' ? (
              <Play className="w-4 h-4" />
            ) : (
              <RotateCcw className="w-4 h-4" />
            )}
          </Button>
        </div>
      </motion.div>
    </AnimatePresence>
  );
}
