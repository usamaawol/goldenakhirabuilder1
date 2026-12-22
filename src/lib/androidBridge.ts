import { DEFAULT_AZAN_SETTINGS, AZAN_SETTINGS_STORAGE_KEY } from '@/lib/azanTypes';
import { savePendingReferralCode } from '@/lib/referralService';
import {
  DEFAULT_REMINDER_SETTINGS,
  type PrayerId,
  type PrayerReminderSettings,
} from '@/lib/prayerNotificationService';

const PRAYER_IDS: PrayerId[] = ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'];
const TRUSTED_WEB_ORIGIN = 'https://goldenakhirabuilder1.vercel.app';
const NATIVE_SYNC_REQUEST = 'golden-akhira-azan-sync-v1';
const NATIVE_BROWSER_HANDOFF_REQUEST = 'golden-akhira-twa-bridge-v2';
const NATIVE_INSTALL_REFERRER_PREFIX = 'golden-akhira-install-referrer-v1:';
const NATIVE_MESSAGE_TYPE = 'golden-akhira/azan-settings';
const PRIVACY_POLICY_URL = `${TRUSTED_WEB_ORIGIN}/privacy-policypolicy`;
const NATIVE_OPEN_PRIVACY_POLICY_MESSAGE = JSON.stringify({
  type: 'golden-akhira/open-privacy-policy',
  version: 1,
});

export type AndroidAzanSettings = {
  enabled: boolean;
  notificationsEnabled: boolean;
  prayersMask: number;
  volume: number;
  location: { lat: number; lng: number };
  method: string;
  madhab: string;
  reminder: {
    enabled: boolean;
    prayersMask: number;
    offsetMinutes: number;
  };
};

export type AndroidSyncMessage =
  | { type: typeof NATIVE_MESSAGE_TYPE; version: 1; status: 'missing-location' }
  | { type: typeof NATIVE_MESSAGE_TYPE; version: 1; settings: AndroidAzanSettings };

let messagePort: MessagePort | null = null;
let nativeBrowserHandoffSupported = false;
let lastSentMessage = '';
let pendingMessage = '';
let listenerInstalled = false;

export type AndroidSyncResult =
  | 'not-twa'
  | 'missing-location'
  | 'duplicate'
  | 'waiting'
  | 'dispatched';

export function resetAndroidSyncDedup(): void {
  messagePort?.close();
  messagePort = null;
  nativeBrowserHandoffSupported = false;
  lastSentMessage = '';
  pendingMessage = '';
}

export function isAndroidTwaEnvironment(): boolean {
  if (typeof window === 'undefined') return false;
  const referrer = typeof document !== 'undefined' ? document.referrer : '';
  if (
    referrer === 'android-app://io.github.usamaawol.goldenakhira' ||
    referrer.startsWith('android-app://io.github.usamaawol.goldenakhira/')
  ) {
    return true;
  }
  try {
    if (sessionStorage.getItem('golden-akhira-twa-session') === '1') return true;
  } catch {
    // Ignore storage restrictions
  }
  return false;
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

function readStoredLocation(): { lat: number; lng: number } | null {
  try {
    const raw = localStorage.getItem('last-location');
    const location = raw ? JSON.parse(raw) : null;
    if (
      Number.isFinite(location?.lat) &&
      Number.isFinite(location?.lng) &&
      Math.abs(location.lat) <= 90 &&
      Math.abs(location.lng) <= 180
    ) {
      return { lat: location.lat, lng: location.lng };
    }
  } catch {
    // Ignore unavailable or malformed location data
  }
  return null;
}

export function buildAndroidAzanSettingsPayload(
  enabled: boolean,
  prayers: Record<PrayerId, boolean>,
  volume: number,
  reminderOverride?: PrayerReminderSettings,
  locationOverride?: { lat: number; lng: number },
  notificationsEnabledOverride?: boolean,
): AndroidSyncMessage {
  const location = locationOverride ?? readStoredLocation();
  if (
    !location ||
    !Number.isFinite(location.lat) ||
    !Number.isFinite(location.lng) ||
    Math.abs(location.lat) > 90 ||
    Math.abs(location.lng) > 180
  ) {
    return { type: NATIVE_MESSAGE_TYPE, version: 1, status: 'missing-location' };
  }

  let method = 'MuslimWorldLeague';
  let madhab = 'Shafi';

  try {
    const psRaw = localStorage.getItem('prayer-settings');
    const ps = psRaw ? JSON.parse(psRaw) : null;
    if (typeof ps?.method === 'string' && ps.method) method = ps.method;
    if (typeof ps?.madhab === 'string' && ps.madhab) madhab = ps.madhab;
  } catch {
    // Use default calculation settings
  }

  const reminder = reminderOverride ?? readStoredReminderSettings();
  let notificationsEnabled = DEFAULT_AZAN_SETTINGS.notificationsEnabled;
  try {
    const raw = localStorage.getItem(AZAN_SETTINGS_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (typeof parsed?.notificationsEnabled === 'boolean') {
        notificationsEnabled = parsed.notificationsEnabled;
      }
    }
  } catch {
    // Keep the default notification preference
  }
  const settings: AndroidAzanSettings = {
    enabled,
    notificationsEnabled: notificationsEnabledOverride ?? notificationsEnabled,
    prayersMask: encodePrayersMask(prayers),
    volume,
    location: { lat: location.lat, lng: location.lng },
    method,
    madhab,
    reminder: {
      enabled: reminder.enabled,
      prayersMask: encodePrayersMask(reminder),
      offsetMinutes: reminder.offsetMinutes,
    },
  };
  return { type: NATIVE_MESSAGE_TYPE, version: 1, settings };
}

function readAzanSettings(overrides?: {
  enabled?: boolean;
  prayers?: Record<PrayerId, boolean>;
  volume?: number;
  reminder?: PrayerReminderSettings;
  location?: { lat: number; lng: number };
  notificationsEnabled?: boolean;
}): AndroidSyncMessage {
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

  return buildAndroidAzanSettingsPayload(
    overrides?.enabled ?? azanEnabled,
    overrides?.prayers ?? azanPrayers,
    overrides?.volume ?? azanVolume,
    overrides?.reminder,
    overrides?.location,
    overrides?.notificationsEnabled,
  );
}

function sendMessage(message: string): boolean {
  if (!messagePort) {
    pendingMessage = message;
    return false;
  }
  const port = messagePort;
  try {
    port.postMessage(message);
  } catch (error) {
    if (!(error instanceof DOMException) || error.name !== 'InvalidStateError') {
      throw error;
    }
    if (messagePort === port) {
      messagePort = null;
      lastSentMessage = '';
    }
    pendingMessage = message;
    console.warn('Android settings sync channel is closed; waiting for a replacement channel.', error);
    return false;
  }
  lastSentMessage = message;
  pendingMessage = '';
  return true;
}

function handleNativeMessage(event: MessageEvent): void {
  if (
    window.location.origin === TRUSTED_WEB_ORIGIN &&
    event.origin === TRUSTED_WEB_ORIGIN &&
    typeof event.data === 'string' &&
    event.data.startsWith(NATIVE_INSTALL_REFERRER_PREFIX)
  ) {
    const code = event.data.slice(NATIVE_INSTALL_REFERRER_PREFIX.length);
    savePendingReferralCode(code);
    return;
  }

  const isInvalidMessage =
    window.location.origin !== TRUSTED_WEB_ORIGIN ||
    event.origin !== TRUSTED_WEB_ORIGIN ||
    (event.data !== NATIVE_SYNC_REQUEST && event.data !== NATIVE_BROWSER_HANDOFF_REQUEST) ||
    event.ports.length !== 1;
  const nativeHandoffEnabledAfterValidation =
    !isInvalidMessage && event.data === NATIVE_BROWSER_HANDOFF_REQUEST;
  const safeData =
    event.data === NATIVE_SYNC_REQUEST || event.data === NATIVE_BROWSER_HANDOFF_REQUEST
      ? event.data
      : '[unrecognized message data]';

  console.info('[androidBridge] Received native message.', {
    data: safeData,
    origin: event.origin,
    portCount: event.ports.length,
    nativeBrowserHandoffEnabledAfterValidation: nativeHandoffEnabledAfterValidation,
  });

  if (isInvalidMessage) return;

  const previousPort = messagePort;
  messagePort = event.ports[0];
  nativeBrowserHandoffSupported = nativeHandoffEnabledAfterValidation;
  lastSentMessage = '';
  previousPort?.close();
  messagePort.start();

  const message = pendingMessage || JSON.stringify(readAzanSettings());
  sendMessage(message);
}

export function initializeAndroidSyncBridge(): void {
  if (typeof window === 'undefined' || listenerInstalled) return;
  window.addEventListener('message', handleNativeMessage);
  listenerInstalled = true;
  console.info('[androidBridge] Installed native message listener.');
}

export function openPrivacyPolicyOutsideApp(): boolean {
  const inTwa = isAndroidTwaEnvironment();
  const nativeChannelReady = messagePort !== null;
  const nativeHandoffReady = inTwa && nativeChannelReady && nativeBrowserHandoffSupported;
  console.info('[androidBridge] Privacy-policy handoff state.', {
    nativeChannelReady,
    nativeBrowserHandoffEnabled: nativeBrowserHandoffSupported,
    nativeHandoffReady,
  });

  if (nativeHandoffReady) {
    const port = messagePort;
    try {
      port.postMessage(NATIVE_OPEN_PRIVACY_POLICY_MESSAGE);
      console.info('[androidBridge] Native browser handoff postMessage result.', {
        succeeded: true,
      });
      console.info('[androidBridge] Standalone-PWA fallback selected.', { selected: false });
      return true;
    } catch (error) {
      console.info('[androidBridge] Native browser handoff postMessage result.', {
        succeeded: false,
      });
      if (!(error instanceof DOMException) || error.name !== 'InvalidStateError') {
        throw error;
      }
      if (messagePort === port) {
        messagePort = null;
        lastSentMessage = '';
      }
      console.warn('Android browser handoff channel is closed.', error);
    }
  }

  const standalonePwaFallbackSelected = window.matchMedia(
    '(display-mode: standalone)',
  ).matches;
  console.info('[androidBridge] Standalone-PWA fallback selected.', {
    selected: standalonePwaFallbackSelected,
  });
  if (!standalonePwaFallbackSelected) return false;
  const browserWindow = window.open(PRIVACY_POLICY_URL, '_blank');
  if (!browserWindow) return false;
  browserWindow.opener = null;
  return true;
}

export function syncAndroidAzanAndReminders(overrides?: {
  enabled?: boolean;
  prayers?: Record<PrayerId, boolean>;
  volume?: number;
  reminder?: PrayerReminderSettings;
  location?: { lat: number; lng: number };
  notificationsEnabled?: boolean;
}): AndroidSyncResult {
  if (!isAndroidTwaEnvironment()) return 'not-twa';

  const payload = readAzanSettings(overrides);
  const message = JSON.stringify(payload);
  if ('status' in payload) {
    pendingMessage = '';
    return 'missing-location';
  }
  if (
    message === lastSentMessage ||
    message === pendingMessage
  ) {
    return 'duplicate';
  }
  if (!messagePort) {
    pendingMessage = message;
    return 'waiting';
  }

  return sendMessage(message) ? 'dispatched' : 'waiting';
}

initializeAndroidSyncBridge();
