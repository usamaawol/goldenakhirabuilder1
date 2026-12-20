import { describe, expect, it, vi, beforeEach, afterEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import PrayerTimesDisplay from "@/components/PrayerTimesDisplay";

const { mockSyncAndroidAzanAndReminders, mockIsAndroidTwaEnvironment } = vi.hoisted(() => ({
  mockSyncAndroidAzanAndReminders: vi.fn(),
  mockIsAndroidTwaEnvironment: vi.fn(() => false),
}));

vi.mock("@/lib/androidBridge", () => ({
  isAndroidTwaEnvironment: mockIsAndroidTwaEnvironment,
  syncAndroidAzanAndReminders: mockSyncAndroidAzanAndReminders,
}));

vi.mock("@/contexts/langContext", () => ({
  useLang: () => ({
    lang: "en",
    dir: "ltr",
    t: {
      loading: "Loading...",
      nextPrayer: "Next Prayer",
      away: "away",
      prayerTimes: "Prayer Times",
      settings: "Settings",
    },
  }),
}));

vi.mock("@/contexts/azanContext", () => ({
  useAzan: () => ({
    settings: {
      azanEnabled: false,
      notificationsEnabled: true,
      sourceId: "makkah",
      customAudioUrl: "",
      volume: 0.85,
      prayers: { fajr: true, dhuhr: true, asr: true, maghrib: true, isha: true },
    },
    updateSettings: vi.fn(),
    state: { status: "idle", audioUnlocked: true },
    playTestAzan: vi.fn(),
    silenceAzan: vi.fn(),
    unlockAudio: vi.fn(async () => true),
    setVolume: vi.fn(),
    isAudioCached: true,
    isCachingAudio: false,
    cacheCurrentAudio: vi.fn(async () => true),
  }),
}));

vi.mock("@/contexts/notificationContext", () => ({
  useNotifications: () => ({
    permission: "granted",
    supported: true,
    requestPermission: vi.fn(),
  }),
}));

describe("usePrayerTimes GPS fallback & clean Home PrayerTimesDisplay", () => {
  const originalGeolocation = Object.getOwnPropertyDescriptor(navigator, "geolocation");

  beforeEach(() => {
    localStorage.clear();
    sessionStorage.clear();
    mockSyncAndroidAzanAndReminders.mockClear();
    mockIsAndroidTwaEnvironment.mockReturnValue(false);
  });

  afterEach(() => {
    if (originalGeolocation) {
      Object.defineProperty(navigator, "geolocation", originalGeolocation);
    }
    vi.restoreAllMocks();
  });

  it("tries GPS high-accuracy first and falls back to network location on POSITION_UNAVAILABLE", async () => {
    const getCurrentPosition = vi
      .fn()
      .mockImplementationOnce((_success, error: (err: { code: number }) => void, opts: PositionOptions) => {
        expect(opts.enableHighAccuracy).toBe(true);
        error({ code: 2 });
      })
      .mockImplementationOnce((success: (pos: GeolocationPosition) => void, _error, opts: PositionOptions) => {
        expect(opts.enableHighAccuracy).toBe(false);
        success({
          coords: { latitude: 9.03, longitude: 38.74 },
        } as GeolocationPosition);
      });

    Object.defineProperty(navigator, "geolocation", {
      configurable: true,
      value: { getCurrentPosition },
    });

    render(
      <MemoryRouter>
        <PrayerTimesDisplay />
      </MemoryRouter>,
    );

    await waitFor(() => {
      expect(getCurrentPosition).toHaveBeenCalledTimes(2);
      expect(JSON.parse(localStorage.getItem("last-location") || "{}")).toMatchObject({
        lat: 9.03,
        lng: 38.74,
      });
    });

    const saved = JSON.parse(localStorage.getItem("last-location") || "{}");
    expect(saved.lat).toBe(9.03);
    expect(saved.lng).toBe(38.74);
    expect(screen.queryByText(/Allow Location for Accurate Prayer Times/i)).toBeNull();
    expect(screen.queryByTestId("location-fallback-notice")).toBeNull();
  });

  it("synchronizes once when GPS first provides a valid location", async () => {
    sessionStorage.setItem("golden-akhira-twa-session", "1");
    let provideGpsLocation: ((position: GeolocationPosition) => void) | undefined;
    const getCurrentPosition = vi.fn(
      (success: (position: GeolocationPosition) => void) => {
        provideGpsLocation = success;
      },
    );
    Object.defineProperty(navigator, "geolocation", {
      configurable: true,
      value: { getCurrentPosition },
    });

    render(
      <MemoryRouter>
        <PrayerTimesDisplay />
      </MemoryRouter>,
    );

    expect(mockSyncAndroidAzanAndReminders).not.toHaveBeenCalled();
    provideGpsLocation?.({
      coords: { latitude: 9.03, longitude: 38.74 },
    } as GeolocationPosition);

    await waitFor(() => {
      expect(mockSyncAndroidAzanAndReminders).toHaveBeenCalledWith({
        location: { lat: 9.03, lng: 38.74 },
      });
    });
    expect(mockSyncAndroidAzanAndReminders).toHaveBeenCalledOnce();
  });

  it("synchronizes when automatic GPS changes the saved coordinates", async () => {
    localStorage.setItem("last-location", JSON.stringify({ lat: 21.4225, lng: 39.8262 }));
    const getCurrentPosition = vi.fn(
      (success: (position: GeolocationPosition) => void) => {
        success({
          coords: { latitude: 9.03, longitude: 38.74 },
        } as GeolocationPosition);
      },
    );
    Object.defineProperty(navigator, "geolocation", {
      configurable: true,
      value: { getCurrentPosition },
    });

    render(
      <MemoryRouter>
        <PrayerTimesDisplay />
      </MemoryRouter>,
    );

    await waitFor(() => {
      expect(mockSyncAndroidAzanAndReminders).toHaveBeenCalledWith({
        location: { lat: 9.03, lng: 38.74 },
      });
    });
    expect(mockSyncAndroidAzanAndReminders).toHaveBeenCalledOnce();
  });

  it("does not synchronize again when GPS returns the already-saved location", async () => {
    localStorage.setItem("last-location", JSON.stringify({ lat: 9.03, lng: 38.74 }));
    const getCurrentPosition = vi.fn(
      (success: (position: GeolocationPosition) => void) => {
        success({
          coords: { latitude: 9.03, longitude: 38.74 },
        } as GeolocationPosition);
      },
    );
    Object.defineProperty(navigator, "geolocation", {
      configurable: true,
      value: { getCurrentPosition },
    });

    render(
      <MemoryRouter>
        <PrayerTimesDisplay />
      </MemoryRouter>,
    );

    await waitFor(() => {
      expect(JSON.parse(localStorage.getItem("last-location") || "{}")).toMatchObject({
        lat: 9.03,
        lng: 38.74,
      });
    });
    expect(mockSyncAndroidAzanAndReminders).not.toHaveBeenCalled();
  });

  it("does not retry on PERMISSION_DENIED, keeps saved city, and shows a small dismissible notice", async () => {
    localStorage.setItem("last-location", JSON.stringify({ lat: 21.4225, lng: 39.8262, label: "Makkah" }));

    const getCurrentPosition = vi
      .fn()
      .mockImplementation((_success, error: (err: { code: number }) => void) => {
        error({ code: 1 });
      });

    Object.defineProperty(navigator, "geolocation", {
      configurable: true,
      value: { getCurrentPosition },
    });

    render(
      <MemoryRouter>
        <PrayerTimesDisplay />
      </MemoryRouter>,
    );

    const notice = await screen.findByTestId("location-fallback-notice");
    expect(getCurrentPosition).toHaveBeenCalledTimes(1);
    expect(screen.queryByText(/Allow Location for Accurate Prayer Times/i)).toBeNull();
    expect(screen.queryByText(/GPS unavailable/i)).toBeNull();
    expect(notice).toHaveTextContent(/Using saved city/i);

    fireEvent.click(screen.getByRole("button", { name: "Dismiss" }));
    expect(screen.queryByTestId("location-fallback-notice")).toBeNull();
  });

  it("does not substitute Makkah or sync on startup when no saved location exists in a TWA", async () => {
    sessionStorage.setItem("golden-akhira-twa-session", "1");
    const getCurrentPosition = vi
      .fn()
      .mockImplementation((_success, error: (err: { code: number }) => void) => {
        error({ code: 1 });
      });
    const openSpy = vi.spyOn(window, "open").mockReturnValue(window);

    Object.defineProperty(navigator, "geolocation", {
      configurable: true,
      value: { getCurrentPosition },
    });

    render(
      <MemoryRouter>
        <PrayerTimesDisplay />
      </MemoryRouter>,
    );

    expect(await screen.findByTestId("location-fallback-notice")).toHaveTextContent(
      /Location unavailable/i,
    );
    expect(localStorage.getItem("last-location")).toBeNull();
    expect(openSpy).not.toHaveBeenCalled();
  });

  it("does not schedule browser prayer notifications in the Android TWA", async () => {
    const { prayerNotificationService } = await import("@/lib/prayerNotificationService");
    const scheduleSpy = vi.spyOn(prayerNotificationService, "scheduleReminders");
    const clearSpy = vi.spyOn(prayerNotificationService, "clearAllReminders");
    mockIsAndroidTwaEnvironment.mockReturnValue(true);
    localStorage.setItem("last-location", JSON.stringify({ lat: 9.03, lng: 38.74 }));
    localStorage.setItem(
      "prayer-reminder-settings",
      JSON.stringify({
        enabled: true,
        fajr: true,
        dhuhr: true,
        asr: true,
        maghrib: true,
        isha: true,
        offsetMinutes: 0,
      }),
    );

    render(
      <MemoryRouter>
        <PrayerTimesDisplay />
      </MemoryRouter>,
    );

    await waitFor(() => expect(clearSpy).toHaveBeenCalled());
    expect(scheduleSpy).not.toHaveBeenCalled();
  });
});
