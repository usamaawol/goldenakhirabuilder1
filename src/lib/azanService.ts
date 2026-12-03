import {
  AZAN_CACHE_NAME,
  AZAN_FIRED_STORAGE_KEY,
  AZAN_SETTINGS_STORAGE_KEY,
  DEFAULT_AZAN_SETTINGS,
  MAKKAH_AZAN_SOURCES,
  type AzanSettings,
} from '@/lib/azanTypes';
import type { PrayerId } from '@/lib/prayerNotificationService';

const PRAYER_IDS: PrayerId[] = ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'];

export function loadAzanSettings(): AzanSettings {
  try {
    const raw = localStorage.getItem(AZAN_SETTINGS_STORAGE_KEY);
    if (!raw) return { ...DEFAULT_AZAN_SETTINGS, prayers: { ...DEFAULT_AZAN_SETTINGS.prayers } };
    const parsed = JSON.parse(raw) as Partial<AzanSettings>;
    const prayers = { ...DEFAULT_AZAN_SETTINGS.prayers };
    if (parsed.prayers && typeof parsed.prayers === 'object') {
      PRAYER_IDS.forEach((id) => {
        if (typeof parsed.prayers?.[id] === 'boolean') {
          prayers[id] = parsed.prayers[id] as boolean;
        }
      });
    }
    const volume =
      typeof parsed.volume === 'number' && Number.isFinite(parsed.volume)
        ? Math.min(1, Math.max(0, parsed.volume))
        : DEFAULT_AZAN_SETTINGS.volume;
    const sourceId =
      typeof parsed.sourceId === 'string' &&
      MAKKAH_AZAN_SOURCES.some((s) => s.id === parsed.sourceId)
        ? parsed.sourceId
        : DEFAULT_AZAN_SETTINGS.sourceId;

    return {
      azanEnabled: typeof parsed.azanEnabled === 'boolean' ? parsed.azanEnabled : DEFAULT_AZAN_SETTINGS.azanEnabled,
      notificationsEnabled:
        typeof parsed.notificationsEnabled === 'boolean'
          ? parsed.notificationsEnabled
          : DEFAULT_AZAN_SETTINGS.notificationsEnabled,
      prayers,
      sourceId,
      customAudioUrl: typeof parsed.customAudioUrl === 'string' ? parsed.customAudioUrl.trim() : '',
      volume,
      audioUnlocked: typeof parsed.audioUnlocked === 'boolean' ? parsed.audioUnlocked : false,
    };
  } catch {
    return { ...DEFAULT_AZAN_SETTINGS, prayers: { ...DEFAULT_AZAN_SETTINGS.prayers } };
  }
}

export function saveAzanSettings(settings: AzanSettings): void {
  try {
    localStorage.setItem(AZAN_SETTINGS_STORAGE_KEY, JSON.stringify(settings));
  } catch {
    // Ignore storage quota errors
  }
}

export function resolveAzanAudioUrl(settings: AzanSettings): string {
  if (settings.sourceId === 'custom') {
    return settings.customAudioUrl.trim();
  }
  const found = MAKKAH_AZAN_SOURCES.find((s) => s.id === settings.sourceId);
  return found?.url ?? MAKKAH_AZAN_SOURCES[0].url;
}

export interface FiredAzanMap {
  [key: string]: {
    firedAt: string;
    silenced?: boolean;
  };
}

export function loadFiredAzanMap(): FiredAzanMap {
  try {
    const raw = localStorage.getItem(AZAN_FIRED_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as FiredAzanMap;
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

export function makeAzanDedupeKey(dateKey: string, prayerId: PrayerId): string {
  return `${dateKey}:${prayerId}`;
}

export function markAzanFired(
  dateKey: string,
  prayerId: PrayerId,
  silenced = false,
  nowIso: string = new Date().toISOString(),
): void {
  const current = loadFiredAzanMap();
  const key = makeAzanDedupeKey(dateKey, prayerId);
  // Prune entries older than the current dateKey to keep localStorage bounded
  const pruned: FiredAzanMap = {};
  Object.entries(current).forEach(([k, val]) => {
    if (k.startsWith(`${dateKey}:`)) {
      pruned[k] = val;
    }
  });
  pruned[key] = {
    firedAt: current[key]?.firedAt ?? nowIso,
    silenced: silenced || current[key]?.silenced,
  };
  try {
    localStorage.setItem(AZAN_FIRED_STORAGE_KEY, JSON.stringify(pruned));
  } catch {
    // Ignore storage quota errors
  }
}

export function isAzanFiredOrSilenced(dateKey: string, prayerId: PrayerId): boolean {
  const map = loadFiredAzanMap();
  return Boolean(map[makeAzanDedupeKey(dateKey, prayerId)]);
}

export async function isAzanAudioCached(url: string): Promise<boolean> {
  if (!url || typeof caches === 'undefined') return false;
  try {
    const cache = await caches.open(AZAN_CACHE_NAME);
    const match = await cache.match(url);
    return Boolean(match);
  } catch {
    return false;
  }
}

export async function cacheAzanAudio(url: string): Promise<boolean> {
  if (!url || typeof caches === 'undefined') return false;
  try {
    const response = await fetch(url, { mode: 'cors' });
    if (!response.ok) return false;
    const cache = await caches.open(AZAN_CACHE_NAME);
    await cache.put(url, response);
    return true;
  } catch {
    return false;
  }
}
