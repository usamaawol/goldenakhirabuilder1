import { describe, expect, it, vi, beforeEach, afterEach } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import AzanSettingsPanel, {
  buildAndroidAzanSettingsUrl,
  isAndroidTwaEnvironment,
} from "@/components/AzanSettingsPanel";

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

describe("AzanSettingsPanel clean UX & automatic native scheduling", () => {
  const originalReferrer = Object.getOwnPropertyDescriptor(document, "referrer");
  const originalLocation = window.location;
  let assignedHref = "";

  beforeEach(() => {
    localStorage.clear();
    sessionStorage.clear();
    mockUpdateSettings.mockReset();
    mockAzanEnabled = false;
    mockPermission = "default";
    assignedHref = "";

    Object.defineProperty(window, "location", {
      configurable: true,
      value: {
        ...originalLocation,
        get href() {
          return assignedHref;
        },
        set href(val: string) {
          assignedHref = val;
        },
      },
    });
  });

  afterEach(() => {
    if (originalReferrer) {
      Object.defineProperty(document, "referrer", originalReferrer);
    }
    Object.defineProperty(window, "location", {
      configurable: true,
      value: originalLocation,
    });
    vi.restoreAllMocks();
  });

  it("contains no Sync UI, no test buttons, and no custom Android control-center navigation", () => {
    Object.defineProperty(document, "referrer", {
      configurable: true,
      get: () => "android-app://io.github.usamaawol.goldenakhira",
    });

    render(<AzanSettingsPanel />);
    expect(screen.queryByText(/sync/i)).toBeNull();
    expect(screen.queryByText(/Review Device Permissions/i)).toBeNull();
    expect(screen.queryByTestId("test-azan-button")).toBeNull();
    expect(screen.getByTestId("azan-permission-status")).toHaveTextContent(/Location/i);
    expect(screen.getByTestId("azan-permission-status")).toHaveTextContent(/Notifications/i);
  });

  it("automatically schedules or cancels native alarms when Background Azan is toggled ON or OFF in TWA", () => {
    localStorage.setItem("last-location", JSON.stringify({ lat: 9.03, lng: 38.74 }));
    localStorage.setItem("prayer-settings", JSON.stringify({ method: "Egyptian", madhab: "Hanafi" }));

    const urlOn = buildAndroidAzanSettingsUrl(
      true,
      { fajr: true, dhuhr: false, asr: true, maghrib: true, isha: true },
      0.85,
    );
    expect(urlOn).toContain("lat=9.03");
    expect(urlOn).toContain("lng=38.74");
    expect(urlOn).toContain("method=Egyptian");
    expect(urlOn).toContain("madhab=Hanafi");
    expect(urlOn).toContain("enabled=1");
    expect(urlOn).toContain("prayers=29");

    Object.defineProperty(document, "referrer", {
      configurable: true,
      get: () => "android-app://io.github.usamaawol.goldenakhira",
    });
    expect(isAndroidTwaEnvironment()).toBe(true);
    mockAzanEnabled = true;

    render(<AzanSettingsPanel />);
    fireEvent.click(screen.getByTestId("azan-auto-switch"));
    expect(assignedHref).toContain("enabled=0");
  });
});
