import { describe, expect, it } from "vitest";
import type { Translations } from "@/contexts/LanguageContext";
import { adminErrorMessage } from "./adminErrors";

const t = {
  adminLoadError: "load failed",
  adminActionError: "action failed",
  adminPermissionDenied: "rules not deployed",
  adminSignInRequired: "sign in again",
  adminUnavailableError: "temporarily unavailable",
  adminIndexError: "index missing",
} as Translations;

describe("adminErrorMessage", () => {
  it("maps Firestore error codes to actionable messages", () => {
    expect(adminErrorMessage(t, { code: "permission-denied" })).toBe("rules not deployed");
    expect(adminErrorMessage(t, { code: "unauthenticated" })).toBe("sign in again");
    expect(adminErrorMessage(t, { code: "unavailable" })).toBe("temporarily unavailable");
    expect(adminErrorMessage(t, { code: "failed-precondition" })).toBe("index missing");
  });

  it("keeps distinct load and action fallbacks", () => {
    expect(adminErrorMessage(t, new Error("other"))).toBe("load failed");
    expect(adminErrorMessage(t, new Error("other"), t.adminActionError)).toBe("action failed");
  });
});
