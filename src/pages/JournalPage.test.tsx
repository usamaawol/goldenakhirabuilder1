import { beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";

const state = vi.hoisted(() => ({
  user: null as { uid: string } | null,
  lang: "en" as "en" | "ar",
  entries: [] as Array<Record<string, unknown>>,
  listCalls: 0,
  loadError: false,
  saveFailRemaining: 0,
  conflictRemaining: 0,
  deleteFailRemaining: 0,
  nextId: 1,
}));

vi.mock("@/contexts/authContext", () => ({
  useAuth: () => ({
    user: state.user,
    loading: false,
    userData: null,
    loginWithGoogle: async () => { state.user = { uid: "user-1" }; },
    logout: async () => {},
  }),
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

vi.mock("@/lib/journalService", () => ({
  getJournalEntries: async (userId: string) => {
    state.listCalls += 1;
    if (state.loadError) throw new Error("load failed");
    return state.entries.filter((entry) => entry.userId === userId);
  },
  createJournalEntry: async (userId: string, input: Record<string, unknown>) => {
    if (state.saveFailRemaining > 0) {
      state.saveFailRemaining -= 1;
      throw new Error("save failed");
    }
    if (state.conflictRemaining > 0) {
      state.conflictRemaining -= 1;
      throw Object.assign(new Error("conflict"), { name: "JournalConflictError" });
    }
    const iso = "2026-06-15T09:00:00.000Z";
    const entry = {
      id: `generated-${state.nextId++}`,
      userId,
      ...input,
      createdAt: iso,
      updatedAt: iso,
      revision: 1,
    };
    state.entries.unshift(entry);
    return entry;
  },
  updateJournalEntry: async (
    userId: string,
    entryId: string,
    input: Record<string, unknown>,
    expectedRevision: number,
  ) => {
    if (state.saveFailRemaining > 0) {
      state.saveFailRemaining -= 1;
      throw new Error("save failed");
    }
    if (state.conflictRemaining > 0) {
      state.conflictRemaining -= 1;
      throw Object.assign(new Error("conflict"), { name: "JournalConflictError" });
    }
    const index = state.entries.findIndex((entry) => entry.id === entryId && entry.userId === userId);
    if (index < 0) throw new Error("missing");
    const updated = {
      ...state.entries[index],
      ...input,
      revision: Number(expectedRevision) + 1,
      updatedAt: "2026-06-15T10:00:00.000Z",
    };
    state.entries[index] = updated;
    return updated;
  },
  deleteJournalEntry: async (userId: string, entryId: string) => {
    if (state.deleteFailRemaining > 0) {
      state.deleteFailRemaining -= 1;
      throw new Error("delete failed");
    }
    state.entries = state.entries.filter((entry) => !(entry.id === entryId && entry.userId === userId));
  },
  JOURNAL_ALLOWED_CATEGORIES: [],
}));

import JournalPage from "./JournalPage";

function makeEntry(overrides: Record<string, unknown> = {}) {
  return {
    id: "entry-1",
    userId: "user-1",
    title: "A quiet reflection",
    content: "I reflected on patience today.",
    category: "gratitude",
    entryDate: "2026-06-15",
    createdAt: "2026-06-15T08:00:00.000Z",
    updatedAt: "2026-06-15T08:00:00.000Z",
    revision: 1,
    ...overrides,
  };
}

function renderPage() {
  return render(<JournalPage />);
}

beforeEach(() => {
  state.user = { uid: "user-1" };
  state.lang = "en";
  state.entries = [];
  state.listCalls = 0;
  state.loadError = false;
  state.saveFailRemaining = 0;
  state.conflictRemaining = 0;
  state.deleteFailRemaining = 0;
  state.nextId = 1;
});

describe("JournalPage guest and load states", () => {
  it("explains sign-in to guests without calling Firestore", async () => {
    state.user = null;
    renderPage();
    expect(await screen.findByText("journalSignInNote")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /journalSignIn/i })).toBeInTheDocument();
    expect(state.listCalls).toBe(0);
  });

  it("shows a load error with a working retry", async () => {
    state.loadError = true;
    state.entries = [makeEntry()];
    renderPage();
    expect(await screen.findByText("journalLoadFailed")).toBeInTheDocument();
    state.loadError = false;
    fireEvent.click(screen.getByRole("button", { name: /retry/i }));
    expect(await screen.findByText("A quiet reflection")).toBeInTheDocument();
  });
});

describe("JournalPage create, edit, and delete", () => {
  it("creates an entry, persists it through a reload, and opens it in full", async () => {
    const listsBefore = state.listCalls;
    renderPage();
    expect(await screen.findByText("journalNoEntries")).toBeInTheDocument();

    fireEvent.click(screen.getAllByRole("button", { name: /journalNewEntry/i })[0]);
    fireEvent.change(screen.getByLabelText("journalTitleLabel"), { target: { value: "First reflection" } });
    fireEvent.change(screen.getByLabelText("journalContentLabel"), {
      target: { value: "A long first reflection\nwith a second line." },
    });
    fireEvent.click(screen.getByRole("button", { name: /journalSaveEntry/i }));

    expect(await screen.findByText("journalSaved")).toBeInTheDocument();
    expect(screen.getByText("First reflection")).toBeInTheDocument();
    const fullContent = screen.getByText((_content, element) =>
      element?.tagName === "P" && element.textContent === "A long first reflection\nwith a second line.");
    expect(fullContent).toBeInTheDocument();
    expect(state.listCalls).toBeGreaterThan(listsBefore);
    expect(state.entries).toHaveLength(1);
  });

  it("edits an existing entry and requires confirmation before deletion", async () => {
    state.entries = [makeEntry()];
    renderPage();
    fireEvent.click(await screen.findByText("A quiet reflection"));
    fireEvent.click(screen.getByRole("button", { name: /journalEdit/i }));

    fireEvent.change(screen.getByLabelText("journalContentLabel"), { target: { value: "Edited reflection." } });
    fireEvent.click(screen.getByRole("button", { name: /journalSaveEntry/i }));
    await waitFor(() => expect(state.entries[0].content).toBe("Edited reflection."));
    expect(await screen.findByText("Edited reflection.")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /journalDelete/i }));
    expect(screen.getByText("journalDeleteConfirmTitle")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /journalKeepEntry/i }));
    expect(screen.queryByText("journalDeleteConfirmTitle")).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /journalDelete/i }));
    fireEvent.click(screen.getByRole("button", { name: /journalConfirmDelete/i }));
    expect(await screen.findByText("journalDeleted")).toBeInTheDocument();
    expect(screen.queryByText("Edited reflection.")).not.toBeInTheDocument();
    expect(state.entries).toHaveLength(0);
  });
});

describe("JournalPage search, filters, and localization", () => {
  it("filters by search text, category, and date", async () => {
    state.entries = [
      makeEntry({ id: "1", title: "Gratitude note", category: "gratitude", entryDate: "2026-06-15" }),
      makeEntry({ id: "2", title: "Quran note", content: "تأمل قرآني", category: "quran-reflection", entryDate: "2026-06-16" }),
      makeEntry({ id: "3", title: "Free note", category: null, entryDate: "2026-06-15" }),
    ];
    renderPage();
    await screen.findByText("Gratitude note");

    fireEvent.change(screen.getByLabelText("journalSearchPlaceholder"), { target: { value: "QURAN" } });
    expect(screen.getByText("Quran note")).toBeInTheDocument();
    expect(screen.queryByText("Gratitude note")).not.toBeInTheDocument();

    fireEvent.change(screen.getByLabelText("journalSearchPlaceholder"), { target: { value: "" } });
    fireEvent.change(screen.getByLabelText("journalCategoryLabel"), { target: { value: "none" } });
    expect(screen.getByText("Free note")).toBeInTheDocument();
    expect(screen.queryByText("Gratitude note")).not.toBeInTheDocument();

    fireEvent.change(screen.getByLabelText("journalDateLabel"), { target: { value: "2026-06-16" } });
    expect(screen.getByText("journalNoMatches")).toBeInTheDocument();
  });

  it("renders long Arabic entries without truncation and applies RTL", async () => {
    state.lang = "ar";
    const arabicContent = `الحمد لله${"\n"}هذا نص عربي طويل. `.repeat(120);
    state.entries = [makeEntry({ title: "تأمل", content: arabicContent, category: null })];
    const { container } = renderPage();

    expect(await screen.findByText("تأمل")).toBeInTheDocument();
    expect(container.querySelector('[dir="rtl"]')).not.toBeNull();
    fireEvent.click(screen.getByText("تأمل"));
    const fullContent = screen.getByText((_content, element) =>
      element?.tagName === "P" && element.textContent === arabicContent);
    expect(fullContent).toBeInTheDocument();
    expect(fullContent.textContent).toBe(arabicContent);
  });
});

describe("JournalPage failure handling", () => {
  it("keeps the draft on save failure and succeeds on retry", async () => {
    state.saveFailRemaining = 1;
    renderPage();
    await screen.findByText("journalNoEntries");
    fireEvent.click(screen.getAllByRole("button", { name: /journalNewEntry/i })[0]);
    fireEvent.change(screen.getByLabelText("journalTitleLabel"), { target: { value: "Keep my words" } });
    fireEvent.change(screen.getByLabelText("journalContentLabel"), { target: { value: "Do not lose this." } });
    fireEvent.click(screen.getByRole("button", { name: /journalSaveEntry/i }));

    expect(await screen.findByText("journalSaveFailed")).toBeInTheDocument();
    expect(screen.getByLabelText("journalTitleLabel")).toHaveValue("Keep my words");
    expect(screen.getByLabelText("journalContentLabel")).toHaveValue("Do not lose this.");

    fireEvent.click(screen.getByRole("button", { name: /retry/i }));
    await waitFor(() => expect(screen.getByText("journalSaved")).toBeInTheDocument());
    expect(state.entries[0].content).toBe("Do not lose this.");
  });

  it("blocks a stale edit and reloads the newer version explicitly", async () => {
    state.entries = [makeEntry()];
    state.conflictRemaining = 1;
    renderPage();
    fireEvent.click(await screen.findByText("A quiet reflection"));
    fireEvent.click(screen.getByRole("button", { name: /journalEdit/i }));
    fireEvent.change(screen.getByLabelText("journalContentLabel"), { target: { value: "Stale overwrite attempt" } });
    fireEvent.click(screen.getByRole("button", { name: /journalSaveEntry/i }));

    expect(await screen.findByText("journalConflictNote")).toBeInTheDocument();
    expect(state.entries[0].content).toBe("I reflected on patience today.");

    fireEvent.click(screen.getByRole("button", { name: /journalReloadLatest/i }));
    expect(await screen.findByText("I reflected on patience today.")).toBeInTheDocument();
    expect(screen.queryByText("Stale overwrite attempt")).not.toBeInTheDocument();
  });

  it("keeps the entry when deletion fails and allows retry", async () => {
    state.entries = [makeEntry()];
    state.deleteFailRemaining = 1;
    renderPage();
    fireEvent.click(await screen.findByText("A quiet reflection"));
    fireEvent.click(screen.getByRole("button", { name: /journalDelete/i }));
    fireEvent.click(screen.getByRole("button", { name: /journalConfirmDelete/i }));

    expect(await screen.findByText("journalDeleteFailed")).toBeInTheDocument();
    expect(state.entries).toHaveLength(1);
    fireEvent.click(screen.getByRole("button", { name: /retry/i }));
    await waitFor(() => expect(state.entries).toHaveLength(0));
  });
});
