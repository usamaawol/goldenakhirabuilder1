import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const state = vi.hoisted(() => ({
  preferences: null as null | Record<string, unknown>,
  permission: "granted" as "granted" | "default" | "denied" | "unsupported",
  supported: true,
  setPreferences: vi.fn(),
  requestPermission: vi.fn(async () => true),
  reminderSettings: null as null | Record<string, unknown>,
  setReminderSettings: vi.fn(),
  requestPrayerPermission: vi.fn(),
}));

vi.mock("@/contexts/notificationContext", () => ({
  useNotifications: () => ({
    preferences: state.preferences,
    setPreferences: state.setPreferences,
    permission: state.permission,
    supported: state.supported,
    requestPermission: state.requestPermission,
  }),
}));

vi.mock("@/contexts/azanContext", () => ({
  useAzan: () => ({
    settings: {
      azanEnabled: true,
      notificationsEnabled: true,
      prayers: { fajr: true, dhuhr: true, asr: true, maghrib: true, isha: true },
      sourceId: "makkah-haram-ali-mullah",
      customAudioUrl: "",
      volume: 0.85,
      audioUnlocked: false,
    },
    updateSettings: vi.fn(),
    state: {
      status: "idle",
      activeAzan: null,
      errorMessage: null,
      volume: 0.85,
      audioUnlocked: false,
      nextScheduledPrayer: null,
    },
    silenceAzan: vi.fn(),
    playTestAzan: vi.fn(),
    replayAzan: vi.fn(),
    unlockAudio: vi.fn(async () => true),
    setVolume: vi.fn(),
    isAudioCached: false,
    isCachingAudio: false,
    cacheCurrentAudio: vi.fn(async () => true),
  }),
}));

vi.mock("@/hooks/usePrayerTimes", () => ({
  usePrayerTimes: () => ({
    reminderSettings: state.reminderSettings,
    setReminderSettings: state.setReminderSettings,
    requestNotificationPermission: state.requestPrayerPermission,
    notificationPermission: "granted",
  }),
}));

import { LanguageProvider } from "@/contexts/LanguageContext";
import NotificationsPage from "./NotificationsPage";
import { DEFAULT_NOTIFICATION_PREFERENCES } from "@/lib/notificationPreferences";
import { DEFAULT_REMINDER_SETTINGS } from "@/lib/prayerNotificationService";

function renderPage(lang: "en" | "ar") {
  window.localStorage.setItem("app-lang", lang);
  return render(
    <LanguageProvider>
      <NotificationsPage />
    </LanguageProvider>,
  );
}

beforeEach(() => {
  window.localStorage.clear();
  state.preferences = { ...DEFAULT_NOTIFICATION_PREFERENCES };
  state.permission = "granted";
  state.supported = true;
  state.reminderSettings = { ...DEFAULT_REMINDER_SETTINGS };
  state.setPreferences.mockClear();
  state.requestPermission.mockClear();
  state.setReminderSettings.mockClear();
  state.requestPrayerPermission.mockClear();
});

describe("NotificationsPage", () => {
  it("renders English controls and the reused prayer reminder panel", () => {
    renderPage("en");

    expect(screen.getByRole("heading", { name: "Notifications" })).toBeInTheDocument();
    expect(screen.getByTestId("notification-permission-status")).toHaveTextContent("Allowed");
    expect(screen.getByTestId("notifications-master-switch")).toBeInTheDocument();
    expect(screen.getByTestId("azkar-reminders-switch")).toBeInTheDocument();
    expect(screen.getByTestId("daily-challenge-switch")).toBeInTheDocument();
    expect(screen.getByTestId("learning-goal-switch")).toBeInTheDocument();
    expect(screen.getByTestId("prayer-reminder-settings")).toBeInTheDocument();
  });

  it("renders Arabic labels with RTL direction", () => {
    const { container } = renderPage("ar");

    expect(container.querySelector('[dir="rtl"]')).not.toBeNull();
    expect(screen.getByText("الإشعارات")).toBeInTheDocument();
    expect(screen.getByTestId("notification-permission-status")).toHaveTextContent("مسموح");
    expect(screen.getAllByText("ساعات الهدوء").length).toBeGreaterThan(0);
  });

  it("updates the master preference through the accessible switch", () => {
    renderPage("en");

    fireEvent.click(screen.getByTestId("notifications-master-switch"));

    expect(state.setPreferences).toHaveBeenCalledTimes(1);
    const updater = state.setPreferences.mock.calls[0][0] as (current: typeof DEFAULT_NOTIFICATION_PREFERENCES) => typeof DEFAULT_NOTIFICATION_PREFERENCES;
    expect(updater(DEFAULT_NOTIFICATION_PREFERENCES).enabled).toBe(true);
  });

  it("shows denied guidance and no misleading permission button", () => {
    state.permission = "denied";
    renderPage("en");

    expect(screen.getByTestId("notification-permission-status")).toHaveTextContent("Blocked");
    expect(screen.getByText(/blocked in your browser settings/i)).toBeInTheDocument();
    expect(screen.queryByTestId("notification-permission-button")).toBeNull();
  });
});
