import type { ReactNode } from "react";
import { Bell, BookOpen, CalendarCheck, Clock, Info, Moon, Sparkles, Volume2 } from "lucide-react";
import { toast } from "sonner";
import { useLang } from "@/contexts/langContext";
import { useNotifications } from "@/contexts/notificationContext";
import { usePrayerTimes } from "@/hooks/usePrayerTimes";
import AzanSettingsPanel from "@/components/AzanSettingsPanel";
import PrayerReminderSettingsPanel from "@/components/PrayerReminderSettingsPanel";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import type { AzkarSlot, NotificationPreferences } from "@/lib/notificationPreferences";
import type { NotificationPermissionState } from "@/lib/notificationService";
import { isAndroidTwaEnvironment } from "@/lib/androidBridge";
import { cn } from "@/lib/utils";

const AZKAR_SLOTS: AzkarSlot[] = ["morning", "evening", "night"];

interface SectionCardProps {
  icon: ReactNode;
  title: string;
  description?: string;
  testId?: string;
  children: ReactNode;
}

function SectionCard({ icon, title, description, testId, children }: SectionCardProps) {
  return (
    <section data-testid={testId} className="card-elevated p-5 space-y-4">
      <div className="flex items-start gap-3">
        <span className="text-gold-premium mt-0.5" aria-hidden="true">{icon}</span>
        <div className="space-y-0.5">
          <h2 className="text-base font-bold text-foreground">{title}</h2>
          {description && <p className="text-xs text-muted-foreground">{description}</p>}
        </div>
      </div>
      {children}
    </section>
  );
}

interface ToggleRowProps {
  id: string;
  title: string;
  description?: string;
  checked: boolean;
  disabled?: boolean;
  testId?: string;
  onCheckedChange: (checked: boolean) => void;
}

function ToggleRow({ id, title, description, checked, disabled, testId, onCheckedChange }: ToggleRowProps) {
  return (
    <div className="flex items-center justify-between gap-4 rounded-xl bg-secondary/60 p-3">
      <div className="space-y-0.5">
        <label htmlFor={id} className="text-sm font-semibold text-foreground">{title}</label>
        {description && <p className="text-[11px] text-muted-foreground">{description}</p>}
      </div>
      <Switch
        id={id}
        data-testid={testId}
        aria-label={title}
        checked={checked}
        disabled={disabled}
        onCheckedChange={onCheckedChange}
      />
    </div>
  );
}

interface TimeFieldProps {
  id: string;
  label: string;
  value: string;
  disabled?: boolean;
  onChange: (value: string) => void;
}

function TimeField({ id, label, value, disabled, onChange }: TimeFieldProps) {
  return (
    <div className="space-y-1">
      <label htmlFor={id} className="text-[11px] font-semibold text-muted-foreground">{label}</label>
      <input
        id={id}
        type="time"
        dir="ltr"
        value={value}
        disabled={disabled}
        aria-label={label}
        onChange={(event) => onChange(event.target.value)}
        className="w-full rounded-xl border border-border bg-card px-3 py-2 text-sm text-foreground disabled:opacity-50"
      />
    </div>
  );
}

function permissionLabel(permission: NotificationPermissionState, t: ReturnType<typeof useLang>["t"]): string {
  if (permission === "unsupported") return t.permissionUnsupported;
  if (permission === "granted") return t.permissionGranted;
  if (permission === "denied") return t.permissionDenied;
  return t.permissionDefault;
}

export default function NotificationsPage() {
  const { t, lang, dir } = useLang();
  const { preferences, setPreferences, permission, supported, requestPermission } = useNotifications();
  const prayer = usePrayerTimes({ autoFetchLocation: false });

  const handleOneClickEnable = async () => {
    let granted = permission === "granted";
    if (!granted && permission === "default") {
      granted = await requestPermission();
    }
    if (!granted) {
      toast.error(
        lang === "ar"
          ? "يرجى السماح بالإشعارات من المتصفح لتفعيل التذكيرات."
          : "Please allow browser notifications to enable daily reminders."
      );
      return;
    }

    setPreferences((current) => ({
      ...current,
      enabled: true,
      azkar: { ...current.azkar, enabled: true, morning: true, evening: true, night: true },
      dailyChallenge: { ...current.dailyChallenge, enabled: true },
      learningGoal: { ...current.learningGoal, enabled: true },
    }));
    prayer.setReminderSettings({ ...prayer.reminderSettings, enabled: true });
    toast.success(
      lang === "ar"
        ? "تم تفعيل التذكيرات اليومية (الصباح، الأذكار، التحديات، والصلوات)!"
        : "Daily reminders enabled (Morning Azkar, Daily Challenge, Learning & Prayers)!"
    );
  };

  const handleTestNotification = async () => {
    if (permission !== "granted") {
      const granted = await requestPermission();
      if (!granted) return;
    }
    const title = lang === "ar" ? "Golden Ahkira · تذكير تجريبي" : "Golden Ahkira · Test Reminder";
    const body =
      lang === "ar"
        ? "الإشعارات تعمل بنجاح! ستصلك تذكيرات الصباح والصلوات أثناء فتح التطبيق."
        : "Notifications are working! Morning, Azkar, and Prayer reminders will fire while the app is open.";
    try {
      if ("serviceWorker" in navigator) {
        const reg = await navigator.serviceWorker.ready;
        await reg.showNotification(title, { body, icon: "/icon-192.png", badge: "/icon-192.png" });
      } else if (typeof Notification !== "undefined") {
        new Notification(title, { body, icon: "/icon-192.png" });
      }
      toast.success(lang === "ar" ? "تم إرسال إشعار تجريبي" : "Test notification sent!");
    } catch {
      toast.error(lang === "ar" ? "تعذر عرض الإشعار التجريبي" : "Could not display test notification.");
    }
  };

  const azkarLabels: Record<AzkarSlot, string> = {
    morning: t.morningAzkar,
    evening: t.eveningAzkar,
    night: t.nightAzkar,
  };

  const updateQuiet = (patch: Partial<NotificationPreferences["quietHours"]>) => {
    setPreferences((current) => ({ ...current, quietHours: { ...current.quietHours, ...patch } }));
  };

  const updateAzkar = (patch: Partial<NotificationPreferences["azkar"]>) => {
    setPreferences((current) => ({ ...current, azkar: { ...current.azkar, ...patch } }));
  };

  const updateAzkarTime = (slot: AzkarSlot, time: string) => {
    setPreferences((current) => ({
      ...current,
      azkar: { ...current.azkar, times: { ...current.azkar.times, [slot]: time } },
    }));
  };

  const updateDaily = (patch: Partial<NotificationPreferences["dailyChallenge"]>) => {
    setPreferences((current) => ({ ...current, dailyChallenge: { ...current.dailyChallenge, ...patch } }));
  };

  const updateLearning = (patch: Partial<NotificationPreferences["learningGoal"]>) => {
    setPreferences((current) => ({ ...current, learningGoal: { ...current.learningGoal, ...patch } }));
  };

  const handleMasterChange = async (checked: boolean) => {
    setPreferences((current) => ({ ...current, enabled: checked }));
    if (checked && permission === "default") await requestPermission();
  };

  return (
    <div dir={dir} data-testid="notifications-page" className="min-h-screen bg-background px-4 py-6 pb-28 max-w-2xl mx-auto space-y-5">
      <header className="space-y-1">
        <h1 className="text-2xl font-bold text-foreground">{t.notifications}</h1>
        <p className="text-sm text-muted-foreground">{t.notificationSettingsHelp}</p>
      </header>

      <section className="card-elevated p-5 space-y-3">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-start gap-3">
            <span className="text-gold-premium mt-0.5" aria-hidden="true"><Bell size={20} /></span>
            <div className="space-y-0.5">
              <h2 className="text-base font-bold text-foreground">{t.notificationSettings}</h2>
              <p className="text-xs text-muted-foreground">{t.notificationPermissionHelp}</p>
            </div>
          </div>
          <span
            data-testid="notification-permission-status"
            className={cn(
              "shrink-0 rounded-full px-3 py-1 text-[11px] font-bold",
              permission === "granted" ? "bg-primary/15 text-primary" : "bg-muted text-muted-foreground",
            )}
          >
            {permissionLabel(permission, t)}
          </span>
        </div>

        {supported && permission === "default" && (
          <Button
            type="button"
            data-testid="notification-permission-button"
            onClick={requestPermission}
            className="w-full gold-gradient-bg text-primary-foreground"
          >
            {t.allowReminders}
          </Button>
        )}

        {supported && permission !== "denied" && (
          <div className="flex flex-wrap gap-2 pt-1">
            {!preferences.enabled && (
              <Button
                type="button"
                data-testid="notifications-one-click-enable"
                onClick={() => void handleOneClickEnable()}
                className="flex-1 emerald-gradient-bg text-ivory font-semibold"
              >
                <Sparkles size={15} className="mr-2" />
                {lang === "ar" ? "تفعيل جميع التذكيرات بنقرة واحدة" : "Enable All Daily Reminders"}
              </Button>
            )}
            {permission === "granted" && (
              <Button
                type="button"
                variant="outline"
                data-testid="notifications-test-button"
                onClick={() => void handleTestNotification()}
                className="flex-1"
              >
                <Bell size={15} className="mr-2" />
                {lang === "ar" ? "إرسال إشعار تجريبي" : "Send Test Notification"}
              </Button>
            )}
          </div>
        )}

        {supported && permission === "denied" && (
          <div className="rounded-xl border border-destructive/30 bg-destructive/5 p-3 space-y-2">
            <p className="text-xs font-semibold text-destructive">{t.notificationPermissionDeniedHelp}</p>
            <p className="text-[11px] text-muted-foreground leading-relaxed">
              {lang === "ar"
                ? "في المتصفح أو تطبيق أندرويد: افتح إعدادات الموقع (أيقونة القفل/الإعدادات بجانب العنوان) ← الإشعارات ← السماح، أو في أندرويد: الإعدادات ← التطبيقات ← Golden Ahkira ← الإشعارات ← تفعيل، ثم أعد فتح التطبيق."
                : "In your browser or Android app: open Site Settings (lock/tune icon) -> Notifications -> Allow, or on Android open Settings -> Apps -> Golden Ahkira -> Notifications -> Allow, then return here."}
            </p>
          </div>
        )}
        {!supported && <p className="text-xs text-destructive">{t.notificationUnsupportedHelp}</p>}
      </section>

      <SectionCard icon={<Bell size={18} />} title={t.notificationSettings}>
        <ToggleRow
          id="notifications-master"
          title={t.masterSwitch}
          description={t.enableAllReminders}
          checked={preferences.enabled && permission === "granted"}
          disabled={!supported || permission === "denied"}
          testId="notifications-master-switch"
          onCheckedChange={handleMasterChange}
        />
        <p className="text-[11px] text-muted-foreground">
          {permission === "denied"
            ? (lang === "ar" ? "الإشعارات محظورة حالياً من إعدادات المتصفح/النظام." : "Notifications are currently blocked by browser/system settings.")
            : preferences.enabled && permission === "granted"
              ? t.remindersEnabled
              : t.remindersDisabled}
        </p>
      </SectionCard>

      <SectionCard icon={<Moon size={18} />} title={t.quietHours} description={t.quietHoursHelp} testId="quiet-hours-card">
        <ToggleRow
          id="quiet-hours-enabled"
          title={t.quietHours}
          checked={preferences.quietHours.enabled}
          disabled={!preferences.enabled}
          testId="quiet-hours-switch"
          onCheckedChange={(checked) => updateQuiet({ enabled: checked })}
        />
        <div className={cn("grid grid-cols-2 gap-3", (!preferences.enabled || !preferences.quietHours.enabled) && "opacity-50 pointer-events-none")}>
          <TimeField
            id="quiet-hours-start"
            label={t.quietHoursStart}
            value={preferences.quietHours.start}
            disabled={!preferences.enabled || !preferences.quietHours.enabled}
            onChange={(value) => updateQuiet({ start: value })}
          />
          <TimeField
            id="quiet-hours-end"
            label={t.quietHoursEnd}
            value={preferences.quietHours.end}
            disabled={!preferences.enabled || !preferences.quietHours.enabled}
            onChange={(value) => updateQuiet({ end: value })}
          />
        </div>
      </SectionCard>

      <SectionCard icon={<BookOpen size={18} />} title={t.azkarReminders} testId="azkar-reminders-card">
        <ToggleRow
          id="azkar-enabled"
          title={t.azkarReminders}
          checked={preferences.azkar.enabled}
          disabled={!preferences.enabled}
          testId="azkar-reminders-switch"
          onCheckedChange={(checked) => updateAzkar({ enabled: checked })}
        />
        <div className={cn("space-y-3", (!preferences.enabled || !preferences.azkar.enabled) && "opacity-50 pointer-events-none")}>
          {AZKAR_SLOTS.map((slot) => (
            <div key={slot} className="space-y-2 rounded-xl border border-border/70 p-3">
              <ToggleRow
                id={`azkar-${slot}`}
                title={azkarLabels[slot]}
                checked={preferences.azkar[slot]}
                disabled={!preferences.enabled || !preferences.azkar.enabled}
                onCheckedChange={(checked) => updateAzkar({ [slot]: checked })}
              />
              <TimeField
                id={`azkar-${slot}-time`}
                label={t.reminderTime}
                value={preferences.azkar.times[slot]}
                disabled={!preferences.enabled || !preferences.azkar.enabled || !preferences.azkar[slot]}
                onChange={(value) => updateAzkarTime(slot, value)}
              />
            </div>
          ))}
        </div>
      </SectionCard>

      <SectionCard icon={<CalendarCheck size={18} />} title={t.dailyChallengeReminder} testId="daily-challenge-card">
        <ToggleRow
          id="daily-challenge-enabled"
          title={t.dailyChallengeReminder}
          checked={preferences.dailyChallenge.enabled}
          disabled={!preferences.enabled}
          testId="daily-challenge-switch"
          onCheckedChange={(checked) => updateDaily({ enabled: checked })}
        />
        <TimeField
          id="daily-challenge-time"
          label={t.reminderTime}
          value={preferences.dailyChallenge.time}
          disabled={!preferences.enabled || !preferences.dailyChallenge.enabled}
          onChange={(value) => updateDaily({ time: value })}
        />
      </SectionCard>

      <SectionCard icon={<BookOpen size={18} />} title={t.learningGoalReminder} testId="learning-goal-card">
        <ToggleRow
          id="learning-goal-enabled"
          title={t.learningGoalReminder}
          checked={preferences.learningGoal.enabled}
          disabled={!preferences.enabled}
          testId="learning-goal-switch"
          onCheckedChange={(checked) => updateLearning({ enabled: checked })}
        />
        <TimeField
          id="learning-goal-time"
          label={t.reminderTime}
          value={preferences.learningGoal.time}
          disabled={!preferences.enabled || !preferences.learningGoal.enabled}
          onChange={(value) => updateLearning({ time: value })}
        />
      </SectionCard>

      <SectionCard
        icon={<Volume2 size={18} />}
        title={lang === "ar" ? "الأذان التلقائي (أذان مكة)" : "Automatic Makkah Azan"}
        description={lang === "ar" ? "تشغيل أذان مكة المكرمة تلقائياً عند دخول وقت الصلاة" : "Play Makkah Azan automatically at each enabled prayer time"}
        testId="azan-settings-card"
      >
        <AzanSettingsPanel />
      </SectionCard>

      <SectionCard icon={<Clock size={18} />} title={t.prayerReminders} description={t.prayerRemindersHelp} testId="prayer-reminders-card">
        <PrayerReminderSettingsPanel
          permission={prayer.notificationPermission}
          settings={prayer.reminderSettings}
          onSettingsChange={prayer.setReminderSettings}
          onRequestPermission={prayer.requestNotificationPermission}
        />
      </SectionCard>

      <div className="space-y-2 rounded-2xl bg-muted/60 p-4 text-[11px] leading-relaxed text-muted-foreground" role="note">
        <p className="flex items-start gap-2">
          <Info size={15} className="mt-0.5 shrink-0 text-primary" aria-hidden="true" />
          <span>
            {isAndroidTwaEnvironment()
              ? lang === "ar"
                ? "تتم جدولة تذكيرات الصلاة محلياً على جهاز أندرويد وتعمل في الخلفية حتى عند إغلاق التطبيق أو قفل الشاشة، بشرط السماح بالإشعارات والمنبهات الدقيقة."
                : "Prayer reminders are scheduled natively on this Android device and fire reliably even when the app is closed or the screen is locked, provided notification and exact-alarm permissions are allowed."
              : t.localNotificationNotice}
          </span>
        </p>
      </div>
    </div>
  );
}
