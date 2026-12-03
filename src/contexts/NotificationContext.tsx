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
    setPermission(getNotificationPermissionStatus());
    return granted;
  }, []);

  const value: NotificationContextValue = {
    preferences,
    setPreferences,
    permission,
    supported: isNotificationSupported(),
    requestPermission,
  };

  return <NotificationContext.Provider value={value}>{children}</NotificationContext.Provider>;
}
