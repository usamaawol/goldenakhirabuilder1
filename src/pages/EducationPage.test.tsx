import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { EducationalContent } from "@/lib/adminTypes";

const state = vi.hoisted(() => ({ published: [] as EducationalContent[] }));

vi.mock("@/lib/educationalContentService", () => ({
  listPublishedContent: async () => state.published,
}));

vi.mock("@/components/AnnouncementsPanel", () => ({ default: () => null }));

import { LanguageProvider } from "@/contexts/LanguageContext";
import EducationPage from "./EducationPage";

function item(id: string, title: string, type: EducationalContent["type"]): EducationalContent {
  return {
    id, title, type, category: "general", description: `${title} description`, content: `${title} body`,
    reference: "", coverImageUrl: null, status: "published", authorId: "admin", createdAt: null, updatedAt: null,
  };
}

function renderPage(lang: "en" | "ar" = "en") {
  window.localStorage.setItem("app-lang", lang);
  return render(
    <LanguageProvider>
      <MemoryRouter><EducationPage /></MemoryRouter>
    </LanguageProvider>,
  );
}

beforeEach(() => {
  window.localStorage.clear();
  state.published = [];
});

describe("EducationPage", () => {
  it("shows only published content returned by the service and supports filtering", async () => {
    state.published = [item("a", "Ramadan clarity", "article"), item("b", "Daily lesson", "lesson")];
    renderPage();

    expect(await screen.findByTestId("education-list")).toBeInTheDocument();
    expect(screen.getAllByTestId("education-card")).toHaveLength(2);
    fireEvent.change(screen.getByTestId("education-type-filter"), { target: { value: "lesson" } });
    await waitFor(() => expect(screen.getAllByTestId("education-card")).toHaveLength(1));
    expect(screen.getByText("Daily lesson")).toBeInTheDocument();
    expect(screen.queryByText("Ramadan clarity")).toBeNull();
  });

  it("shows an honest empty state and Arabic RTL layout", async () => {
    const { container } = renderPage("ar");
    expect(await screen.findByTestId("education-empty")).toBeInTheDocument();
    expect(container.querySelector('[dir="rtl"]')).not.toBeNull();
    expect(screen.getByText("التعليم الإسلامي")).toBeInTheDocument();
  });
});
