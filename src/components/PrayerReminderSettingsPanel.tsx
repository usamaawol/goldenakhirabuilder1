import type { PrayerReminderSettings } from "@/lib/prayerNotificationService";
import { useLang } from "@/contexts/langContext";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Slider } from "@/components/ui/slider";
import { AlertCircle, Bell } from "lucide-react";
import { cn } from "@/lib/utils";

interface PrayerReminderSettingsPanelProps {
  permission: NotificationPermission | "unsupported";
  settings: PrayerReminderSettings;
  onSettingsChange: (settings: PrayerReminderSettings) => void;
  onRequestPermission: () => void | Promise<unknown>;
}

const PRAYER_IDS = ["fajr", "dhuhr", "asr", "maghrib", "isha"] as const;

export default function PrayerReminderSettingsPanel({
  permission,
  settings,
  onSettingsChange,
  onRequestPermission,
}: PrayerReminderSettingsPanelProps) {
  const { t } = useLang();

  if (permission === "denied" || permission === "unsupported") {
    return (
      <div data-testid="prayer-reminder-settings" className="bg-red-50 border border-red-100 rounded-2xl p-4 flex items-start gap-3">
        <AlertCircle className="w-5 h-5 text-red-500 shrink-0 mt-0.5" />
        <div className="space-y-1">
          <p className="text-sm font-bold text-red-800">{t.notificationPermissionDenied}</p>
          <p className="text-xs text-red-700">{t.notificationPermissionDeniedHelp}</p>
        </div>
      </div>
    );
  }

  if (permission === "default") {
    return (
      <div data-testid="prayer-reminder-settings" className="bg-emerald-soft/10 rounded-2xl p-6 text-center space-y-4">
        <Bell className="w-12 h-12 text-gold-premium mx-auto" aria-hidden="true" />
        <div className="space-y-1">
          <h4 className="font-bold text-emerald-deep">{t.enableNotifications}</h4>
          <p className="text-xs text-emerald-soft/80 px-4">{t.notificationPermissionHelp}</p>
        </div>
        <Button
          type="button"
          onClick={onRequestPermission}
          className="w-full bg-emerald-deep text-white rounded-xl shadow-lg shadow-emerald-deep/20"
        >
          {t.allowReminders}
        </Button>
      </div>
    );
  }

  return (
    <div data-testid="prayer-reminder-settings" className="space-y-6">
      <div className="flex items-center justify-between gap-4">
        <div className="space-y-0.5">
          <label htmlFor="prayer-reminder-master" className="text-sm font-bold text-emerald-deep">
            {t.masterSwitch}
          </label>
          <p className="text-[10px] text-muted-foreground uppercase tracking-wider">{t.enableAllReminders}</p>
        </div>
        <Switch
          id="prayer-reminder-master"
          checked={settings.enabled}
          onCheckedChange={(checked) => onSettingsChange({ ...settings, enabled: checked })}
        />
      </div>

      <div className={cn("space-y-4 transition-opacity", !settings.enabled && "opacity-50 pointer-events-none")}>
        <div className="space-y-3">
          <div className="flex justify-between items-end gap-3">
            <label htmlFor="prayer-reminder-offset" className="text-xs font-bold text-emerald-deep uppercase tracking-wider">
              {t.remindMe}
            </label>
            <span className="text-sm font-bold text-gold-premium">
              {settings.offsetMinutes} {t.minsBefore}
            </span>
          </div>
          <Slider
            id="prayer-reminder-offset"
            value={[settings.offsetMinutes]}
            max={60}
            step={5}
            onValueChange={([value]) => onSettingsChange({ ...settings, offsetMinutes: value })}
            className="py-2"
          />
        </div>

        <div className="grid grid-cols-2 gap-3 pt-2">
          {PRAYER_IDS.map((prayer) => (
            <div key={prayer} className="flex items-center justify-between gap-2 p-3 rounded-xl bg-white border border-emerald-deep/5">
              <span className="text-xs font-bold text-emerald-deep capitalize">{t[prayer]}</span>
              <Switch
                aria-label={`${t[prayer]} ${t.remindMe}`}
                checked={settings[prayer]}
                onCheckedChange={(checked) => onSettingsChange({ ...settings, [prayer]: checked })}
                className="scale-75 origin-right"
              />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
