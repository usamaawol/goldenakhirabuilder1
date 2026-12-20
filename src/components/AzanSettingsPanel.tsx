import { Volume2, VolumeX, Bell, Download, CheckCircle2, MapPin } from 'lucide-react';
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
import {
  isAndroidTwaEnvironment,
  syncAndroidAzanAndReminders,
} from '@/lib/androidBridge';
import { cn } from '@/lib/utils';

const PRAYER_IDS: PrayerId[] = ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'];

export default function AzanSettingsPanel() {
  const { t, lang, dir } = useLang();
  const { permission, supported, requestPermission } = useNotifications();
  const {
    settings,
    updateSettings,
    state,
    silenceAzan,
    unlockAudio,
    setVolume,
    isAudioCached,
    isCachingAudio,
    cacheCurrentAudio,
  } = useAzan();

  const inTwa = isAndroidTwaEnvironment();

  const hasSavedLocation = (() => {
    try {
      const raw = localStorage.getItem('last-location');
      const parsed = raw ? JSON.parse(raw) : null;
      return typeof parsed?.lat === 'number' && typeof parsed?.lng === 'number';
    } catch {
      return false;
    }
  })();

  const updateNativeAzanState = (
    enabled: boolean,
    prayers: Record<PrayerId, boolean>,
    volume: number,
    notificationsEnabled = settings.notificationsEnabled,
  ) => {
    if (!isAndroidTwaEnvironment()) return;
    const result = syncAndroidAzanAndReminders({ enabled, prayers, volume, notificationsEnabled });
    if (result === 'missing-location') {
      toast.error(
        lang === 'ar'
          ? 'يرجى تحديد موقعك قبل مزامنة إعدادات الأذان.'
          : 'Set your location before syncing Azan settings.',
      );
    }
  };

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
          onCheckedChange={(checked) => {
            updateSettings((prev) => ({ ...prev, azanEnabled: checked }));
            updateNativeAzanState(checked, settings.prayers, settings.volume);
          }}
        />
      </div>

      {/* Location & Device Permission Status */}
      <div
        data-testid="azan-permission-status"
        className="rounded-xl border border-border bg-card p-3 space-y-2"
      >
        <p className="text-xs font-bold text-foreground">
          {lang === 'ar' ? 'حالة الموقع والأذونات' : 'Location & Permission Status'}
        </p>
        <div className="space-y-1.5 text-xs text-muted-foreground">
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5">
              <MapPin className="w-3.5 h-3.5 text-primary" />
              {lang === 'ar' ? 'الموقع الجغرافي' : 'Location'}
            </span>
            <span className="font-semibold text-foreground">
              {hasSavedLocation ? (lang === 'ar' ? 'جاهز' : 'Ready') : (lang === 'ar' ? 'يحتاج إلى ضبط' : 'Needs attention')}
            </span>
          </div>
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5">
              <Bell className="w-3.5 h-3.5 text-primary" />
              {lang === 'ar' ? 'إشعارات الصلاة' : 'Notifications'}
            </span>
            <span className="font-semibold text-foreground">
              {permission === 'granted' ? (lang === 'ar' ? 'جاهز' : 'Ready') : (lang === 'ar' ? 'يحتاج إلى ضبط' : 'Needs attention')}
            </span>
          </div>
        </div>
      </div>

      {inTwa && (
        <Button
          type="button"
          variant="outline"
          data-testid="sync-android-azan-button"
          onClick={() => updateNativeAzanState(settings.azanEnabled, settings.prayers, settings.volume)}
          className="w-full rounded-xl"
        >
          {lang === 'ar' ? 'مزامنة إعدادات Android' : 'Sync Android Settings'}
        </Button>
      )}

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
            updateNativeAzanState(
              settings.azanEnabled,
              settings.prayers,
              settings.volume,
              checked,
            );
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
                onCheckedChange={(checked) => {
                  const prayers = { ...settings.prayers, [prayer]: checked };
                  updateSettings((prev) => ({
                    ...prev,
                    prayers,
                  }));
                  updateNativeAzanState(settings.azanEnabled, prayers, settings.volume);
                }}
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
          onValueCommit={([v]) =>
            updateNativeAzanState(settings.azanEnabled, settings.prayers, (v ?? 85) / 100)
          }
          aria-label={lang === 'ar' ? 'مستوى صوت الأذان' : 'Azan volume'}
        />
      </div>

      {/* Silence Azan when playing */}
      {state.status !== 'idle' && (
        <div className="flex">
          <Button
            type="button"
            variant="destructive"
            onClick={silenceAzan}
            className="w-full rounded-xl font-semibold"
          >
            <VolumeX className="w-4 h-4 mr-1.5" />
            {lang === 'ar' ? 'إيقاف الأذان' : 'Silence Azan'}
          </Button>
        </div>
      )}
    </div>
  );
}
