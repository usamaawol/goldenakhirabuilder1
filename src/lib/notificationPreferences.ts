export const NOTIFICATION_PREFERENCES_KEY = "unified-notifications-preferences-v1";
export const NOTIFICATION_FIRED_KEY = "unified-notifications-fired-v1";

export type AzkarSlot = "morning" | "evening" | "night";

export interface QuietHoursSettings {
  enabled: boolean;
  start: string;
  end: string;
}

export interface AzkarReminderSettings {
  enabled: boolean;
  morning: boolean;
  evening: boolean;
  night: boolean;
  times: Record<AzkarSlot, string>;
}

export interface NotificationPreferences {
  enabled: boolean;
  quietHours: QuietHoursSettings;
  azkar: AzkarReminderSettings;
  dailyChallenge: { enabled: boolean; time: string };
  learningGoal: { enabled: boolean; time: string };
}

export const DEFAULT_NOTIFICATION_PREFERENCES: NotificationPreferences = {
  enabled: false,
  quietHours: { enabled: false, start: "22:00", end: "07:00" },
  azkar: {
    enabled: false,
    morning: true,
    evening: true,
    night: true,
    times: { morning: "06:00", evening: "18:00", night: "22:00" },
  },
  dailyChallenge: { enabled: false, time: "09:00" },
  learningGoal: { enabled: false, time: "20:00" },
};

const TIME_PATTERN = /^([01]\d|2[0-3]):[0-5]\d$/;

export function isTimeString(value: unknown): value is string {
  return typeof value === "string" && TIME_PATTERN.test(value);
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function booleanValue(value: unknown, fallback: boolean): boolean {
  return typeof value === "boolean" ? value : fallback;
}

function timeValue(value: unknown, fallback: string): string {
  return isTimeString(value) ? value : fallback;
}

function readJson(key: string): unknown {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function normalizeNotificationPreferences(value: unknown): NotificationPreferences {
  const source = isRecord(value) ? value : {};
  const quiet = isRecord(source.quietHours) ? source.quietHours : {};
  const azkar = isRecord(source.azkar) ? source.azkar : {};
  const azkarTimes = isRecord(azkar.times) ? azkar.times : {};
  const daily = isRecord(source.dailyChallenge) ? source.dailyChallenge : {};
  const learning = isRecord(source.learningGoal) ? source.learningGoal : {};
  const defaults = DEFAULT_NOTIFICATION_PREFERENCES;

  return {
    enabled: booleanValue(source.enabled, defaults.enabled),
    quietHours: {
      enabled: booleanValue(quiet.enabled, defaults.quietHours.enabled),
      start: timeValue(quiet.start, defaults.quietHours.start),
      end: timeValue(quiet.end, defaults.quietHours.end),
    },
    azkar: {
      enabled: booleanValue(azkar.enabled, defaults.azkar.enabled),
      morning: booleanValue(azkar.morning, defaults.azkar.morning),
      evening: booleanValue(azkar.evening, defaults.azkar.evening),
      night: booleanValue(azkar.night, defaults.azkar.night),
      times: {
        morning: timeValue(azkarTimes.morning, defaults.azkar.times.morning),
        evening: timeValue(azkarTimes.evening, defaults.azkar.times.evening),
        night: timeValue(azkarTimes.night, defaults.azkar.times.night),
      },
    },
    dailyChallenge: {
      enabled: booleanValue(daily.enabled, defaults.dailyChallenge.enabled),
      time: timeValue(daily.time, defaults.dailyChallenge.time),
    },
    learningGoal: {
      enabled: booleanValue(learning.enabled, defaults.learningGoal.enabled),
      time: timeValue(learning.time, defaults.learningGoal.time),
    },
  };
}

export function loadNotificationPreferences(): NotificationPreferences {
  return normalizeNotificationPreferences(readJson(NOTIFICATION_PREFERENCES_KEY));
}

export function saveNotificationPreferences(preferences: NotificationPreferences): void {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(NOTIFICATION_PREFERENCES_KEY, JSON.stringify(preferences));
}

export function loadFiredReminders(): Record<string, string> {
  const value = readJson(NOTIFICATION_FIRED_KEY);
  if (!isRecord(value)) return {};
  const result: Record<string, string> = {};
  Object.entries(value).forEach(([key, day]) => {
    if (typeof day === "string") result[key] = day;
  });
  return result;
}

export function markFiredReminder(key: string, day: string): void {
  if (typeof window === "undefined") return;
  const fired = loadFiredReminders();
  fired[key] = day;
  window.localStorage.setItem(NOTIFICATION_FIRED_KEY, JSON.stringify(fired));
}
