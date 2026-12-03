import { beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import type { ReactNode } from "react";

const state = vi.hoisted(() => ({
  user: null as { uid: string } | null,
  lang: "en" as "en" | "ar",
  completions: [] as Array<Record<string, unknown>>,
  loadError: false,
}));

vi.mock("@/contexts/authContext", () => ({
  useAuth: () => ({ user: state.user, loading: false, userData: null, loginWithGoogle: async () => {}, logout: async () => {} }),
}));

vi.mock("@/contexts/langContext", () => {
  const translations = new Proxy({}, { get: (_target, key) => String(key) });
  return {
    useLang: () => ({
      lang: state.lang,
      dir: state.lang === "ar" ? "rtl" : "ltr",
      t: translations,
      setLang: () => {},
    }),
    LanguageProvider: ({ children }: { children: ReactNode }) => <div>{children}</div>,
  };
});

vi.mock("@/lib/dailyChallengeService", () => ({
  getDailyChallengeCompletions: async () => {
    if (state.loadError) throw new Error("load failed");
    return state.completions;
  },
  completeDailyChallenge: async (
    userId: string,
    challengeId: string,
    dateKey: string,
  ) => {
    const id = `${userId}_${dateKey}_${challengeId}`;
    const existing = state.completions.find((item) => item.id === id);
    if (existing) return existing;
    const completion = {
      id,
      userId,
      challengeId,
      dateKey,
      completedAt: "2026-06-15T12:00:00.000Z",
      timezoneOffsetMinutes: 0,
    };
    state.completions.push(completion);
    return completion;
  },
}));

import DailyChallengesSection from "./DailyChallengesSection";

const FIXED_NOW = new Date(2026, 5, 15, 12, 0, 0);

function renderSection() {
  return render(
    <MemoryRouter>
      <DailyChallengesSection now={FIXED_NOW} />
    </MemoryRouter>,
  );
}

beforeEach(() => {
  state.user = null;
  state.lang = "en";
  state.completions = [];
  state.loadError = false;
});

describe("DailyChallengesSection", () => {
  it("shows today's challenges and a sign-in prompt for guests without completion actions", async () => {
    renderSection();
    expect(await screen.findByText("todaysChallenges")).toBeInTheDocument();
    expect(screen.getAllByText("signInToSaveChallenges").length).toBeGreaterThan(0);
    fireEvent.click(screen.getByText("challengeQuranRead"));
    expect(screen.getByText("challengeQuranReadDesc")).toBeInTheDocument();
    expect(screen.queryByText("markChallengeComplete")).not.toBeInTheDocument();
  });

  it("loads, completes, and reopens a challenge for an authenticated user", async () => {
    state.user = { uid: "user-1" };
    renderSection();
    await waitFor(() => expect(screen.getByText(/0\/6/)).toBeInTheDocument());

    fireEvent.click(screen.getByText("challengeQuranRead"));
    fireEvent.click(screen.getByText("markChallengeComplete"));
    await waitFor(() => expect(screen.getByText("challengeCompletedFeedback")).toBeInTheDocument());
    expect(await screen.findByText(/1\/6/)).toBeInTheDocument();
    expect(screen.getAllByText("completedToday").length).toBeGreaterThan(0);

    // Collapse and reopen: completion is preserved and details are available.
    const header = screen.getAllByRole("button").find(
      (button) => button.getAttribute("aria-expanded") !== null && button.textContent?.includes("challengeQuranRead"),
    );
    expect(header).toBeDefined();
    expect(header?.getAttribute("aria-expanded")).toBe("true");
    fireEvent.click(header!);
    expect(header?.getAttribute("aria-expanded")).toBe("false");
    fireEvent.click(header!);
    expect(header?.getAttribute("aria-expanded")).toBe("true");
    expect(screen.getByText("challengeQuranReadDesc")).toBeInTheDocument();
    expect(screen.getAllByText("completedToday").length).toBeGreaterThan(0);
  });

  it("does not double-count duplicate completion records", async () => {
    state.user = { uid: "user-1" };
    state.completions = [
      {
        id: "user-1_2026-06-15_quran-read",
        userId: "user-1",
        challengeId: "quran-read",
        dateKey: "2026-06-15",
        completedAt: "2026-06-15T08:00:00.000Z",
        timezoneOffsetMinutes: 0,
      },
      {
        id: "duplicate-doc",
        userId: "user-1",
        challengeId: "quran-read",
        dateKey: "2026-06-15",
        completedAt: "2026-06-15T09:00:00.000Z",
        timezoneOffsetMinutes: 0,
      },
    ];
    renderSection();
    await waitFor(() => expect(screen.getByText(/1\/6/)).toBeInTheDocument());
    expect(screen.queryByText(/2\/6/)).not.toBeInTheDocument();
  });

  it("shows an error with retry and renders Arabic RTL", async () => {
    state.user = { uid: "user-1" };
    state.lang = "ar";
    state.loadError = true;
    const { container } = renderSection();
    expect(await screen.findByText("challengeLoadFailed")).toBeInTheDocument();
    expect(container.querySelector("[dir='rtl']")).not.toBeNull();

    state.loadError = false;
    fireEvent.click(screen.getByText("retry"));
    await waitFor(() => expect(screen.getByText(/0\/6/)).toBeInTheDocument());
  });
});
