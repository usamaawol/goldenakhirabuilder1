import { describe, expect, it, vi, beforeEach, afterEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import PrayerTimesDisplay from "@/components/PrayerTimesDisplay";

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
    });

    const saved = JSON.parse(localStorage.getItem("last-location") || "{}");
    expect(saved.lat).toBe(9.03);
    expect(saved.lng).toBe(38.74);
    expect(screen.queryByText(/Allow Location for Accurate Prayer Times/i)).toBeNull();
    expect(screen.queryByTestId("location-fallback-notice")).toBeNull();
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
});
