import { describe, expect, it, vi, beforeEach, afterEach } from "vitest";
import { render, screen, act, renderHook } from "@testing-library/react";
import fs from "node:fs";
import path from "node:path";
import { useQuranAudio, type AudioAyah } from "@/hooks/useQuranAudio";
import QuranBottomControls from "@/components/QuranBottomControls";

vi.mock("@/contexts/langContext", () => ({
  useLang: () => ({
    lang: "en",
    t: {
      selectReciter: "Select Reciter",
      playAudio: "Play",
      pauseAudio: "Pause",
      previousAyah: "Previous ayah",
      nextAyah: "Next ayah",
      repeatOff: "Repeat",
    },
  }),
}));

const SAMPLE_PLAYLIST: AudioAyah[] = [
  {
    surahId: 1,
    ayah: 1,
    text: "بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ",
    surahName: "الفاتحة",
    transliteration: "Al-Fatihah",
    globalNumber: 1,
  },
  {
    surahId: 1,
    ayah: 2,
    text: "الْحَمْدُ لِلَّهِ رَبِّ الْعَالَمِينَ",
    surahName: "الفاتحة",
    transliteration: "Al-Fatihah",
    globalNumber: 2,
  },
];

describe("PWA manifest, icons & Quran audio regressions", () => {
  const originalAudio = globalThis.Audio;

  beforeEach(() => {
    localStorage.clear();
  });

  afterEach(() => {
    globalThis.Audio = originalAudio;
    vi.restoreAllMocks();
  });

  it("manifest.json has valid id, Golden Ahkira name, and existing PNG/maskable icons ordered first", () => {
    const manifestPath = path.resolve(process.cwd(), "public/manifest.json");
    const manifest = JSON.parse(fs.readFileSync(manifestPath, "utf-8")) as {
      id?: string;
      name: string;
      short_name: string;
      icons: Array<{ src: string; sizes?: string; purpose?: string; type?: string }>;
    };

    expect(manifest.id).toBe("/");
    expect(manifest.name).toBe("Golden Ahkira");
    expect(manifest.short_name).toBe("Golden Ahkira");
    expect(manifest.icons[0]).toMatchObject({ src: "/icon-192.png", sizes: "192x192", purpose: "any" });
    expect(manifest.icons[1]).toMatchObject({ src: "/icon-512.png", sizes: "512x512", purpose: "any" });
    expect(manifest.icons[2]).toMatchObject({ src: "/icon-maskable-512.png", sizes: "512x512", purpose: "maskable" });

    for (const icon of manifest.icons) {
      const filePath = path.resolve(process.cwd(), "public", icon.src.replace(/^\//, ""));
      expect(fs.existsSync(filePath)).toBe(true);
    }
  });

  it("useQuranAudio assigns canonical MP3 URL synchronously, calls play() immediately, and ignores AbortError", async () => {
    let playImpl = vi.fn().mockResolvedValue(undefined);
    const createdAudios: Array<{ src: string; paused: boolean; load: ReturnType<typeof vi.fn>; play: ReturnType<typeof vi.fn> }> = [];

    class MockAudio {
      src = "";
      preload = "";
      paused = true;
      currentTime = 0;
      duration = 4;
      readyState = 4;
      listeners = new Map<string, Set<EventListener>>();
      load = vi.fn();
      pause = vi.fn(() => { this.paused = true; });
      play = vi.fn(() => {
        this.paused = false;
        return playImpl();
      });
      setAttribute = vi.fn();
      addEventListener = (type: string, fn: EventListener) => {
        if (!this.listeners.has(type)) this.listeners.set(type, new Set());
        this.listeners.get(type)!.add(fn);
      };
      removeEventListener = (type: string, fn: EventListener) => {
        this.listeners.get(type)?.delete(fn);
      };
      constructor() {
        createdAudios.push(this);
      }
    }

    globalThis.Audio = MockAudio as unknown as typeof Audio;

    const { result } = renderHook(() => useQuranAudio(SAMPLE_PLAYLIST));

    await act(async () => {
      result.current.playAyah(1, 1, true);
    });

    expect(createdAudios[0].src).toBe("https://cdn.islamic.network/quran/audio/128/ar.alafasy/1.mp3");
    expect(createdAudios[0].play).toHaveBeenCalledTimes(1);
    expect(result.current.error).toBeNull();

    // Switching reciter updates audio.src cleanly
    act(() => {
      result.current.setReciter("ar.husary");
    });
    expect(result.current.reciterId).toBe("ar.husary");
    expect(createdAudios[0].src).toBe("https://cdn.islamic.network/quran/audio/128/ar.husary/1.mp3");

    // AbortError does not flash playback-error
    const abortErr = new DOMException("aborted", "AbortError");
    playImpl = vi.fn().mockRejectedValue(abortErr);
    await act(async () => {
      result.current.playAyah(1, 2, true);
    });
    expect(result.current.error).toBeNull();

    // NotAllowedError surfaces autoplay-blocked
    const notAllowed = new DOMException("blocked", "NotAllowedError");
    playImpl = vi.fn().mockRejectedValue(notAllowed);
    await act(async () => {
      result.current.playAyah(1, 1, true);
    });
    expect(result.current.error).toBe("autoplay-blocked");
  });

  it("QuranBottomControls displays clear playback error state", () => {
    render(
      <QuranBottomControls
        audio={{
          currentAyah: SAMPLE_PLAYLIST[0],
          isPlaying: false,
          isLoading: false,
          currentTime: 0,
          duration: 0,
          repeatMode: "off",
          reciterId: "ar.alafasy",
          error: "playback-error",
          currentIndex: 0,
          togglePlay: vi.fn(),
          nextAyah: vi.fn(),
          prevAyah: vi.fn(),
          seek: vi.fn(),
          cycleRepeatMode: vi.fn(),
          setReciter: vi.fn(),
        }}
        currentPage={1}
        onOpenSidebar={vi.fn()}
        onPrevPage={vi.fn()}
        onNextPage={vi.fn()}
      />,
    );

    expect(screen.getByRole("alert")).toHaveTextContent(/Audio unavailable/i);
  });
});
