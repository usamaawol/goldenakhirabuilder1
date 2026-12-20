import { useCallback, useEffect, useState, type ReactNode } from 'react';
import { AzanContext } from '@/contexts/azanContext';
import { useLang } from '@/contexts/langContext';
import { azanController } from '@/lib/azanController';
import { isAndroidTwaEnvironment } from '@/lib/androidBridge';
import {
  cacheAzanAudio,
  isAzanAudioCached,
  loadAzanSettings,
  resolveAzanAudioUrl,
  saveAzanSettings,
} from '@/lib/azanService';
import type { AzanControllerState, AzanSettings } from '@/lib/azanTypes';
import { DEFAULT_SETTINGS, type PrayerTimeSettings } from '@/lib/prayerService';

function readStoredLocation(): { lat: number; lng: number } | null {
  try {
    const raw = localStorage.getItem('last-location');
    if (!raw) return null;
    const parsed = JSON.parse(raw) as { lat?: number; lng?: number };
    if (typeof parsed.lat === 'number' && typeof parsed.lng === 'number') {
      return { lat: parsed.lat, lng: parsed.lng };
    }
  } catch {
    // Ignore malformed stored location
  }
  return null;
}

function readStoredPrayerSettings(): PrayerTimeSettings {
  try {
    const raw = localStorage.getItem('prayer-settings');
    if (!raw) return DEFAULT_SETTINGS;
    return { ...DEFAULT_SETTINGS, ...(JSON.parse(raw) as Partial<PrayerTimeSettings>) };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export function AzanProvider({ children }: { children: ReactNode }) {
  const { lang } = useLang();
  const [settings, setSettings] = useState<AzanSettings>(loadAzanSettings);
  const [state, setState] = useState<AzanControllerState>(() => azanController.getState());
  const [isAudioCached, setIsAudioCached] = useState(false);
  const [isCachingAudio, setIsCachingAudio] = useState(false);

  const syncController = useCallback(
    (nextSettings: AzanSettings) => {
      azanController.configure({
        settings: nextSettings,
        location: readStoredLocation(),
        prayerSettings: readStoredPrayerSettings(),
        lang: lang === 'ar' ? 'ar' : 'en',
        autoSchedule: !isAndroidTwaEnvironment(),
      });
    },
    [lang],
  );

  useEffect(() => {
    const unsubscribe = azanController.subscribe(setState);
    return () => {
      unsubscribe();
    };
  }, []);

  useEffect(() => {
    saveAzanSettings(settings);
    syncController(settings);
  }, [settings, syncController]);

  // Check offline cache status when audio source changes
  useEffect(() => {
    let cancelled = false;
    const url = resolveAzanAudioUrl(settings);
    void isAzanAudioCached(url).then((cached) => {
      if (!cancelled) setIsAudioCached(cached);
    });
    return () => {
      cancelled = true;
    };
  }, [settings]);

  // Re-sync when returning from background, gaining focus, or when prayer config changes
  useEffect(() => {
    const handleSync = () => {
      if (document.visibilityState === 'visible') {
        syncController(settings);
      }
    };
    const handleConfigChange = () => syncController(settings);

    document.addEventListener('visibilitychange', handleSync);
    window.addEventListener('focus', handleConfigChange);
    window.addEventListener('storage', handleConfigChange);
    window.addEventListener('golden-akhira-prayer-config-changed', handleConfigChange);

    return () => {
      document.removeEventListener('visibilitychange', handleSync);
      window.removeEventListener('focus', handleConfigChange);
      window.removeEventListener('storage', handleConfigChange);
      window.removeEventListener('golden-akhira-prayer-config-changed', handleConfigChange);
    };
  }, [settings, syncController]);

  const updateSettings = useCallback((updater: (prev: AzanSettings) => AzanSettings) => {
    setSettings((prev) => updater(prev));
  }, []);

  const silenceAzan = useCallback(() => {
    azanController.silenceAzan();
  }, []);

  const playTestAzan = useCallback(async () => {
    await azanController.playTestAzan();
  }, []);

  const replayAzan = useCallback(async () => {
    await azanController.replayActiveOrTest();
  }, []);

  const unlockAudio = useCallback(async () => {
    const ok = await azanController.unlockAudio();
    if (ok) {
      setSettings((prev) => ({ ...prev, audioUnlocked: true }));
    }
    return ok;
  }, []);

  const setVolume = useCallback((volume: number) => {
    azanController.setVolume(volume);
    setSettings((prev) => ({ ...prev, volume: Math.min(1, Math.max(0, volume)) }));
  }, []);

  const cacheCurrentAudio = useCallback(async () => {
    const url = resolveAzanAudioUrl(settings);
    if (!url) return false;
    setIsCachingAudio(true);
    try {
      const ok = await cacheAzanAudio(url);
      setIsAudioCached(ok);
      return ok;
    } finally {
      setIsCachingAudio(false);
    }
  }, [settings]);

  return (
    <AzanContext.Provider
      value={{
        settings,
        updateSettings,
        state,
        silenceAzan,
        playTestAzan,
        replayAzan,
        unlockAudio,
        setVolume,
        isAudioCached,
        isCachingAudio,
        cacheCurrentAudio,
      }}
    >
      {children}
    </AzanContext.Provider>
  );
}
