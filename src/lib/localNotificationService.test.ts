import { DateTime } from "luxon";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { DEFAULT_NOTIFICATION_PREFERENCES, loadFiredReminders, type QuietHoursSettings } from "./notificationPreferences";

const state = vi.hoisted(() => ({
  permission: "granted" as "granted" | "denied" | "default" | "unsupported",
  showNotification: vi.fn(async (_title: string, _options?: NotificationOptions) => undefined),
}));

vi.mock("./notificationService", () => ({
  getNotificationPermissionStatus: () => state.permission,
}));

import {
  buildReminderSchedules,
  isWithinQuietHours,
  localNotificationScheduler,
  nextQuietHoursEnd,
  resolveReminderTime,
} from "./localNotificationService";

const quiet: QuietHoursSettings = { enabled: true, start: "22:00", end: "07:00" };
const disabledQuiet: QuietHoursSettings = { enabled: false, start: "22:00", end: "07:00" };

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(new Date("2026-07-01T10:00:00"));
  window.localStorage.clear();
  state.permission = "granted";
  state.showNotification.mockClear();
  Object.defineProperty(navigator, "serviceWorker", {
    configurable: true,
    value: { ready: Promise.resolve({ showNotification: state.showNotification }) },
  });
});

afterEach(() => {
  localNotificationScheduler.clear();
  vi.useRealTimers();
});

describe("local notification scheduling", () => {
  it("uses local device time and rolls passed times to tomorrow", () => {
    const now = DateTime.fromISO("2026-07-01T10:00:00");
    expect(resolveReminderTime("09:00", now, disabledQuiet).toFormat("yyyy-MM-dd HH:mm")).toBe("2026-07-02 09:00");
    expect(resolveReminderTime("11:00", now, disabledQuiet).toFormat("yyyy-MM-dd HH:mm")).toBe("2026-07-01 11:00");
  });

  it("detects overnight quiet hours and defers to the end of the window", () => {
    const inside = DateTime.fromISO("2026-07-01T23:30:00");
    expect(isWithinQuietHours(inside, quiet)).toBe(true);
    expect(nextQuietHoursEnd(inside, quiet).toFormat("yyyy-MM-dd HH:mm")).toBe("2026-07-02 07:00");
    expect(isWithinQuietHours(DateTime.fromISO("2026-07-01T12:00:00"), quiet)).toBe(false);

    const deferred = resolveReminderTime("23:30", DateTime.fromISO("2026-07-01T09:00:00"), quiet);
    expect(deferred.toFormat("yyyy-MM-dd HH:mm")).toBe("2026-07-02 07:00");
  });

  it("builds only enabled reminders with same-origin routes", () => {
    const now = DateTime.fromISO("2026-07-01T10:00:00");
    const preferences = {
      ...DEFAULT_NOTIFICATION_PREFERENCES,
      enabled: true,
      dailyChallenge: { enabled: true, time: "11:00" },
      learningGoal: { enabled: true, time: "12:00" },
    };
    const schedules = buildReminderSchedules(preferences, "en", now);

    expect(schedules.map((schedule) => schedule.reminder.key)).toEqual(["daily-challenge", "learning-goal"]);
    expect(schedules[0].reminder.url).toBe("/daily-challenges");
    expect(schedules[1].reminder.url).toBe("/learning-progress");
  });

  it("does not schedule without permission or with the master switch off", () => {
    const now = DateTime.fromISO("2026-07-01T10:00:00");
    const preferences = {
      ...DEFAULT_NOTIFICATION_PREFERENCES,
      enabled: true,
      dailyChallenge: { enabled: true, time: "11:00" },
    };

    localNotificationScheduler.sync(preferences, "denied", "en", now);
    expect(vi.getTimerCount()).toBe(0);

    localNotificationScheduler.sync({ ...preferences, enabled: false }, "granted", "en", now);
    expect(vi.getTimerCount()).toBe(0);
  });

  it("fires a due reminder once per local day and does not duplicate on resync", async () => {
    const now = DateTime.fromISO("2026-07-01T10:00:00");
    const preferences = {
      ...DEFAULT_NOTIFICATION_PREFERENCES,
      enabled: true,
      dailyChallenge: { enabled: true, time: "10:05" },
      learningGoal: { enabled: true, time: "23:00" },
    };

    localNotificationScheduler.sync(preferences, "granted", "en", now);
    expect(vi.getTimerCount()).toBe(2);

    await vi.advanceTimersByTimeAsync(5 * 60 * 1000 + 1000);
    expect(state.showNotification).toHaveBeenCalledTimes(1);
    expect(state.showNotification.mock.calls[0][0]).toBe("Daily Challenge");
    expect(state.showNotification.mock.calls[0][1].tag).toBe("daily-challenge");
    expect(loadFiredReminders()["daily-challenge|2026-07-01"]).toBe("2026-07-01");

    localNotificationScheduler.sync(preferences, "granted", "en", DateTime.fromISO("2026-07-01T10:06:00"));
    await vi.advanceTimersByTimeAsync(60 * 1000);
    expect(state.showNotification).toHaveBeenCalledTimes(1);
  });
});
