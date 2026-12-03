import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  downloadSurahAudio,
  getNetworkSpeedProfile,
  getQuranAudioStorageStats,
  isAyahAudioCached,
  removeSurahAudio,
} from "./offlineQuranService";
import { saveBookmark, getBookmarks } from "./quranBookmarkNoteService";

vi.mock("./firebase", () => ({
  db: {},
}));

vi.mock("firebase/firestore", () => ({
  collection: vi.fn(),
  deleteDoc: vi.fn().mockRejectedValue(new Error("offline")),
  doc: vi.fn(),
  getDoc: vi.fn().mockRejectedValue(new Error("offline")),
  getDocs: vi.fn().mockRejectedValue(new Error("offline")),
  query: vi.fn(),
  serverTimestamp: vi.fn(),
  setDoc: vi.fn().mockRejectedValue(new Error("offline")),
  updateDoc: vi.fn().mockRejectedValue(new Error("offline")),
  where: vi.fn(),
}));

const sampleQuran = [
  {
    id: 1,
    verses: [{ id: 1 }, { id: 2 }, { id: 3 }],
  },
];

describe("offlineQuranService", () => {
  const store = new Map<string, Response>();

  beforeEach(() => {
    store.clear();
    window.localStorage.clear();

    const mockCache = {
      match: vi.fn(async (url: string) => store.get(url)),
      put: vi.fn(async (url: string, res: Response) => {
        store.set(url, res);
      }),
      delete: vi.fn(async (url: string) => store.delete(url)),
      keys: vi.fn(async () => Array.from(store.keys()).map((u) => new Request(u))),
    };

    Object.defineProperty(globalThis, "caches", {
      configurable: true,
      value: {
        open: vi.fn(async () => mockCache),
        keys: vi.fn(async () => ["ramadan-faith-audio-v1"]),
      },
    });

    vi.stubGlobal(
      "fetch",
      vi.fn(async () => new Response("mp3-bytes", { status: 200 })),
    );
  });

  it("downloads Surah audio, supports pause/resume without re-fetching cached ayahs, and preserves bookmarks on delete", async () => {
    // Save an offline bookmark with an optional label first
    await saveBookmark("user-1", {
      surahId: 1,
      surahName: "الفاتحة",
      surahTransliteration: "Al-Fatihah",
      ayah: 1,
      textPreview: "بِسْمِ اللَّهِ",
      label: "Daily Wird",
    });

    // Simulate paused download after 1st ayah (with slow 2-stream or concurrent workers, remaining ayahs resume cleanly)
    const controller = new AbortController();
    const pauseResult = await downloadSurahAudio(
      "ar.alafasy",
      1,
      sampleQuran,
      (done) => {
        if (done >= 1) controller.abort();
      },
      controller.signal,
      () => true,
    );
    expect(pauseResult.status).toBe("paused");
    expect(await isAyahAudioCached(1, "ar.alafasy")).toBe(true);
    const cachedAfterPause = (await getQuranAudioStorageStats()).cachedFiles;
    expect(cachedAfterPause).toBeGreaterThanOrEqual(1);
    expect(cachedAfterPause).toBeLessThanOrEqual(3);

    // Resume download: should only fetch uncached remaining ayahs
    const fetchMock = globalThis.fetch as unknown as ReturnType<typeof vi.fn>;
    fetchMock.mockClear();
    const resumeResult = await downloadSurahAudio("ar.alafasy", 1, sampleQuran);
    expect(resumeResult.ok).toBe(true);
    expect(resumeResult.status).toBe("downloaded");
    expect(fetchMock).toHaveBeenCalledTimes(3 - cachedAfterPause);

    const stats = await getQuranAudioStorageStats();
    expect(stats.cachedFiles).toBe(3);

    // Deleting downloaded audio must NOT delete bookmarks
    await removeSurahAudio("ar.alafasy", 1, sampleQuran);
    expect(await isAyahAudioCached(1, "ar.alafasy")).toBe(false);
    const bookmarks = await getBookmarks("user-1");
    expect(bookmarks).toHaveLength(1);
    expect(bookmarks[0].label).toBe("Daily Wird");
  });

  it("falls back to no-cors opaque caching when CDN omits CORS headers", async () => {
    Object.defineProperty(navigator, "onLine", { configurable: true, value: true });
    vi.stubGlobal(
      "fetch",
      vi.fn(async (_url: string, init?: RequestInit) => {
        if (init?.mode === "no-cors") {
          return { ok: false, status: 0, type: "opaque", clone() { return this; } } as unknown as Response;
        }
        throw new TypeError("Failed to fetch (CORS)");
      }),
    );

    const res = await downloadSurahAudio("ar.alafasy", 1, sampleQuran);
    expect(res.ok).toBe(true);
    expect(res.status).toBe("downloaded");
    expect(await isAyahAudioCached(1, "ar.alafasy")).toBe(true);
  });

  it("adapts download concurrency based on internet speed", () => {
    const nav = navigator as Navigator & { connection?: { effectiveType?: string; downlink?: number; saveData?: boolean } };
    const prevConnection = nav.connection;
    try {
      Object.defineProperty(nav, "connection", {
        configurable: true,
        value: { effectiveType: "2g", downlink: 0.4, saveData: false },
      });
      expect(getNetworkSpeedProfile()).toMatchObject({ tier: "slow", concurrency: 2, surahConcurrency: 1 });

      Object.defineProperty(nav, "connection", {
        configurable: true,
        value: { effectiveType: "3g", downlink: 1.5, saveData: false },
      });
      expect(getNetworkSpeedProfile()).toMatchObject({ tier: "medium", concurrency: 4, surahConcurrency: 2 });

      Object.defineProperty(nav, "connection", {
        configurable: true,
        value: { effectiveType: "4g", downlink: 12, saveData: false },
      });
      expect(getNetworkSpeedProfile()).toMatchObject({ tier: "fast", concurrency: 10, surahConcurrency: 4 });
    } finally {
      Object.defineProperty(nav, "connection", {
        configurable: true,
        value: prevConnection,
      });
    }
  });
});
