import { DateTime } from "luxon";
import { getNotificationPermissionStatus, type NotificationPermissionState } from "@/lib/notificationService";
import {
  isTimeString,
  loadFiredReminders,
  markFiredReminder,
  type AzkarSlot,
  type NotificationPreferences,
  type QuietHoursSettings,
} from "@/lib/notificationPreferences";

export type LocalReminderCategory = "azkar" | "dailyChallenge" | "learningGoal";

export interface LocalReminder {
  key: string;
  category: LocalReminderCategory;
  title: string;
  body: string;
  time: string;
  url: string;
}

export interface ReminderSchedule {
  reminder: LocalReminder;
  at: DateTime;
  dedupeKey: string;
}

interface LocalNotificationOptions extends NotificationOptions {
  vibrate?: number[];
  renotify?: boolean;
}

type AppLang = "en" | "ar";

const AZKAR_SLOTS: AzkarSlot[] = ["morning", "evening", "night"];

const REMINDER_COPY = {
  en: {
    azkarTitle: "Azkar Reminder",
    azkar: {
      morning: "Morning azkar",
      evening: "Evening azkar",
      night: "Night azkar",
    },
    dailyTitle: "Daily Challenge",
    dailyBody: "Your daily challenge is ready.",
    learningTitle: "Learning Goal",
    learningBody: "Review your learning and personal goals.",
  },
  ar: {
    azkarTitle: "تذكير الأذكار",
    azkar: {
      morning: "أذكار الصباح",
      evening: "أذكار المساء",
      night: "أذكار النوم",
    },
    dailyTitle: "تحدي اليوم",
    dailyBody: "تحدي اليوم جاهز لك.",
    learningTitle: "هدف التعلم",
    learningBody: "راجع أهداف التعلم الشخصية.",
  },
} as const;

export function getLocalReminders(preferences: NotificationPreferences, lang: AppLang): LocalReminder[] {
  if (!preferences.enabled) return [];

  const copy = REMINDER_COPY[lang];
  const reminders: LocalReminder[] = [];

  if (preferences.azkar.enabled) {
    AZKAR_SLOTS.forEach((slot) => {
      if (!preferences.azkar[slot]) return;
      reminders.push({
        key: `azkar-${slot}`,
        category: "azkar",
        title: copy.azkarTitle,
        body: copy.azkar[slot],
        time: preferences.azkar.times[slot],
        url: "/azkar",
      });
    });
  }

  if (preferences.dailyChallenge.enabled) {
    reminders.push({
      key: "daily-challenge",
      category: "dailyChallenge",
      title: copy.dailyTitle,
      body: copy.dailyBody,
      time: preferences.dailyChallenge.time,
      url: "/daily-challenges",
    });
  }

  if (preferences.learningGoal.enabled) {
    reminders.push({
      key: "learning-goal",
      category: "learningGoal",
      title: copy.learningTitle,
      body: copy.learningBody,
      time: preferences.learningGoal.time,
      url: "/learning-progress",
    });
  }

  return reminders;
}

function timeOnDate(time: string, day: DateTime): DateTime {
  if (!isTimeString(time)) return day.startOf("day");
  const [hour, minute] = time.split(":").map(Number);
  return day.set({ hour, minute, second: 0, millisecond: 0 });
}

function quietWindowFor(at: DateTime, quiet: QuietHoursSettings): { start: DateTime; end: DateTime } | null {
  if (!quiet.enabled || !isTimeString(quiet.start) || !isTimeString(quiet.end)) return null;

  const start = timeOnDate(quiet.start, at);
  let end = timeOnDate(quiet.end, at);
  if (end <= start) end = end.plus({ days: 1 });
  return { start, end };
}

export function isWithinQuietHours(at: DateTime, quiet: QuietHoursSettings): boolean {
  const windows = [quietWindowFor(at, quiet), quietWindowFor(at.minus({ days: 1 }), quiet)];
  return windows.some((window) => window && at >= window.start && at < window.end);
}

export function nextQuietHoursEnd(at: DateTime, quiet: QuietHoursSettings): DateTime {
  const windows = [quietWindowFor(at, quiet), quietWindowFor(at.minus({ days: 1 }), quiet)];
  for (const window of windows) {
    if (window && at >= window.start && at < window.end) return window.end;
  }
  return at;
}

export function resolveReminderTime(
  time: string,
  now: DateTime,
  quiet: QuietHoursSettings,
): DateTime {
  let target = timeOnDate(time, now);
  if (target <= now) target = target.plus({ days: 1 });

  if (quiet.enabled) {
    const quietEnd = nextQuietHoursEnd(target, quiet);
    if (quietEnd > target) target = quietEnd;
  }

  return target;
}

export function buildReminderSchedules(
  preferences: NotificationPreferences,
  lang: AppLang,
  now: DateTime = DateTime.now(),
): ReminderSchedule[] {
  if (!preferences.enabled) return [];

  return getLocalReminders(preferences, lang).map((reminder) => {
    const at = resolveReminderTime(reminder.time, now, preferences.quietHours);
    return {
      reminder,
      at,
      dedupeKey: `${reminder.key}|${at.toFormat("yyyy-MM-dd")}`,
    };
  });
}

class LocalNotificationScheduler {
  private timeouts = new Map<string, number>();

  sync(
    preferences: NotificationPreferences,
    permission: NotificationPermissionState,
    lang: AppLang,
    now: DateTime = DateTime.now(),
  ): void {
    this.clear();
    if (permission !== "granted" || !preferences.enabled) return;

    const fired = loadFiredReminders();
    buildReminderSchedules(preferences, lang, now).forEach((schedule) => {
      if (fired[schedule.dedupeKey]) return;
      const delay = schedule.at.diff(now).as("milliseconds");
      if (delay < 0) return;
      this.queue(schedule, preferences, lang, delay);
    });
  }

  private queue(
    schedule: ReminderSchedule,
    preferences: NotificationPreferences,
    lang: AppLang,
    delay: number,
  ): void {
    const timeoutId = window.setTimeout(() => {
      this.timeouts.delete(schedule.reminder.key);
      if (loadFiredReminders()[schedule.dedupeKey]) return;

      markFiredReminder(schedule.dedupeKey, schedule.at.toFormat("yyyy-MM-dd"));
      this.show(schedule.reminder);

      const nextNow = DateTime.now().plus({ minutes: 1 });
      const fired = loadFiredReminders();
      const next = buildReminderSchedules(preferences, lang, nextNow)
        .find((candidate) => candidate.reminder.key === schedule.reminder.key && !fired[candidate.dedupeKey]);
      if (next) this.queue(next, preferences, lang, next.at.diff(nextNow).as("milliseconds"));
    }, Math.max(0, delay));

    this.timeouts.set(schedule.reminder.key, timeoutId);
  }

  clear(): void {
    this.timeouts.forEach((timeoutId) => window.clearTimeout(timeoutId));
    this.timeouts.clear();
  }

  private show(reminder: LocalReminder): void {
    if (getNotificationPermissionStatus() !== "granted") return;

    const options: LocalNotificationOptions = {
      body: reminder.body,
      icon: "/icon-192.png",
      badge: "/icon-192.png",
      tag: reminder.key,
      renotify: false,
      vibrate: [200, 100, 200],
      data: { url: reminder.url },
    };

    const fallback = () => {
      if (typeof Notification !== "undefined") new Notification(reminder.title, options);
    };

    if (typeof navigator !== "undefined" && "serviceWorker" in navigator) {
      navigator.serviceWorker.ready
        .then((registration) => registration.showNotification(reminder.title, options))
        .catch(fallback);
      return;
    }

    fallback();
  }
}

export const localNotificationScheduler = new LocalNotificationScheduler();
