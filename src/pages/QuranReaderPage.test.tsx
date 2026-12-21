import { describe, expect, it, vi, beforeEach, afterEach } from "vitest";
import { render, screen, fireEvent, act, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import fs from "node:fs";
import path from "node:path";
import QuranReaderPage from "@/pages/QuranReaderPage";
import { LanguageProvider } from "@/contexts/LanguageContext";
import { useLang } from "@/contexts/langContext";

const mockQuranData = [
  {
    id: 1,
    name: "الفاتحة",
    transliteration: "Al-Fatihah",
    type: "meccan",
    total_verses: 7,
    verses: [
      { id: 1, text: "بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ" },
      { id: 2, text: "الْحَمْدُ لِلَّهِ رَبِّ الْعَالَمِينَ" },
    ],
  },
  {
    id: 2,
    name: "البقرة",
    transliteration: "Al-Baqarah",
    type: "medinan",
    total_verses: 286,
    verses: [
      { id: 1, text: "الم" },
      { id: 2, text: "ذَٰلِكَ الْكِتَابُ لَا رَيْبَ فِيهِ هُدًى لِّلْمُتَّقِينَ" },
    ],
  },
];

vi.mock("@/contexts/authContext", () => ({
  useAuth: () => ({ user: null }),
}));

vi.mock("@/lib/quranBookmarkNoteService", () => ({
  getBookmarks: vi.fn(async () => []),
  getNotes: vi.fn(async () => []),
  saveBookmark: vi.fn(async () => undefined),
  deleteBookmark: vi.fn(async () => undefined),
  saveNote: vi.fn(async () => undefined),
  deleteNote: vi.fn(async () => undefined),
}));

vi.mock("@/lib/offlineQuranService", () => ({
  downloadAudioScope: vi.fn(async () => undefined),
  isAudioScopeCached: vi.fn(async () => false),
  isAyahAudioCached: vi.fn(async () => false),
  isQuranTextCached: vi.fn(async () => true),
  removeAudioScope: vi.fn(async () => undefined),
  warmQuranOfflineCache: vi.fn(async () => undefined),
}));

vi.mock("@/lib/quranOfflineDb", () => ({
  getPendingSyncItems: vi.fn(async () => []),
  syncPendingQuranData: vi.fn(async () => undefined),
}));

vi.mock("@/lib/quranLastRead", () => ({
  loadLastReadPosition: vi.fn(() => ({
    page: 1,
    surahId: 1,
    ayah: 1,
    surahName: "الفاتحة",
    transliteration: "Al-Fatihah",
    updatedAt: "2026-12-07T00:00:00.000Z",
  })),
  saveLastReadPosition: vi.fn(),
}));

function WelcomeProbe() {
  const { t } = useLang();
  return <span data-testid="welcome-probe">{t.welcomeTo}</span>;
}

describe("QuranReaderPage & Golden Ahkira branding", () => {
  const originalFetch = globalThis.fetch;
  const originalAudio = globalThis.Audio;

  beforeEach(() => {
    localStorage.clear();
    globalThis.fetch = vi.fn(async () => ({
      ok: true,
      json: async () => mockQuranData,
    })) as unknown as typeof fetch;

    class MockAudio {
      src = "";
      preload = "";
      paused = true;
      currentTime = 0;
      duration = 5;
      readyState = 4;
      load = vi.fn();
      pause = vi.fn(() => {
        this.paused = true;
      });
      play = vi.fn(async () => {
        this.paused = false;
      });
      setAttribute = vi.fn();
      addEventListener = vi.fn();
      removeEventListener = vi.fn();
    }
    globalThis.Audio = MockAudio as unknown as typeof Audio;
    window.scrollTo = vi.fn();
    Element.prototype.scrollIntoView = vi.fn();
  });

  afterEach(() => {
    globalThis.fetch = originalFetch;
    globalThis.Audio = originalAudio;
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it("uses 'Welcome to Golden Ahkira' instead of 'Welcome to Ramadan Faith'", () => {
    render(
      <LanguageProvider>
        <WelcomeProbe />
      </LanguageProvider>,
    );
    expect(screen.getByTestId("welcome-probe")).toHaveTextContent("Welcome to Golden Ahkira");
  });

  it("renders a single Mushaf page, supports Ayah tap selection and ~1s long-press audio player", async () => {
    render(
      <MemoryRouter initialEntries={["/quran"]}>
        <LanguageProvider>
          <QuranReaderPage />
        </LanguageProvider>
      </MemoryRouter>,
    );

    const ayah1 = await screen.findByTestId("ayah-1-1");
    expect(screen.getAllByTestId("ayah-1-1")).toHaveLength(1);
    expect(screen.queryByText(/Continue where you stopped/i)).toBeNull();

    // Contextual audio player is hidden initially
    expect(screen.queryByTestId("ayah-audio-player")).toBeNull();

    // Tap Ayah 1 -> selects it without opening the full contextual audio player
    fireEvent.click(ayah1);
    expect(screen.getByText(/الفاتحة · Ayah 1/)).toBeInTheDocument();
    expect(screen.queryByTestId("ayah-audio-player")).toBeNull();

    // Long-press (~1s) on Ayah 2 -> opens contextual audio player for Ayah 2
    vi.useFakeTimers();
    const ayah2 = screen.getByTestId("ayah-1-2");
    act(() => {
      ayah2.dispatchEvent(new MouseEvent("pointerdown", { bubbles: true, clientX: 100, clientY: 100, button: 0 }));
      vi.advanceTimersByTime(950);
    });
    vi.useRealTimers();

    const player = await screen.findByTestId("ayah-audio-player");
    expect(player).toHaveTextContent(/Al-Fatihah · Ayah 2/);
    expect(screen.getByRole("button", { name: "Stop" })).toBeInTheDocument();

    // Tapping another Ayah updates the contextual audio player to that Ayah
    fireEvent.click(ayah1);
    expect(screen.getByTestId("ayah-audio-player")).toHaveTextContent(/Al-Fatihah · Ayah 1/);

    // Dismissing closes the contextual audio player
    fireEvent.click(screen.getByRole("button", { name: "Dismiss audio player" }));
    await waitFor(() => {
      expect(screen.queryByTestId("ayah-audio-player")).toBeNull();
    });
  });

  it("cancels long-press when pointer moves (scrolling)", async () => {
    render(
      <MemoryRouter initialEntries={["/quran"]}>
        <LanguageProvider>
          <QuranReaderPage />
        </LanguageProvider>
      </MemoryRouter>,
    );

    const ayah1 = await screen.findByTestId("ayah-1-1");
    vi.useFakeTimers();
    act(() => {
      ayah1.dispatchEvent(new MouseEvent("pointerdown", { bubbles: true, clientX: 100, clientY: 100, button: 0 }));
      ayah1.dispatchEvent(new MouseEvent("pointermove", { bubbles: true, clientX: 100, clientY: 140 }));
      vi.advanceTimersByTime(1000);
    });
    vi.useRealTimers();

    expect(screen.queryByTestId("ayah-audio-player")).toBeNull();
  });

  it("validates local Digital Asset Links JSON structure for io.github.usamaawol.goldenakhira", () => {
    const assetLinksPath = path.resolve(process.cwd(), "public/.well-known/assetlinks.json");
    expect(fs.existsSync(assetLinksPath)).toBe(true);
    const parsed = JSON.parse(fs.readFileSync(assetLinksPath, "utf-8")) as Array<{
      relation: string[];
      target: { namespace: string; package_name: string; sha256_cert_fingerprints: string[] };
    }>;

    expect(Array.isArray(parsed)).toBe(true);
    expect(parsed[0].relation).toContain("delegate_permission/common.handle_all_urls");
    expect(parsed[0].target.namespace).toBe("android_app");
    expect(parsed[0].target.package_name).toBe("io.github.usamaawol.goldenakhira");
    expect(parsed[0].target.sha256_cert_fingerprints[0]).toMatch(/^([0-9A-F]{2}:){31}[0-9A-F]{2}$/);
  });

  it("locks pages mode to 100dvh viewport, never hides overflow text, and supports RTL navigation", async () => {
    render(
      <MemoryRouter initialEntries={["/quran"]}>
        <LanguageProvider>
          <QuranReaderPage />
        </LanguageProvider>
      </MemoryRouter>,
    );

    const viewport = await screen.findByTestId("mushaf-page-viewport");
    expect(viewport).toBeInTheDocument();
    expect(viewport.className).toContain("overflow-y-auto");
    expect(viewport.className).not.toContain("overflow-hidden");
    expect(screen.getByTestId("mushaf-page-nav-bar")).toHaveAttribute("dir", "rtl");
    const lockedRoot = viewport.closest('[class*="h-[100dvh]"]');
    expect(lockedRoot).not.toBeNull();
    expect(lockedRoot?.className).toContain("overflow-hidden");
    expect(screen.getByText(/PAGE 1\/604/i)).toBeInTheDocument();

    // Tapping left edge advances forward (Page 1 -> Page 2)
    fireEvent.click(screen.getByTestId("mushaf-tap-next-left"));
    await waitFor(() => {
      expect(screen.getByText(/PAGE 2\/604/i)).toBeInTheDocument();
    });
    expect(await screen.findByTestId("ayah-2-1")).toBeInTheDocument();

    // Tapping right edge goes backward (Page 2 -> Page 1)
    fireEvent.click(screen.getByTestId("mushaf-tap-prev-right"));
    await waitFor(() => {
      expect(screen.getByText(/PAGE 1\/604/i)).toBeInTheDocument();
    });
  });
});
