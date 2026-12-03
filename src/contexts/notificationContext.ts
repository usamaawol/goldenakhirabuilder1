import { createContext, useContext, type Dispatch, type SetStateAction } from "react";
import type { NotificationPermissionState } from "@/lib/notificationService";
import type { NotificationPreferences } from "@/lib/notificationPreferences";

export interface NotificationContextValue {
  preferences: NotificationPreferences;
  setPreferences: Dispatch<SetStateAction<NotificationPreferences>>;
  permission: NotificationPermissionState;
  supported: boolean;
  requestPermission: () => Promise<boolean>;
}

export const NotificationContext = createContext<NotificationContextValue | null>(null);

export function useNotifications(): NotificationContextValue {
  const context = useContext(NotificationContext);
  if (!context) throw new Error("useNotifications must be used within NotificationProvider");
  return context;
}
