import { Volume2, VolumeX, Bell, Download, CheckCircle2, Play } from 'lucide-react';
import { toast } from 'sonner';
import { useAzan } from '@/contexts/azanContext';
import { useLang } from '@/contexts/langContext';
import { useNotifications } from '@/contexts/notificationContext';
import { MAKKAH_AZAN_SOURCES } from '@/lib/azanTypes';
import type { PrayerId } from '@/lib/prayerNotificationService';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import { Slider } from '@/components/ui/slider';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { cn } from '@/lib/utils';

const PRAYER_IDS: PrayerId[] = ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'];

export default function AzanSettingsPanel() {
  const { t, lang, dir } = useLang();
  const { permission, supported, requestPermission } = useNotifications();
  const {
    settings,
    updateSettings,
    state,
    playTestAzan,
    silenceAzan,
    unlockAudio,
    setVolume,
    isAudioCached,
    isCachingAudio,
    cacheCurrentAudio,
  } = useAzan();

  const handleEnableAudio = async () => {
    const ok = await unlockAudio();
    if (ok) {
      toast.success(
        lang === 'ar'
          ? 'تم تفعيل صوت الأذان التلقائي لهذه الجلسة.'
          : 'Azan audio enabled! Automatic playback is unlocked while the app is open.',
      );
    } else {
      toast.error(
        lang === 'ar'
          ? 'تعذر تفعيل الصوت. تحقق من اتصال الإنترنت أو اضغط تجربة الأذان.'
          : 'Could not unlock audio automatically. Try Test Azan or check your connection.',
      );
    }
  };

  const handleCacheAudio = async () => {
    const ok = await cacheCurrentAudio();
    if (ok) {
      toast.success(
        lang === 'ar' ? 'تم حفظ صوت الأذان للاستخدام بدون إنترنت.' : 'Makkah Azan cached for offline use.',
      );
    } else {
      toast.error(
        lang === 'ar'
          ? 'تعذر تخزين الملف حالياً (قد يمنع الخادم التخزين المؤقت).'
          : 'Could not cache audio file right now (network or CORS restriction).',
      );
    }
  };

  return (
    <div dir={dir} data-testid="azan-settings-panel" className="space-y-5">
      {/* Enable / Disable Automatic Azan */}
      <div className="flex items-center justify-between gap-4 rounded-xl bg-secondary/60 p-3">
        <div className="space-y-0.5">
          <label htmlFor="azan-auto-toggle" className="text-sm font-semibold text-foreground">
            {lang === 'ar' ? 'الأذان التلقائي (أذان مكة)' : 'Automatic Makkah Azan'}
          </label>
          <p className="text-[11px] text-muted-foreground">
            {lang === 'ar'
              ? 'تشغيل أذان مكة تلقائياً عند دخول وقت الصلاة'
              : 'Play full Makkah Azan automatically when each enabled prayer begins'}
          </p>
        </div>
        <Switch
          id="azan-auto-toggle"
          data-testid="azan-auto-switch"
          checked={settings.azanEnabled}
          onCheckedChange={(checked) => updateSettings((prev) => ({ ...prev, azanEnabled: checked }))}
        />
      </div>

      {/* Enable / Disable Prayer Notifications */}
      <div className="flex items-center justify-between gap-4 rounded-xl bg-secondary/60 p-3">
        <div className="space-y-0.5">
          <label htmlFor="azan-notif-toggle" className="text-sm font-semibold text-foreground">
            {lang === 'ar' ? 'إشعارات أوقات الصلاة' : 'Prayer-Time Notifications'}
          </label>
          <p className="text-[11px] text-muted-foreground">
            {lang === 'ar'
              ? 'عرض إشعار باسم ووقت الصلاة عند بدء الأذان'
              : 'Show a prayer notification identifying the prayer and time'}
          </p>
        </div>
        <Switch
          id="azan-notif-toggle"
          data-testid="azan-notif-switch"
          checked={settings.notificationsEnabled}
          onCheckedChange={async (checked) => {
            updateSettings((prev) => ({ ...prev, notificationsEnabled: checked }));
            if (checked && permission === 'default') {
              await requestPermission();
            }
          }}
        />
      </div>

      {supported && permission === 'default' && (
        <Button
          type="button"
          variant="outline"
          onClick={() => void requestPermission()}
          className="w-full rounded-xl"
        >
          <Bell className="w-4 h-4 mr-2 text-primary" />
          {lang === 'ar' ? 'السماح بإشعارات الصلاة' : 'Allow Notification Permission'}
        </Button>
      )}

      {/* One-time Audio Unlock */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-card p-3">
        <div className="space-y-0.5">
          <p className="text-xs font-bold text-foreground">
            {lang === 'ar' ? 'إذن تشغيل الصوت التلقائي' : 'Browser Audio Permission'}
          </p>
          <p className="text-[11px] text-muted-foreground">
            {state.audioUnlocked
              ? lang === 'ar'
                ? 'تم تفعيل الصوت التلقائي'
                : 'Audio unlocked for automatic playback'
              : lang === 'ar'
                ? 'اضغط مرة واحدة للسماح بالتشغيل التلقائي في المتصفح'
                : 'Tap once to allow automatic Azan audio in this browser'}
          </p>
        </div>
        <Button
          type="button"
          size="sm"
          variant={state.audioUnlocked ? 'secondary' : 'default'}
          data-testid="enable-azan-audio-button"
          onClick={() => void handleEnableAudio()}
          className="rounded-xl"
        >
          {state.audioUnlocked ? (
            <>
              <CheckCircle2 className="w-4 h-4 mr-1.5 text-primary" />
              {lang === 'ar' ? 'مفعّل' : 'Enabled'}
            </>
          ) : (
            <>
              <Volume2 className="w-4 h-4 mr-1.5" />
              {lang === 'ar' ? 'تفعيل صوت الأذان' : 'Enable Azan Audio'}
            </>
          )}
        </Button>
      </div>

      {/* Prayer Selection */}
      <div className={cn('space-y-2 transition-opacity', !settings.azanEnabled && 'opacity-50 pointer-events-none')}>
        <p className="text-xs font-bold text-foreground uppercase tracking-wider">
          {lang === 'ar' ? 'الصلوات المفعّلة للأذان' : 'Prayers Playing Azan'}
        </p>
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
          {PRAYER_IDS.map((prayer) => (
            <div
              key={prayer}
              className="flex items-center justify-between gap-2 p-3 rounded-xl bg-card border border-border"
            >
              <span className="text-xs font-bold text-foreground capitalize">{t[prayer]}</span>
              <Switch
                data-testid={`azan-prayer-${prayer}`}
                aria-label={`${t[prayer]} Azan`}
                checked={settings.prayers[prayer]}
                onCheckedChange={(checked) =>
                  updateSettings((prev) => ({
                    ...prev,
                    prayers: { ...prev.prayers, [prayer]: checked },
                  }))
                }
              />
            </div>
          ))}
        </div>
      </div>

      {/* Makkah Azan Audio Source Selection */}
      <div className="space-y-2">
        <label className="text-xs font-bold text-foreground uppercase tracking-wider block">
          {lang === 'ar' ? 'صوت أذان مكة' : 'Makkah Azan Audio'}
        </label>
        <Select
          value={settings.sourceId}
          onValueChange={(value) => updateSettings((prev) => ({ ...prev, sourceId: value }))}
        >
          <SelectTrigger className="rounded-xl border-border bg-card">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {MAKKAH_AZAN_SOURCES.map((source) => (
              <SelectItem key={source.id} value={source.id}>
                {lang === 'ar' ? source.nameAr : source.nameEn}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        {settings.sourceId === 'custom' && (
          <Input
            type="url"
            dir="ltr"
            value={settings.customAudioUrl}
            onChange={(e) => updateSettings((prev) => ({ ...prev, customAudioUrl: e.target.value }))}
            placeholder="https://.../makkah-azan.mp3"
            className="rounded-xl bg-card border-border mt-2"
          />
        )}

        <div className="flex items-center justify-between gap-2 pt-1">
          <span className="text-[11px] text-muted-foreground">
            {isAudioCached
              ? lang === 'ar'
                ? 'محفوظ للاستخدام بدون إنترنت'
                : 'Cached for offline playback'
              : lang === 'ar'
                ? 'غير محفوظ محلياً بعد'
                : 'Not cached offline yet'}
          </span>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            disabled={isCachingAudio}
            onClick={() => void handleCacheAudio()}
            className="h-7 text-xs text-primary"
          >
            <Download className="w-3.5 h-3.5 mr-1" />
            {isCachingAudio
              ? lang === 'ar'
                ? 'جاري الحفظ...'
                : 'Caching...'
              : lang === 'ar'
                ? 'حفظ بدون إنترنت'
                : 'Cache Offline'}
          </Button>
        </div>
      </div>

      {/* Volume Control */}
      <div className="space-y-2">
        <div className="flex items-center justify-between text-xs">
          <span className="font-bold text-foreground uppercase tracking-wider">
            {lang === 'ar' ? 'مستوى الصوت' : 'Azan Volume'}
          </span>
          <span className="font-bold text-primary tabular-nums">{Math.round(settings.volume * 100)}%</span>
        </div>
        <Slider
          value={[Math.round(settings.volume * 100)]}
          max={100}
          step={5}
          onValueChange={([v]) => setVolume((v ?? 85) / 100)}
          aria-label={lang === 'ar' ? 'مستوى صوت الأذان' : 'Azan volume'}
        />
      </div>

      {/* Test / Silence Actions */}
      <div className="flex flex-wrap gap-2">
        <Button
          type="button"
          data-testid="test-azan-button"
          onClick={() => void playTestAzan()}
          className="flex-1 emerald-gradient-bg text-ivory rounded-xl font-semibold"
        >
          <Play className="w-4 h-4 mr-1.5" />
          {lang === 'ar' ? 'تجربة أذان مكة' : 'Test Azan'}
        </Button>
        {state.status !== 'idle' && (
          <Button
            type="button"
            variant="destructive"
            onClick={silenceAzan}
            className="rounded-xl font-semibold"
          >
            <VolumeX className="w-4 h-4 mr-1.5" />
            {lang === 'ar' ? 'إيقاف الأذان' : 'Silence Azan'}
          </Button>
        )}
      </div>

      {/* Native Android Background Azan Sync */}
      <div className="rounded-xl border border-primary/20 bg-primary/5 p-3 space-y-2">
        <p className="text-xs font-semibold text-foreground">
          {lang === 'ar'
            ? 'أذان أندرويد في الخلفية (بدون إنترنت)'
            : 'Android Native Background Azan (Offline)'}
        </p>
        <p className="text-[11px] text-muted-foreground leading-relaxed">
          {lang === 'ar'
            ? 'في تطبيق أندرويد، قم بمزامنة موقعك وإعدادات الأذان مع نظام المنبهات الأصلي ليعمل الأذان حتى عند قفل الشاشة أو إغلاق التطبيق.'
            : 'In the Android app, sync your location and Azan settings to native Android alarms so Azan plays reliably even when the screen is off or the app is closed.'}
        </p>
        <Button
          type="button"
          variant="outline"
          onClick={() => {
            try {
              const locRaw = localStorage.getItem('last-location');
              const loc = locRaw ? JSON.parse(locRaw) : null;
              const lat = typeof loc?.lat === 'number' ? loc.lat : 21.4225;
              const lng = typeof loc?.lng === 'number' ? loc.lng : 39.8262;
              const psRaw = localStorage.getItem('prayer-settings');
              const ps = psRaw ? JSON.parse(psRaw) : null;
              const method = typeof ps?.method === 'string' ? ps.method : 'MuslimWorldLeague';
              const madhab = typeof ps?.madhab === 'string' ? ps.madhab : 'Shafi';
              let mask = 0;
              PRAYER_IDS.forEach((id, idx) => {
                if (settings.prayers[id]) mask |= 1 << idx;
              });
              const params = new URLSearchParams({
                lat: String(lat),
                lng: String(lng),
                method,
                madhab,
                enabled: settings.azanEnabled ? '1' : '0',
                prayers: String(mask),
                volume: String(settings.volume),
              });
              window.location.href = `goldenakhira://azan-sync?${params.toString()}`;
            } catch {
              window.location.href = 'goldenakhira://azan-settings';
            }
          }}
          className="w-full rounded-xl font-semibold text-xs"
        >
          <Bell className="w-3.5 h-3.5 mr-1.5" />
          {lang === 'ar' ? 'مزامنة وإعداد أذان أندرويد' : 'Sync & Configure Android Azan'}
        </Button>
      </div>
    </div>
  );
}
