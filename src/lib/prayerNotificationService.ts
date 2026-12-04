import type { PrayerTimes } from 'adhan';
import { DateTime } from 'luxon';

export interface PrayerReminderSettings {
  enabled: boolean;
  fajr: boolean;
  dhuhr: boolean;
  asr: boolean;
  maghrib: boolean;
  isha: boolean;
  offsetMinutes: number; // minutes before prayer
}

export const DEFAULT_REMINDER_SETTINGS: PrayerReminderSettings = {
  enabled: false,
  fajr: true,
  dhuhr: true,
  asr: true,
  maghrib: true,
  isha: true,
  offsetMinutes: 0,
};

export type PrayerId = 'fajr' | 'dhuhr' | 'asr' | 'maghrib' | 'isha';

interface ReminderPrayer {
  id: PrayerId;
  time: Date;
  nameEn: string;
  nameAr: string;
}

/** `vibrate` is still missing from some TypeScript DOM library definitions. */
interface PrayerNotificationOptions extends NotificationOptions {
  vibrate?: number[];
  renotify?: boolean;
}

class PrayerNotificationService {
  private timeouts: Map<string, number> = new Map();

  async requestPermission(): Promise<NotificationPermission> {
    if (!('Notification' in window)) return 'denied';
    const permission = await Notification.requestPermission();
    return permission;
  }

  getPermissionStatus(): NotificationPermission | 'unsupported' {
    if (typeof window === 'undefined' || !('Notification' in window)) return 'unsupported';
    return Notification.permission;
  }

  scheduleReminders(prayerTimes: PrayerTimes, settings: PrayerReminderSettings, lang: 'en' | 'ar' = 'en') {
    this.clearAllReminders();

    if (!settings.enabled || this.getPermissionStatus() !== 'granted') return;

    const prayers: ReminderPrayer[] = [
      { id: 'fajr', time: prayerTimes.fajr, nameEn: 'Fajr', nameAr: 'الفجر' },
      { id: 'dhuhr', time: prayerTimes.dhuhr, nameEn: 'Dhuhr', nameAr: 'الظهر' },
      { id: 'asr', time: prayerTimes.asr, nameEn: 'Asr', nameAr: 'العصر' },
      { id: 'maghrib', time: prayerTimes.maghrib, nameEn: 'Maghrib', nameAr: 'المغرب' },
      { id: 'isha', time: prayerTimes.isha, nameEn: 'Isha', nameAr: 'العشاء' },
    ];

    const now = DateTime.now();

    prayers.forEach(prayer => {
      if (!settings[prayer.id]) return;

      const prayerTime = DateTime.fromJSDate(prayer.time).minus({ minutes: settings.offsetMinutes });

      if (prayerTime > now) {
        const diff = prayerTime.diff(now).as('milliseconds');

        const timeoutId = window.setTimeout(() => {
          this.showNotification(prayer, settings.offsetMinutes, lang);
        }, diff);

        this.timeouts.set(prayer.id, timeoutId);
      }
    });
  }

  private showNotification(prayer: ReminderPrayer, offset: number, lang: 'en' | 'ar') {
    const title = lang === 'ar' ? 'وقت الصلاة' : 'Prayer Time';
    let body = '';

    if (offset > 0) {
      body = lang === 'ar'
        ? `صلاة ${prayer.nameAr} ستكون بعد ${offset} دقائق`
        : `${prayer.nameEn} prayer will be in ${offset} minutes`;
    } else {
      body = lang === 'ar'
        ? `حان الآن موعد صلاة ${prayer.nameAr}`
        : `It is now time for ${prayer.nameEn} prayer`;
    }

    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.ready.then(registration => {
        const options: PrayerNotificationOptions = {
          body,
          icon: '/icon-192.png',
          badge: '/icon-192.png',
          vibrate: [200, 100, 200],
          tag: `prayer-${prayer.id}`,
          renotify: true,
          data: { url: '/prayer-times' },
        };
        registration.showNotification(title, options);
      });
    } else {
      new Notification(title, { body, icon: '/icon-192.png' });
    }
  }

  clearAllReminders() {
    this.timeouts.forEach(timeoutId => window.clearTimeout(timeoutId));
    this.timeouts.clear();
  }
}

export const prayerNotificationService = new PrayerNotificationService();
