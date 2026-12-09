import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { MapPin, Settings2, Clock, RefreshCw, Info, X } from 'lucide-react';
import { usePrayerTimes } from '@/hooks/usePrayerTimes';
import { useLang } from '@/contexts/langContext';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { CALCULATION_METHODS, CalculationMethodName } from '@/lib/prayerService';
import { cn } from '@/lib/utils';
import PrayerReminderSettingsPanel from '@/components/PrayerReminderSettingsPanel';
import AzanSettingsPanel from '@/components/AzanSettingsPanel';
import { DateTime } from 'luxon';

const PrayerTimesDisplay: React.FC = () => {
  const { t, lang } = useLang();
  const {
    location,
    settings,
    setSettings,
    reminderSettings,
    setReminderSettings,
    requestNotificationPermission,
    notificationPermission,
    prayerTimes,
    nextPrayer,
    isLoading,
    error,
    refreshLocation,
  } = usePrayerTimes();

  const [showSettings, setShowSettings] = useState(false);
  const [noticeDismissed, setNoticeDismissed] = useState(false);
  const deviceTimezone = typeof Intl !== 'undefined' ? Intl.DateTimeFormat().resolvedOptions().timeZone : '';

  const prayers = prayerTimes ? [
    { name: 'Fajr', time: prayerTimes.fajr, ar: 'الفجر' },
    { name: 'Sunrise', time: prayerTimes.sunrise, ar: 'الشروق' },
    { name: 'Dhuhr', time: prayerTimes.dhuhr, ar: 'الظهر' },
    { name: 'Asr', time: prayerTimes.asr, ar: 'العصر' },
    { name: 'Maghrib', time: prayerTimes.maghrib, ar: 'المغرب' },
    { name: 'Isha', time: prayerTimes.isha, ar: 'العشاء' },
  ] : [];

  if (isLoading) {
    return (
      <div className="flex flex-col items-center justify-center py-12">
        <RefreshCw className="w-12 h-12 text-gold-premium animate-spin mb-4" />
        <p className="text-emerald-soft font-medium">{t.loading}</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Next Prayer Countdown Card */}
      {nextPrayer && (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="relative overflow-hidden rounded-[2rem] bg-emerald-deep dark:bg-gradient-to-br dark:from-[#1B1B1F] dark:to-[#111114] dark:border dark:border-gold-premium/30 p-8 text-white shadow-xl shadow-emerald-deep/20 dark:shadow-black/50"
        >
          {/* Background Decorative Element */}
          <div className="absolute top-0 right-0 -translate-y-1/4 translate-x-1/4 w-64 h-64 bg-gold-premium/10 rounded-full blur-3xl" />
          
          <div className="relative z-10 flex flex-col items-center text-center">
            <span className="text-ivory/80 text-sm font-medium mb-2 uppercase tracking-widest">
              {t.nextPrayer}
            </span>
            <h2 className="text-4xl font-bold mb-1 text-ivory">
              {lang === 'ar' 
                ? prayers.find(p => p.name.toLowerCase() === nextPrayer.name.toLowerCase())?.ar 
                : nextPrayer.name}
            </h2>
            <div className="flex items-center gap-2 mb-6">
              <Clock className="w-4 h-4 text-gold-premium" />
              <span className="text-ivory/80">
                {DateTime.fromJSDate(nextPrayer.time).toFormat('hh:mm a')}
              </span>
            </div>
            
            <div className="bg-white/10 backdrop-blur-md rounded-2xl px-8 py-4 border border-white/10">
              <span className="text-3xl font-bold text-gold-premium tabular-nums">
                {nextPrayer.countdown}
              </span>
              <span className="text-xs text-ivory/75 block mt-1">{t.away}</span>
            </div>
          </div>
        </motion.div>
      )}

      {/* Prayer Times List */}
      <Card className="border-border bg-card/95 backdrop-blur-sm overflow-hidden rounded-[2rem] premium-shadow">
        <CardHeader className="pb-2 border-b border-border">
          <div className="flex justify-between items-center">
            <div>
              <CardTitle className="text-foreground text-lg">{t.prayerTimes}</CardTitle>
              <div className="flex items-center gap-1 mt-1">
                <MapPin className="w-3 h-3 text-primary" />
                <span className="text-xs text-muted-foreground">
                  {location
                    ? `${location.label ? `${location.label} · ` : ''}${location.lat.toFixed(2)}, ${location.lng.toFixed(2)}${deviceTimezone ? ` (${deviceTimezone})` : ''}`
                    : (lang === 'ar' ? 'بانتظار الموقع...' : 'Location required...')}
                </span>
              </div>
            </div>
            <div className="flex gap-2">
              <Button
                variant="ghost"
                size="icon"
                onClick={refreshLocation}
                aria-label="Refresh prayer location"
                className="text-muted-foreground hover:text-foreground hover:bg-secondary rounded-full"
              >
                <RefreshCw className="w-4 h-4" />
              </Button>
              <Button
                variant="ghost"
                size="icon"
                onClick={() => setShowSettings(!showSettings)}
                aria-label={t.settings || "Prayer settings"}
                className={cn(
                  "rounded-full transition-colors",
                  showSettings ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground hover:bg-secondary"
                )}
              >
                <Settings2 className="w-4 h-4" />
              </Button>
            </div>
          </div>
        </CardHeader>
        
        <CardContent className="p-0">
          <AnimatePresence>
            {showSettings && (
              <motion.div
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: 'auto', opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                className="bg-secondary/50 border-b border-border overflow-hidden"
              >
                <Tabs defaultValue="calculation" className="w-full">
                  <TabsList className="w-full bg-secondary rounded-none h-12">
                    <TabsTrigger value="calculation" className="flex-1 rounded-none data-[state=active]:bg-card data-[state=active]:text-foreground">
                      Calculation
                    </TabsTrigger>
                    <TabsTrigger value="azan" className="flex-1 rounded-none data-[state=active]:bg-card data-[state=active]:text-foreground">
                      {lang === 'ar' ? 'الأذان' : 'Azan'}
                    </TabsTrigger>
                    <TabsTrigger value="notifications" className="flex-1 rounded-none data-[state=active]:bg-card data-[state=active]:text-foreground">
                      Notifications
                    </TabsTrigger>
                  </TabsList>

                  <TabsContent value="calculation" className="p-6 space-y-4 mt-0">
                    <div className="space-y-2">
                      <label className="text-xs font-bold text-foreground uppercase tracking-wider">Calculation Method</label>
                      <Select 
                        value={settings.method} 
                        onValueChange={(v) => setSettings({ ...settings, method: v as CalculationMethodName })}
                      >
                        <SelectTrigger className="rounded-xl border-border bg-card">
                          <SelectValue placeholder="Select Method" />
                        </SelectTrigger>
                        <SelectContent>
                          {CALCULATION_METHODS.map(m => (
                            <SelectItem key={m.value} value={m.value}>{m.label}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  </TabsContent>

                  <TabsContent value="azan" className="p-6 mt-0">
                    <AzanSettingsPanel />
                  </TabsContent>

                  <TabsContent value="notifications" className="p-6 space-y-6 mt-0">
                    <PrayerReminderSettingsPanel
                      permission={notificationPermission}
                      settings={reminderSettings}
                      onSettingsChange={setReminderSettings}
                      onRequestPermission={requestNotificationPermission}
                    />
                  </TabsContent>
                </Tabs>
              </motion.div>
            )}
          </AnimatePresence>

          <div className="divide-y divide-border">
            {prayers.map((prayer) => {
              const isNext = nextPrayer?.name.toLowerCase() === prayer.name.toLowerCase();
              return (
                <div 
                  key={prayer.name}
                  className={cn(
                    "flex items-center justify-between px-6 py-4 transition-colors",
                    isNext ? "bg-primary/10" : "hover:bg-secondary/40"
                  )}
                >
                  <div className="flex items-center gap-4">
                    <div className={cn(
                      "w-10 h-10 rounded-xl flex items-center justify-center transition-colors",
                      isNext ? "bg-gold-premium text-primary-foreground shadow-lg shadow-gold-premium/20" : "bg-secondary text-foreground"
                    )}>
                      {prayer.name === 'Fajr' && <span className="text-lg">🌅</span>}
                      {prayer.name === 'Sunrise' && <span className="text-lg">☀️</span>}
                      {prayer.name === 'Dhuhr' && <span className="text-lg">🌤️</span>}
                      {prayer.name === 'Asr' && <span className="text-lg">⛅</span>}
                      {prayer.name === 'Maghrib' && <span className="text-lg">🌇</span>}
                      {prayer.name === 'Isha' && <span className="text-lg">🌙</span>}
                    </div>
                    <div>
                      <p className={cn("font-bold", isNext ? "text-primary" : "text-foreground")}>
                        {lang === 'ar' ? prayer.ar : prayer.name}
                      </p>
                      <p className="text-[10px] text-muted-foreground uppercase tracking-widest">
                        {lang === 'ar' ? prayer.name : prayer.ar}
                      </p>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className={cn(
                      "text-xl font-bold tabular-nums",
                      isNext ? "text-gold-premium" : "text-foreground"
                    )}>
                      {DateTime.fromJSDate(prayer.time).toFormat('hh:mm')}
                    </p>
                    <p className="text-[10px] text-muted-foreground uppercase">
                      {DateTime.fromJSDate(prayer.time).toFormat('a')}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </CardContent>
      </Card>

      {error && !noticeDismissed && (
        <div
          data-testid="location-fallback-notice"
          className="flex items-center justify-between gap-2 rounded-2xl bg-secondary/70 border border-border px-3.5 py-2 text-xs text-muted-foreground"
        >
          <span className="inline-flex items-center gap-2 min-w-0">
            <Info className="w-3.5 h-3.5 text-primary shrink-0" />
            <span className="truncate">
              {location
                  ? lang === 'ar'
                    ? 'يتم استخدام المدينة المحفوظة. تفعيل الموقع يحسّن الدقة.'
                    : 'Using saved city. Enabling location improves accuracy.'
                  : lang === 'ar'
                    ? 'الموقع غير متاح. حدّد مدينة أو فعّل الموقع لعرض أوقات الصلاة.'
                    : 'Location unavailable. Set a city or enable location to see prayer times.'}
            </span>
          </span>
          <button
            type="button"
            onClick={() => setNoticeDismissed(true)}
            aria-label={lang === 'ar' ? 'إغلاق' : 'Dismiss'}
            className="p-1 rounded-lg hover:bg-muted text-muted-foreground hover:text-foreground shrink-0"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}
    </div>
  );
};

export default PrayerTimesDisplay;
