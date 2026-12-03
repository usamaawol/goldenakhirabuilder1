import type { Translations } from "@/contexts/LanguageContext";
import { AdminValidationError } from "./adminValidation";

/**
 * Turns a Firestore failure into an actionable admin-facing message without
 * exposing raw error text, user data, or internal document paths.
 */
export function adminErrorMessage(
  t: Translations,
  error: unknown,
  fallback: string = t.adminLoadError,
): string {
  if (error instanceof AdminValidationError) {
    return error.message;
  }

  const code = typeof error === "object" && error !== null && "code" in error
    ? (error as { code?: unknown }).code
    : undefined;

  switch (code) {
    case "permission-denied":
      return t.adminPermissionDenied;
    case "unauthenticated":
      return t.adminSignInRequired;
    case "unavailable":
      return t.adminUnavailableError;
    case "failed-precondition":
      return t.adminIndexError;
    default:
      return fallback;
  }
}
