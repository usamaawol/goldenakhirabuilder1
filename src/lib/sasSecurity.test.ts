import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

function source(path: string): string {
  return readFileSync(fileURLToPath(new URL(path, import.meta.url)), "utf8");
}

describe("protected SAS fields (source-level guard)", () => {
  it("keeps totalPoints and streak immutable for non-admin client updates", () => {
    const rules = source("../../firestore.rules");
    expect(rules).toContain("request.resource.data.totalPoints == resource.data.totalPoints");
    expect(rules).toContain("request.resource.data.streak == resource.data.streak");
    expect(rules).toContain("allow delete: if isAdmin();");
  });

  it("has no direct client writes to protected profile fields", () => {
    const files = [
      "./azkarService.ts",
      "../pages/AzkarPage.tsx",
      "../pages/QuranChallengePage.tsx",
    ];

    for (const file of files) {
      const code = source(file);
      expect(code).not.toMatch(/totalPoints:\s*increment/);
      expect(code).not.toMatch(/streak:\s*newStreak/);
      expect(code).not.toMatch(/updateDoc\(userRef/);
    }
  });

  it("blocks client-authoritative streak writes and keeps Azkar reads owner-only", () => {
    const rules = source("../../firestore.rules");
    expect(rules).toContain(
      "match /streaks/{userId} {\n      allow read: if isOwner(userId);\n      allow write: if false;",
    );
    expect(rules).toContain(
      "match /azkarProgress/{userId} {\n      allow read: if isOwner(userId);\n      allow write: if isOwner(userId);",
    );
  });

  it("enforces the deterministic daily challenge document ID", () => {
    const rules = source("../../firestore.rules");
    expect(rules).toContain(
      "completionId == request.resource.data.userId + '_' + request.resource.data.dateKey + '_' + request.resource.data.challengeId",
    );
  });

  it("does not display eligible-point amounts as earned awards", () => {
    const files = ["../pages/AzkarPage.tsx", "../pages/QuranChallengePage.tsx"];
    for (const file of files) {
      const code = source(file);
      expect(code).not.toMatch(/sasEligiblePoints}: \{/);
      expect(code).not.toMatch(/sasEligiblePoints}: \+/);
      expect(code).not.toMatch(/\+\$\{reward\} SAS/);
    }
  });
});
