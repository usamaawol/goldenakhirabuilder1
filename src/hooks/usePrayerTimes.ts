import { useState, useEffect, useCallback } from 'react';
import type { PrayerTimes } from 'adhan';
import { calculatePrayerTimes, PrayerTimeSettings, DEFAULT_SETTINGS, PRAYER_NAMES } from '@/lib/prayerService';
import { prayerNotificationService, PrayerReminderSettings, DEFAULT_REMINDER_SETTINGS } from '@/lib/prayerNotificationService';
import { isAndroidTwaEnvironment, syncAndroidAzanAndReminders } from '@/lib/androidBridge';
import { useLang } from '@/contexts/langContext';
import { DateTime } from 'luxon';

function readSavedLocation(): { lat: number; lng: number; label?: string } | null {
  try {
    const saved = localStorage.getItem('last-location');
    if (!saved) return null;
    const parsed = JSON.parse(saved);
    if (
      Number.isFinite(parsed?.lat) &&
      Number.isFinite(parsed?.lng) &&
      Math.abs(parsed.lat) <= 90 &&
      Math.abs(parsed.lng) <= 180
    ) {
      return parsed;
    }
  } catch {
    // Ignore malformed saved location
  }
  return null;
}

export function usePrayerTimes(options: { autoFetchLocation?: boolean } = {}) {
  const { autoFetchLocation = true } = options;
  const { lang } = useLang();
  const [settings, setSettings] = useState<PrayerTimeSettings>(() => {
    try {
      const saved = localStorage.getItem('prayer-settings');
      return saved ? JSON.parse(saved) : DEFAULT_SETTINGS;
    } catch {
      return DEFAULT_SETTINGS;
    }
  });
  const [reminderSettings, setReminderSettings] = useState<PrayerReminderSettings>(() => {
    try {
      const saved = localStorage.getItem('prayer-reminder-settings');
      return saved ? JSON.parse(saved) : DEFAULT_REMINDER_SETTINGS;
    } catch {
      return DEFAULT_REMINDER_SETTINGS;
    }
  });
  const [location, setLocation] = useState<{ lat: number; lng: number; label?: string } | null>(
    readSavedLocation,
  );
  const [locationPermission, setLocationPermission] = useState<'prompt' | 'granted' | 'denied' | 'unsupported'>('prompt');
  const [locationSource, setLocationSource] = useState<'gps' | 'manual' | 'none'>(() => {
    const saved = readSavedLocation();
    if (!saved) return 'none';
    return saved.label ? 'manual' : 'gps';
  });
  const [prayerTimes, setPrayerTimes] = useState<PrayerTimes | null>(() => {
    const initialLoc = readSavedLocation();
    return initialLoc
      ? calculatePrayerTimes(initialLoc.lat, initialLoc.lng, new Date(), settings)
      : null;
  });
  const [nextPrayer, setNextPrayer] = useState<{ name: string; time: Date; countdown: string } | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const saveSettings = (newSettings: PrayerTimeSettings) => {
    setSettings(newSettings);
    localStorage.setItem('prayer-settings', JSON.stringify(newSettings));
    window.dispatchEvent(new Event('golden-akhira-prayer-config-changed'));
    syncAndroidAzanAndReminders();
  };

  const saveReminderSettings = (newSettings: PrayerReminderSettings) => {
    setReminderSettings(newSettings);
    localStorage.setItem('prayer-reminder-settings', JSON.stringify(newSettings));
    syncAndroidAzanAndReminders({ reminder: newSettings });
  };

  const requestNotificationPermission = async () => {
    const permission = await prayerNotificationService.requestPermission();
    if (permission === 'granted') {
      // Re-trigger scheduling
      if (!isAndroidTwaEnvironment() && prayerTimes && reminderSettings.enabled) {
        prayerNotificationService.scheduleReminders(prayerTimes, reminderSettings, lang === "ar" ? "ar" : "en");
      }
    }
    return permission;
  };

  useEffect(() => {
    if (typeof navigator === 'undefined' || !('geolocation' in navigator)) {
      setLocationPermission('unsupported');
      return;
    }
    if ('permissions' in navigator && typeof navigator.permissions.query === 'function') {
      navigator.permissions
        .query({ name: 'geolocation' })
        .then((res) => {
          setLocationPermission(res.state);
          res.onchange = () => setLocationPermission(res.state);
        })
        .catch(() => {});
    }
  }, []);

  const fetchLocation = useCallback(async () => {
    if (typeof navigator === 'undefined' || !('geolocation' in navigator)) {
      setLocationPermission('unsupported');
      return;
    }
    setIsLoading(true);
    setError(null);

    const getPos = (highAccuracy: boolean, timeoutMs: number, maxAgeMs: number) =>
      new Promise<GeolocationPosition>((resolve, reject) => {
        navigator.geolocation.getCurrentPosition(resolve, reject, {
          enableHighAccuracy: highAccuracy,
          timeout: timeoutMs,
          maximumAge: maxAgeMs,
        });
      });

    const isValidCoords = (lat: number, lng: number) =>
      Number.isFinite(lat) && Number.isFinite(lng) && Math.abs(lat) <= 90 && Math.abs(lng) <= 180;

    try {
      let position: GeolocationPosition;
      try {
        // Prefer actual GPS fix first
        position = await getPos(true, 12000, 60000);
      } catch (firstErr: unknown) {
        const firstCode =
          typeof firstErr === 'object' && firstErr !== null && 'code' in firstErr
            ? Number((firstErr as { code?: unknown }).code)
            : 0;
        if (firstCode === 1) {
          throw firstErr;
        }
        // Fallback to network/cached location when GPS fix is unavailable or times out
        position = await getPos(false, 10000, 300000);
      }

      const { latitude, longitude } = position.coords;
      if (!isValidCoords(latitude, longitude)) {
        setError('Could not read valid coordinates. Using your saved city.');
        return;
      }

      setLocationPermission('granted');
      setLocationSource('gps');
      setLocation({
        lat: latitude,
        lng: longitude,
      });
      const savedLocation = readSavedLocation();
      if (
        !savedLocation ||
        savedLocation.lat !== latitude ||
        savedLocation.lng !== longitude
      ) {
        syncAndroidAzanAndReminders({ location: { lat: latitude, lng: longitude } });
      }
    } catch (err: unknown) {
      const code =
        typeof err === 'object' && err !== null && 'code' in err
          ? Number((err as { code?: unknown }).code)
          : 0;
      if (code === 1) {
        setLocationPermission('denied');
        setError('Location permission is turned off. Using your saved city.');
      } else if (code === 3) {
        setError('Location request timed out. Using your saved city.');
      } else {
        setError('Location services are currently unavailable. Using your saved city.');
      }
    } finally {
      setIsLoading(false);
    }
  }, []);

  const setManualLocation = useCallback((lat: number, lng: number, label?: string) => {
    setError(null);
    setLocationSource('manual');
    setLocation({ lat, lng, label });
    syncAndroidAzanAndReminders({ location: { lat, lng } });
  }, []);

  useEffect(() => {
    if (autoFetchLocation) {
      fetchLocation();
      return;
    }

    // The unified settings page only needs saved reminder preferences, so it can
    // reuse this hook without prompting for geolocation again.
    try {
      const savedLocation = localStorage.getItem('last-location');
      if (savedLocation) setLocation(JSON.parse(savedLocation));
    } catch {
      // Ignore malformed saved location; the prayer page can repair it.
    }
  }, [fetchLocation, autoFetchLocation]);

  useEffect(() => {
    if (location) {
      localStorage.setItem('last-location', JSON.stringify(location));
      window.dispatchEvent(new Event('golden-akhira-prayer-config-changed'));
      const times = calculatePrayerTimes(location.lat, location.lng, new Date(), settings);
      setPrayerTimes(times);
    }
  }, [location, settings]);

  useEffect(() => {
    if (!prayerTimes) return;

    const updateNextPrayer = () => {
      const now = new Date();
      const next = prayerTimes.nextPrayer();
      const nextTime = next && next !== 'none' ? prayerTimes.timeForPrayer(next) : null;

      if (next && next !== 'none' && nextTime) {
        const diff = DateTime.fromJSDate(nextTime).diff(DateTime.fromJSDate(now), ['hours', 'minutes', 'seconds']);
        
        let countdown = '';
        if (diff.hours > 0) countdown += `${Math.floor(diff.hours)}h `;
        countdown += `${Math.max(0, Math.floor(diff.minutes))}m`;
        
        setNextPrayer({
          name: next,
          time: nextTime,
          countdown,
        });
      } else if (location) {
        // If no next prayer today, it's Fajr tomorrow
        const tomorrow = new Date();
        tomorrow.setDate(tomorrow.getDate() + 1);
        const tomorrowTimes = calculatePrayerTimes(location.lat, location.lng, tomorrow, settings);
        const tomorrowFajr = tomorrowTimes.fajr;
        const diff = DateTime.fromJSDate(tomorrowFajr).diff(DateTime.fromJSDate(now), ['hours', 'minutes', 'seconds']);
        
        let countdown = '';
        if (diff.hours > 0) countdown += `${Math.floor(diff.hours)}h `;
        countdown += `${Math.max(0, Math.floor(diff.minutes))}m`;

        setNextPrayer({
          name: 'Fajr',
          time: tomorrowFajr,
          countdown,
        });
      }
    };

    updateNextPrayer();
    const interval = setInterval(updateNextPrayer, 60000);
    return () => clearInterval(interval);
  }, [prayerTimes, location, settings]);

  useEffect(() => {
    if (!isAndroidTwaEnvironment() && prayerTimes) {
      prayerNotificationService.scheduleReminders(prayerTimes, reminderSettings, lang === "ar" ? "ar" : "en");
    } else {
      prayerNotificationService.clearAllReminders();
    }
    return () => prayerNotificationService.clearAllReminders();
  }, [prayerTimes, reminderSettings, lang]);

  return {
    location,
    setLocation,
    setManualLocation,
    locationPermission,
    locationSource,
    settings,
    setSettings: saveSettings,
    reminderSettings,
    setReminderSettings: saveReminderSettings,
    requestNotificationPermission,
    notificationPermission: prayerNotificationService.getPermissionStatus(),
    prayerTimes,
    nextPrayer,
    isLoading,
    error,
    refreshLocation: fetchLocation,
  };
}
