import { describe, expect, it, vi, beforeEach } from "vitest";
import {
  AUDIO_CACHE_NAME,
  isQuranTextCached,
  RUNTIME_CACHE_NAME,
  warmQuranOfflineCache,
} from "./offlineQuranService";

describe("offlineQuranService cache compatibility", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it("warms /quran-text.json into active golden-akhira cache instead of legacy ramadan-faith-runtime-v2", async () => {
    const openedCaches: string[] = [];
    const putMock = vi.fn().mockResolvedValue(undefined);

    vi.stubGlobal("caches", {
      keys: vi.fn().mockResolvedValue([AUDIO_CACHE_NAME, "golden-akhira-v6"]),
      open: vi.fn().mockImplementation(async (name: string) => {
        openedCaches.push(name);
        return { put: putMock, match: vi.fn().mockResolvedValue(undefined) };
      }),
    });

    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(new Response('{"surahs":[]}', { status: 200 })),
    );

    const ok = await warmQuranOfflineCache();
    expect(ok).toBe(true);
    expect(openedCaches).toEqual(["golden-akhira-v6"]);
    expect(openedCaches).not.toContain("ramadan-faith-runtime-v2");
    expect(openedCaches).not.toContain(AUDIO_CACHE_NAME);
  });

  it("falls back to golden-akhira-runtime-v4 when no static cache exists yet", async () => {
    const openedCaches: string[] = [];
    vi.stubGlobal("caches", {
      keys: vi.fn().mockResolvedValue([]),
      open: vi.fn().mockImplementation(async (name: string) => {
        openedCaches.push(name);
        return { put: vi.fn().mockResolvedValue(undefined) };
      }),
    });
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(new Response('{"surahs":[]}', { status: 200 })),
    );

    const ok = await warmQuranOfflineCache();
    expect(ok).toBe(true);
    expect(openedCaches).toEqual([RUNTIME_CACHE_NAME]);
  });

  it("still detects /quran-text.json cached in any existing cache", async () => {
    vi.stubGlobal("caches", {
      keys: vi.fn().mockResolvedValue(["legacy-cache-v1"]),
      open: vi.fn().mockResolvedValue({
        match: vi.fn().mockResolvedValue(new Response("{}")),
      }),
    });

    await expect(isQuranTextCached()).resolves.toBe(true);
  });
});
