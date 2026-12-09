import { DEFAULT_AZAN_SETTINGS, AZAN_SETTINGS_STORAGE_KEY } from '@/lib/azanTypes';
import {
  DEFAULT_REMINDER_SETTINGS,
  type PrayerId,
  type PrayerReminderSettings,
} from '@/lib/prayerNotificationService';

const PRAYER_IDS: PrayerId[] = ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'];

let lastDispatchedSyncUrl = '';

export function resetAndroidSyncDedup(): void {
  lastDispatchedSyncUrl = '';
}

export function isAndroidTwaEnvironment(): boolean {
  if (typeof window === 'undefined') return false;
  const referrer = typeof document !== 'undefined' ? document.referrer : '';
  if (referrer.startsWith('android-app://')) return true;
  try {
    if (sessionStorage.getItem('golden-akhira-twa-session') === '1') return true;
  } catch {
    // Ignore storage restrictions
  }
  const isStandalone =
    Boolean(window.matchMedia?.('(display-mode: standalone)')?.matches) ||
    Boolean(window.matchMedia?.('(display-mode: fullscreen)')?.matches);
  return isStandalone && /Android/i.test(navigator.userAgent || '');
}

function encodePrayersMask(prayers?: Partial<Record<PrayerId, boolean>> | null): number {
  if (!prayers) return 0;
  let mask = 0;
  PRAYER_IDS.forEach((id, idx) => {
    if (prayers[id]) mask |= 1 << idx;
  });
  return mask;
}

function readStoredReminderSettings(): PrayerReminderSettings {
  try {
    const raw = localStorage.getItem('prayer-reminder-settings');
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<PrayerReminderSettings>;
      return {
        enabled:
          typeof parsed.enabled === 'boolean'
            ? parsed.enabled
            : DEFAULT_REMINDER_SETTINGS.enabled,
        offsetMinutes:
          typeof parsed.offsetMinutes === 'number'
            ? parsed.offsetMinutes
            : DEFAULT_REMINDER_SETTINGS.offsetMinutes,
        fajr: typeof parsed.fajr === 'boolean' ? parsed.fajr : DEFAULT_REMINDER_SETTINGS.fajr,
        dhuhr: typeof parsed.dhuhr === 'boolean' ? parsed.dhuhr : DEFAULT_REMINDER_SETTINGS.dhuhr,
        asr: typeof parsed.asr === 'boolean' ? parsed.asr : DEFAULT_REMINDER_SETTINGS.asr,
        maghrib:
          typeof parsed.maghrib === 'boolean' ? parsed.maghrib : DEFAULT_REMINDER_SETTINGS.maghrib,
        isha: typeof parsed.isha === 'boolean' ? parsed.isha : DEFAULT_REMINDER_SETTINGS.isha,
      };
    }
  } catch {
    // Fall back to defaults
  }
  return DEFAULT_REMINDER_SETTINGS;
}

export function buildAndroidAzanSettingsUrl(
  enabled: boolean,
  prayers: Record<PrayerId, boolean>,
  volume: number,
  reminderOverride?: PrayerReminderSettings,
): string {
  let lat = 21.4225;
  let lng = 39.8262;
  let method = 'MuslimWorldLeague';
  let madhab = 'Shafi';

  try {
    const locRaw = localStorage.getItem('last-location');
    const loc = locRaw ? JSON.parse(locRaw) : null;
    if (typeof loc?.lat === 'number') lat = loc.lat;
    if (typeof loc?.lng === 'number') lng = loc.lng;
  } catch {
    // Use default coordinates
  }

  try {
    const psRaw = localStorage.getItem('prayer-settings');
    const ps = psRaw ? JSON.parse(psRaw) : null;
    if (typeof ps?.method === 'string' && ps.method) method = ps.method;
    if (typeof ps?.madhab === 'string' && ps.madhab) madhab = ps.madhab;
  } catch {
    // Use default calculation settings
  }

  const reminder = reminderOverride ?? readStoredReminderSettings();

  const params = new URLSearchParams({
    lat: String(lat),
    lng: String(lng),
    method,
    madhab,
    enabled: enabled ? '1' : '0',
    prayers: String(encodePrayersMask(prayers)),
    volume: String(volume),
    remEnabled: reminder.enabled ? '1' : '0',
    remPrayers: String(encodePrayersMask(reminder)),
    remOffset: String(reminder.offsetMinutes),
  });
  return `goldenakhira://azan-sync?${params.toString()}`;
}

export function syncAndroidAzanAndReminders(overrides?: {
  enabled?: boolean;
  prayers?: Record<PrayerId, boolean>;
  volume?: number;
  reminder?: PrayerReminderSettings;
}): boolean {
  if (!isAndroidTwaEnvironment()) return false;

  let azanEnabled = DEFAULT_AZAN_SETTINGS.azanEnabled;
  let azanPrayers = DEFAULT_AZAN_SETTINGS.prayers;
  let azanVolume = DEFAULT_AZAN_SETTINGS.volume;

  try {
    const raw = localStorage.getItem(AZAN_SETTINGS_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (typeof parsed?.azanEnabled === 'boolean') azanEnabled = parsed.azanEnabled;
      if (parsed?.prayers && typeof parsed.prayers === 'object') {
        azanPrayers = { ...DEFAULT_AZAN_SETTINGS.prayers, ...parsed.prayers };
      }
      if (typeof parsed?.volume === 'number') azanVolume = parsed.volume;
    }
  } catch {
    // Fall back to defaults
  }

  const url = buildAndroidAzanSettingsUrl(
    overrides?.enabled ?? azanEnabled,
    overrides?.prayers ?? azanPrayers,
    overrides?.volume ?? azanVolume,
    overrides?.reminder,
  );
  if (lastDispatchedSyncUrl === url) return false;
  lastDispatchedSyncUrl = url;
  window.location.href = url;
  return true;
}
