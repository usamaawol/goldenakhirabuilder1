import { describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import type { ReactNode } from "react";

vi.mock("@/contexts/langContext", () => {
  const translations = new Proxy({}, { get: (_target, key) => String(key) });
  return {
    useLang: () => ({
      lang: "en",
      dir: "ltr" as const,
      t: translations,
      setLang: () => {},
    }),
    LanguageProvider: ({ children }: { children: ReactNode }) => <div>{children}</div>,
  };
});

import SasSummaryCard from "./SasSummaryCard";
import type { SasActivity, SasSummary } from "@/lib/sasTypes";

function activity(overrides: Partial<SasActivity> = {}): SasActivity {
  return {
    id: "azkar:morning:2026-06-15",
    type: "azkar",
    labelKey: "sasAzkarMorning",
    points: 20,
    dateKey: "2026-06-15",
    sourceId: "morning:2026-06-15",
    ...overrides,
  };
}

function summary(activities: SasActivity[] = []): SasSummary {
  return {
    points: activities.reduce((total, item) => total + item.points, 0),
    currentStreak: activities.length > 0 ? 1 : 0,
    longestStreak: activities.length > 0 ? 1 : 0,
    activeDays: new Set(activities.map((item) => item.dateKey)).size,
    pointsByType: {
      "quran-goal": activities.filter((item) => item.type === "quran-goal").reduce((t, i) => t + i.points, 0),
      azkar: activities.filter((item) => item.type === "azkar").reduce((t, i) => t + i.points, 0),
      "daily-challenge": activities.filter((item) => item.type === "daily-challenge").reduce((t, i) => t + i.points, 0),
      invite: activities.filter((item) => item.type === "invite").reduce((t, i) => t + i.points, 0),
    },
    activityDates: [...new Set(activities.map((item) => item.dateKey).filter(Boolean))] as string[],
    activities,
  };
}

describe("SasSummaryCard", () => {
  it("shows a guest explanation without SAS data", () => {
    render(<SasSummaryCard summary={null} userId={null} />);
    expect(screen.getByText("sasGuestNote")).toBeInTheDocument();
  });

  it("shows loading and retry states", () => {
    const { container, rerender } = render(
      <SasSummaryCard summary={null} userId="user-1" loading />,
    );
    expect(container.querySelector('[aria-busy="true"]')).not.toBeNull();

    const onRetry = vi.fn();
    rerender(<SasSummaryCard summary={null} userId="user-1" error onRetry={onRetry} />);
    fireEvent.click(screen.getByRole("button", { name: /retry/i }));
    expect(onRetry).toHaveBeenCalledTimes(1);
  });

  it("shows an empty state when no eligible records exist", () => {
    render(<SasSummaryCard summary={summary()} userId="user-1" />);
    expect(screen.getByText("sasNoActivities")).toBeInTheDocument();
  });

  it("shows the derived score, streak, breakdown, and recent activity", () => {
    const items = [
      activity(),
      activity({ id: "quran-goal:daily", type: "quran-goal", labelKey: "sasQuranGoalDaily", points: 25 }),
      activity({ id: "daily-challenge:one", type: "daily-challenge", labelKey: "sasDailyChallenge", points: 5 }),
    ];
    render(<SasSummaryCard summary={summary(items)} userId="user-1" />);

    expect(screen.getByText("50")).toBeInTheDocument();
    expect(screen.getByText("sasCurrentStreak")).toBeInTheDocument();
    expect(screen.getAllByText("sasAzkarMorning").length).toBeGreaterThan(0);
    expect(screen.getByText("sasRecentActivity")).toBeInTheDocument();
  });
});
