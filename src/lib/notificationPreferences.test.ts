import { beforeEach, describe, expect, it } from "vitest";
import {
  DEFAULT_NOTIFICATION_PREFERENCES,
  NOTIFICATION_FIRED_KEY,
  NOTIFICATION_PREFERENCES_KEY,
  loadFiredReminders,
  loadNotificationPreferences,
  markFiredReminder,
  normalizeNotificationPreferences,
  saveNotificationPreferences,
} from "./notificationPreferences";

beforeEach(() => {
  window.localStorage.clear();
});

describe("notificationPreferences", () => {
  it("returns safe defaults when nothing is stored", () => {
    expect(loadNotificationPreferences()).toEqual(DEFAULT_NOTIFICATION_PREFERENCES);
  });

  it("normalizes malformed or partial stored preferences", () => {
    window.localStorage.setItem(NOTIFICATION_PREFERENCES_KEY, JSON.stringify({
      enabled: "yes",
      quietHours: { enabled: true, start: "25:99", end: "07:30" },
      azkar: { enabled: true, times: { morning: "bad", night: "23:15" } },
      dailyChallenge: { time: "9:00" },
      learningGoal: { enabled: true },
    }));

    expect(loadNotificationPreferences()).toEqual({
      enabled: false,
      quietHours: { enabled: true, start: "22:00", end: "07:30" },
      azkar: {
        enabled: true,
        morning: true,
        evening: true,
        night: true,
        times: { morning: "06:00", evening: "18:00", night: "23:15" },
      },
      dailyChallenge: { enabled: false, time: "09:00" },
      learningGoal: { enabled: true, time: "20:00" },
    });
  });

  it("round-trips valid preferences", () => {
    const preferences = {
      ...DEFAULT_NOTIFICATION_PREFERENCES,
      enabled: true,
      dailyChallenge: { enabled: true, time: "08:45" },
    };
    saveNotificationPreferences(preferences);
    expect(loadNotificationPreferences()).toEqual(preferences);
  });

  it("keeps fired reminders as string keys and ignores malformed values", () => {
    window.localStorage.setItem(NOTIFICATION_FIRED_KEY, JSON.stringify({ "daily-challenge|2026-11-30": "1", bad: null }));
    expect(loadFiredReminders()).toEqual({ "daily-challenge|2026-11-30": "1" });

    markFiredReminder("azkar-morning|2026-12-01", "azkar-morning|2026-12-01");
    expect(loadFiredReminders()["azkar-morning|2026-12-01"]).toBe("azkar-morning|2026-12-01");
  });

  it("rejects invalid time strings", () => {
    expect(normalizeNotificationPreferences({ quietHours: { start: "24:00" } }).quietHours.start).toBe("22:00");
    expect(normalizeNotificationPreferences({ quietHours: { end: "23:60" } }).quietHours.end).toBe("07:00");
  });
});
