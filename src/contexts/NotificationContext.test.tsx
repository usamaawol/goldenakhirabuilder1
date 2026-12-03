import { act, renderHook } from "@testing-library/react";
import type { ReactNode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const state = vi.hoisted(() => ({
  permission: "default" as "default" | "granted" | "denied" | "unsupported",
  granted: false,
  sync: vi.fn(),
  clear: vi.fn(),
}));

vi.mock("@/contexts/langContext", () => ({
  useLang: () => ({
    lang: "en",
    setLang: () => {},
    t: new Proxy({}, { get: (_target, key) => String(key) }),
    dir: "ltr",
  }),
}));

vi.mock("@/lib/localNotificationService", () => ({
  localNotificationScheduler: { sync: state.sync, clear: state.clear },
}));

vi.mock("@/lib/notificationService", () => ({
  getNotificationPermissionStatus: () => state.permission,
  isNotificationSupported: () => true,
  requestNotificationPermission: async () => {
    if (state.granted) state.permission = "granted";
    return state.granted;
  },
}));

import { NotificationProvider } from "./NotificationContext";
import { useNotifications } from "./notificationContext";
import { DEFAULT_NOTIFICATION_PREFERENCES, NOTIFICATION_PREFERENCES_KEY } from "@/lib/notificationPreferences";

function wrapper({ children }: { children: ReactNode }) {
  return <NotificationProvider>{children}</NotificationProvider>;
}

beforeEach(() => {
  window.localStorage.clear();
  state.permission = "default";
  state.granted = false;
  state.sync.mockClear();
  state.clear.mockClear();
});

describe("NotificationProvider", () => {
  it("loads defaults, persists changes, and syncs the scheduler on permission changes", async () => {
    const { result } = renderHook(() => useNotifications(), { wrapper });

    expect(result.current.permission).toBe("default");
    expect(result.current.preferences).toEqual(DEFAULT_NOTIFICATION_PREFERENCES);
    expect(window.localStorage.getItem(NOTIFICATION_PREFERENCES_KEY)).not.toBeNull();
    expect(state.sync).toHaveBeenCalledWith(DEFAULT_NOTIFICATION_PREFERENCES, "default", "en");

    act(() => result.current.setPreferences((current) => ({ ...current, enabled: true })));
    expect(state.sync).toHaveBeenLastCalledWith(
      { ...DEFAULT_NOTIFICATION_PREFERENCES, enabled: true },
      "default",
      "en",
    );
    expect(JSON.parse(window.localStorage.getItem(NOTIFICATION_PREFERENCES_KEY) || "{}").enabled).toBe(true);

    state.granted = true;
    await act(async () => {
      expect(await result.current.requestPermission()).toBe(true);
    });
    expect(result.current.permission).toBe("granted");
    expect(state.sync).toHaveBeenLastCalledWith(
      { ...DEFAULT_NOTIFICATION_PREFERENCES, enabled: true },
      "granted",
      "en",
    );
  });
});
