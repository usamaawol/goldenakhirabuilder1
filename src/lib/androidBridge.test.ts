import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  buildAndroidAzanSettingsUrl,
  resetAndroidSyncDedup,
  syncAndroidAzanAndReminders,
} from "@/lib/androidBridge";

describe("androidBridge native reminder sync", () => {
  const originalReferrer = Object.getOwnPropertyDescriptor(document, "referrer");
  const originalLocation = window.location;
  let assignedHref = "";

  beforeEach(() => {
    localStorage.clear();
    sessionStorage.clear();
    resetAndroidSyncDedup();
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

  it("encodes reminder settings (remEnabled, remPrayers, remOffset) in the goldenakhira://azan-sync URL", () => {
    localStorage.setItem("last-location", JSON.stringify({ lat: 24.7136, lng: 46.6753 }));
    localStorage.setItem(
      "prayer-settings",
      JSON.stringify({ method: "UmmAlQura", madhab: "Shafi" }),
    );
    localStorage.setItem(
      "prayer-reminder-settings",
      JSON.stringify({
        enabled: true,
        offsetMinutes: 15,
        fajr: true,
        dhuhr: false,
        asr: true,
        maghrib: false,
        isha: true,
      }),
    );

    const url = buildAndroidAzanSettingsUrl(
      false,
      { fajr: true, dhuhr: true, asr: true, maghrib: true, isha: true },
      0.85,
    );

    const parsed = new URL(url);
    expect(parsed.protocol).toBe("goldenakhira:");
    expect(parsed.hostname).toBe("azan-sync");
    expect(parsed.searchParams.get("lat")).toBe("24.7136");
    expect(parsed.searchParams.get("lng")).toBe("46.6753");
    expect(parsed.searchParams.get("method")).toBe("UmmAlQura");
    expect(parsed.searchParams.get("remEnabled")).toBe("1");
    // fajr (1) + asr (4) + isha (16) = 21
    expect(parsed.searchParams.get("remPrayers")).toBe("21");
    expect(parsed.searchParams.get("remOffset")).toBe("15");
  });

  it("dispatches syncAndroidAzanAndReminders only inside Android TWA and deduplicates identical payloads", () => {
    expect(syncAndroidAzanAndReminders()).toBe(false);
    expect(assignedHref).toBe("");

    sessionStorage.setItem("golden-akhira-twa-session", "1");
    const first = syncAndroidAzanAndReminders({
      reminder: {
        enabled: true,
        offsetMinutes: 20,
        fajr: true,
        dhuhr: true,
        asr: false,
        maghrib: true,
        isha: false,
      },
    });
    expect(first).toBe(true);
    expect(assignedHref).toContain("remEnabled=1");
    expect(assignedHref).toContain("remPrayers=11");
    expect(assignedHref).toContain("remOffset=20");

    // Duplicate payload should not re-trigger navigation
    assignedHref = "";
    const second = syncAndroidAzanAndReminders({
      reminder: {
        enabled: true,
        offsetMinutes: 20,
        fajr: true,
        dhuhr: true,
        asr: false,
        maghrib: true,
        isha: false,
      },
    });
    expect(second).toBe(false);
    expect(assignedHref).toBe("");
  });
});
