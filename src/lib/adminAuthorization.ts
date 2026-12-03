import type { UserData } from "@/contexts/authContext";

/**
 * UI convenience only. Firestore rules re-read users/{uid}.role on every request
 * and remain the authoritative authorization boundary.
 */
export function isAdminUserData(userData: UserData | null | undefined): boolean {
  return userData?.role === "admin";
}
