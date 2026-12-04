import { useCallback, useEffect, useState, type ReactNode } from "react";
import { useLang } from "@/contexts/langContext";
import { NotificationContext, type NotificationContextValue } from "@/contexts/notificationContext";
import { localNotificationScheduler } from "@/lib/localNotificationService";
import {
  getNotificationPermissionStatus,
  isNotificationSupported,
  requestNotificationPermission,
  type NotificationPermissionState,
} from "@/lib/notificationService";
import {
  loadNotificationPreferences,
  saveNotificationPreferences,
  type NotificationPreferences,
} from "@/lib/notificationPreferences";

export function NotificationProvider({ children }: { children: ReactNode }) {
  const { lang } = useLang();
  const [preferences, setPreferences] = useState<NotificationPreferences>(loadNotificationPreferences);
  const [permission, setPermission] = useState<NotificationPermissionState>(getNotificationPermissionStatus);

  const refreshPermission = useCallback(() => {
    setPermission(getNotificationPermissionStatus());
  }, []);

  useEffect(() => {
    refreshPermission();
    const onVisibility = () => {
      if (document.visibilityState === "visible") refreshPermission();
    };
    window.addEventListener("focus", refreshPermission);
    document.addEventListener("visibilitychange", onVisibility);

    let permStatus: PermissionStatus | null = null;
    if (typeof navigator !== "undefined" && "permissions" in navigator && typeof navigator.permissions.query === "function") {
      navigator.permissions
        .query({ name: "notifications" as PermissionName })
        .then((status) => {
          permStatus = status;
          status.onchange = refreshPermission;
        })
        .catch(() => {});
    }

    return () => {
      window.removeEventListener("focus", refreshPermission);
      document.removeEventListener("visibilitychange", onVisibility);
      if (permStatus) permStatus.onchange = null;
    };
  }, [refreshPermission]);

  useEffect(() => {
    saveNotificationPreferences(preferences);
  }, [preferences]);

  useEffect(() => {
    const appLang = lang === "ar" ? "ar" : "en";
    localNotificationScheduler.sync(preferences, permission, appLang);
    return () => localNotificationScheduler.clear();
  }, [preferences, permission, lang]);

  const requestPermission = useCallback(async () => {
    const granted = await requestNotificationPermission();
    refreshPermission();
    return granted;
  }, [refreshPermission]);

  const value: NotificationContextValue = {
    preferences,
    setPreferences,
    permission,
    supported: isNotificationSupported(),
    requestPermission,
  };

  return <NotificationContext.Provider value={value}>{children}</NotificationContext.Provider>;
}
