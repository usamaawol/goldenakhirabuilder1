import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import type { ReactNode } from "react";

vi.mock("@/contexts/authContext", () => ({
  useAuth: () => ({ user: null, loading: false, userData: null, loginWithGoogle: async () => {}, logout: async () => {} }),
}));

vi.mock("@/contexts/langContext", () => {
  const translations = new Proxy({}, { get: (_target, key) => String(key) });
  return {
    useLang: () => ({ lang: "en", dir: "ltr", t: translations, setLang: () => {} }),
    LanguageProvider: ({ children }: { children: ReactNode }) => <div>{children}</div>,
  };
});

vi.mock("@/lib/dailyChallengeService", () => ({
  getDailyChallengeCompletions: async () => [],
  completeDailyChallenge: async () => { throw new Error("not used by guest"); },
}));

vi.mock("@/lib/quranGoalService", () => ({
  getQuranGoal: async () => null,
  saveQuranGoal: async () => {},
  updateQuranProgress: async () => {},
  markGoalCompleted: async () => {},
}));

import QuranChallengePage from "./QuranChallengePage";

describe("QuranChallengePage unified daily challenges view", () => {
  it("shows the daily challenges and preserves the existing Quran goal section for guests", async () => {
    render(<MemoryRouter><QuranChallengePage /></MemoryRouter>);
    expect(await screen.findByText("todaysChallenges")).toBeInTheDocument();
    expect(screen.getByText("quranReadingGoal")).toBeInTheDocument();
    expect(screen.getAllByText("signInToSaveChallenges").length).toBeGreaterThan(0);
  });
});
