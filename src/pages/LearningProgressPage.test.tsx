import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import type { ReactNode } from "react";

const state = vi.hoisted(() => ({
  user: null as { uid: string } | null,
  lang: "en" as "en" | "ar",
  sources: {} as Record<string, unknown>,
  goal: null as Record<string, unknown> | null,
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

vi.mock("@/lib/learningProgressService", () => ({
  loadProgressSources: async () => state.sources,
  getLearningGoal: async () => state.goal,
  saveLearningGoal: async () => {},
}));

import LearningProgressPage from "./LearningProgressPage";

function renderPage() {
  return render(<MemoryRouter><LearningProgressPage /></MemoryRouter>);
}

beforeEach(() => {
  state.user = null;
  state.lang = "en";
  state.sources = {};
  state.goal = null;
});

describe("LearningProgressPage", () => {
  it("shows only available lesson count and a sign-in prompt for guests", async () => {
    renderPage();
    expect(await screen.findByText("signInToViewProgress")).toBeInTheDocument();
    expect(screen.queryByText("learningHistory")).not.toBeInTheDocument();
  });

  it("renders all six dashboard sections for an authenticated user with no data", async () => {
    state.user = { uid: "user-1" };
    renderPage();
    await waitFor(() => expect(screen.getByText("overview")).toBeInTheDocument());
    ["subjectProgress", "continueSection", "quizPerformance", "learningHistory", "goalsAchievements"].forEach((key) => {
      expect(screen.getByText(key)).toBeInTheDocument();
    });
    expect(screen.getByText("noHistory")).toBeInTheDocument();
    expect(screen.getAllByText("noQuizAttempts").length).toBeGreaterThan(0);
    expect(screen.getByTestId("user-activity-analytics")).toBeInTheDocument();
    expect(screen.getByTestId("user-activity-graph")).toBeInTheDocument();
    expect(screen.getByText("App Interactions")).toBeInTheDocument();
    expect(screen.getByText("Total SAS Points")).toBeInTheDocument();
    expect(screen.getByText("Daily Tasks Finished")).toBeInTheDocument();
  });

  it("reflects stored completions and quiz attempts and renders Arabic RTL", async () => {
    state.user = { uid: "user-1" };
    state.lang = "ar";
    state.sources = {
      fivePillars: { lessons: { introduction: { completed: true, completedAt: "2026-06-14T10:00:00.000Z" } } },
      attempts: [{
        id: "a1", userId: "user-1", mode: "category", category: "aqidah", difficulty: "beginner",
        questionIds: ["aq-1"], answers: [], score: 4, total: 5, percentage: 80,
        completedAt: "2026-06-14T11:00:00.000Z",
      }],
    };
    const { container } = renderPage();
    await waitFor(() => expect(screen.getByText("historyQuizCompleted")).toBeInTheDocument());
    expect(screen.getByText("historyFivePillarsCompleted")).toBeInTheDocument();
    expect(screen.getAllByText("80%").length).toBeGreaterThan(0);
    expect(container.querySelector("[dir='rtl']")).not.toBeNull();
  });
});
