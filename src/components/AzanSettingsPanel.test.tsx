import { describe, expect, it, vi, beforeEach, afterEach } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import AzanSettingsPanel from "@/components/AzanSettingsPanel";
import {
  buildAndroidAzanSettingsPayload,
  isAndroidTwaEnvironment,
} from "@/lib/androidBridge";

const mockUpdateSettings = vi.fn();
let mockAzanEnabled = false;
let mockPermission: NotificationPermission = "default";

vi.mock("@/contexts/langContext", () => ({
  useLang: () => ({
    lang: "en",
    dir: "ltr",
    t: {
      fajr: "Fajr",
      dhuhr: "Dhuhr",
      asr: "Asr",
      maghrib: "Maghrib",
      isha: "Isha",
    },
  }),
}));

vi.mock("@/contexts/notificationContext", () => ({
  useNotifications: () => ({
    permission: mockPermission,
    supported: true,
    requestPermission: vi.fn(),
  }),
}));

vi.mock("@/contexts/azanContext", () => ({
  useAzan: () => ({
    settings: {
      azanEnabled: mockAzanEnabled,
      notificationsEnabled: true,
      sourceId: "makkah",
      customAudioUrl: "",
      volume: 0.85,
      prayers: {
        fajr: true,
        dhuhr: true,
        asr: true,
        maghrib: true,
        isha: true,
      },
    },
    updateSettings: mockUpdateSettings,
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

describe("AzanSettingsPanel native scheduling", () => {
  const originalReferrer = Object.getOwnPropertyDescriptor(document, "referrer");
  let openSpy: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    localStorage.clear();
    sessionStorage.clear();
    mockUpdateSettings.mockReset();
    mockAzanEnabled = false;
    mockPermission = "default";
    openSpy = vi.spyOn(window, "open").mockReturnValue(window);
  });

  afterEach(() => {
    if (originalReferrer) {
      Object.defineProperty(document, "referrer", originalReferrer);
    }
    vi.restoreAllMocks();
  });

  it("offers a direct native sync action without unrelated test controls", () => {
    Object.defineProperty(document, "referrer", {
      configurable: true,
      get: () => "android-app://io.github.usamaawol.goldenakhira",
    });

    render(<AzanSettingsPanel />);
    expect(screen.getByTestId("sync-android-azan-button")).toBeInTheDocument();
    expect(screen.queryByText(/Review Device Permissions/i)).toBeNull();
    expect(screen.queryByTestId("test-azan-button")).toBeNull();
    expect(screen.getByTestId("azan-permission-status")).toHaveTextContent(/Location/i);
    expect(screen.getByTestId("azan-permission-status")).toHaveTextContent(/Notifications/i);
    expect(openSpy).not.toHaveBeenCalled();
  });

  it("builds the native settings snapshot without navigating when Azan is toggled", () => {
    localStorage.setItem("last-location", JSON.stringify({ lat: 9.03, lng: 38.74 }));
    localStorage.setItem("prayer-settings", JSON.stringify({ method: "Egyptian", madhab: "Hanafi" }));

    const snapshot = buildAndroidAzanSettingsPayload(
      true,
      { fajr: true, dhuhr: false, asr: true, maghrib: true, isha: true },
      0.85,
    );
    expect(snapshot).toMatchObject({
      settings: {
        location: { lat: 9.03, lng: 38.74 },
        method: "Egyptian",
        madhab: "Hanafi",
        enabled: true,
        prayersMask: 29,
      },
    });

    Object.defineProperty(document, "referrer", {
      configurable: true,
      get: () => "android-app://io.github.usamaawol.goldenakhira",
    });
    expect(isAndroidTwaEnvironment()).toBe(true);
    mockAzanEnabled = true;

    render(<AzanSettingsPanel />);
    fireEvent.click(screen.getByTestId("azan-auto-switch"));
    expect(openSpy).not.toHaveBeenCalled();
  });
});
