import { getAyahAudioUrl } from "@/hooks/useQuranAudio";
import {
  deleteAudioDownloadRecord,
  saveAudioDownloadRecord,
  type AudioDownloadStatus,
} from "@/lib/quranOfflineDb";

export const QURAN_TEXT_CACHE_KEY = "/quran-text.json";
export const AUDIO_CACHE_NAME = "ramadan-faith-audio-v1";
export const RUNTIME_CACHE_NAME = "golden-akhira-runtime-v4";
export const STATIC_CACHE_PREFIX = "golden-akhira-v";

export interface OfflineAudioScope {
  reciterId: string;
  surahId: number;
  fromAyah: number;
  toAyah: number;
}

function audioScopeKey(scope: OfflineAudioScope) {
  return `${scope.reciterId}:${scope.surahId}:${scope.fromAyah}-${scope.toAyah}`;
}

function audioStorageKey() {
  return "quran-offline-audio-scopes-v1";
}

export function getSavedAudioScopes(): OfflineAudioScope[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(audioStorageKey());
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveAudioScopes(scopes: OfflineAudioScope[]) {
  localStorage.setItem(audioStorageKey(), JSON.stringify(scopes));
}

export function isAudioScopeSaved(scope: OfflineAudioScope) {
  const key = audioScopeKey(scope);
  return getSavedAudioScopes().some((s) => audioScopeKey(s) === key);
}

export function markAudioScopeSaved(scope: OfflineAudioScope) {
  const scopes = getSavedAudioScopes();
  const key = audioScopeKey(scope);
  if (!scopes.some((s) => audioScopeKey(s) === key)) {
    scopes.push(scope);
    saveAudioScopes(scopes);
  }
}

export function unmarkAudioScopeSaved(scope: OfflineAudioScope) {
  const key = audioScopeKey(scope);
  saveAudioScopes(getSavedAudioScopes().filter((s) => audioScopeKey(s) !== key));
}

export async function isQuranTextCached(): Promise<boolean> {
  if (typeof caches === "undefined") return false;
  try {
    const keys = await caches.keys();
    for (const key of keys) {
      const cache = await caches.open(key);
      const match = await cache.match(QURAN_TEXT_CACHE_KEY, { ignoreSearch: true });
      if (match) return true;
    }
    const res = await fetch(QURAN_TEXT_CACHE_KEY, { cache: "force-cache" });
    return res.ok;
  } catch {
    return false;
  }
}

export async function warmQuranOfflineCache(): Promise<boolean> {
  try {
    const res = await fetch(QURAN_TEXT_CACHE_KEY, { cache: "reload" });
    if (!res.ok) return false;
    if (typeof caches !== "undefined") {
      const cacheNames = await caches.keys();
      const target =
        cacheNames.find((n) => n.startsWith(STATIC_CACHE_PREFIX)) ||
        cacheNames.find((n) => n.startsWith("golden-akhira-runtime")) ||
        RUNTIME_CACHE_NAME;
      const cache = await caches.open(target);
      await cache.put(QURAN_TEXT_CACHE_KEY, res.clone());
    }
    return true;
  } catch {
    return false;
  }
}

export async function getStorageEstimate() {
  if (typeof navigator === "undefined" || !navigator.storage?.estimate) return null;
  try {
    return await navigator.storage.estimate();
  } catch {
    return null;
  }
}

export async function hasEnoughStorage(requiredBytes: number): Promise<boolean> {
  const estimate = await getStorageEstimate();
  if (!estimate || typeof estimate.quota !== "number" || typeof estimate.usage !== "number") return true;
  return estimate.quota - estimate.usage > requiredBytes + 1024 * 1024; // keep 1MB buffer
}

function getGlobalAyahNumberMap(quranData: { id: number; verses: { id: number }[] }[]) {
  const map = new Map<string, number>();
  let count = 0;
  for (const surah of quranData) {
    for (const verse of surah.verses) {
      count += 1;
      map.set(`${surah.id}:${verse.id}`, count);
    }
  }
  return map;
}

export interface NetworkSpeedProfile {
  tier: "slow" | "medium" | "fast";
  concurrency: number;
  surahConcurrency: number;
  downlinkMbps: number | null;
  effectiveType: string | null;
}

interface NetworkInformationLike {
  effectiveType?: string;
  downlink?: number;
  saveData?: boolean;
}

let lastMeasuredMsPerFile: number | null = null;

export function getNetworkSpeedProfile(): NetworkSpeedProfile {
  const nav = typeof navigator !== "undefined" ? (navigator as Navigator & { connection?: NetworkInformationLike }) : undefined;
  const conn = nav?.connection;
  const effectiveType = conn?.effectiveType ?? null;
  const downlinkMbps = typeof conn?.downlink === "number" && Number.isFinite(conn.downlink) ? conn.downlink : null;
  const saveData = Boolean(conn?.saveData);

  if (saveData || effectiveType === "slow-2g" || effectiveType === "2g" || (downlinkMbps !== null && downlinkMbps < 0.7)) {
    return { tier: "slow", concurrency: 2, surahConcurrency: 1, downlinkMbps, effectiveType };
  }

  if (effectiveType === "3g" || (downlinkMbps !== null && downlinkMbps < 2.5)) {
    return { tier: "medium", concurrency: 4, surahConcurrency: 2, downlinkMbps, effectiveType };
  }

  // Fast 4G / Wi-Fi / broadband: scale up to 10 concurrent ayah downloads, or 6–8 by default
  let concurrency = downlinkMbps !== null && downlinkMbps >= 8 ? 10 : 6;
  if (lastMeasuredMsPerFile !== null) {
    if (lastMeasuredMsPerFile < 180) concurrency = Math.max(concurrency, 10);
    else if (lastMeasuredMsPerFile < 400) concurrency = Math.max(concurrency, 8);
    else if (lastMeasuredMsPerFile > 1400) concurrency = 4;
  }

  return {
    tier: "fast",
    concurrency,
    surahConcurrency: concurrency >= 8 ? 4 : 3,
    downlinkMbps,
    effectiveType,
  };
}

export function getAdaptiveDownloadConcurrency(): number {
  return getNetworkSpeedProfile().concurrency;
}

export async function downloadAudioScope(
  scope: OfflineAudioScope,
  quranData: { id: number; verses: { id: number }[] }[],
  onProgress?: (done: number, total: number) => void,
  signal?: AbortSignal,
): Promise<{ ok: boolean; downloaded: number; total: number; error?: string }> {
  if (typeof caches === "undefined") return { ok: false, downloaded: 0, total: 0, error: "cache-unavailable" };
  const globalMap = getGlobalAyahNumberMap(quranData);
  const urls: string[] = [];
  for (let ayah = scope.fromAyah; ayah <= scope.toAyah; ayah++) {
    const global = globalMap.get(`${scope.surahId}:${ayah}`);
    if (global) urls.push(getAyahAudioUrl(global, scope.reciterId));
  }
  const total = urls.length;
  if (total === 0) return { ok: false, downloaded: 0, total: 0, error: "no-ayahs" };

  const approxBytes = total * 35 * 1024; // rough estimate for 128kbps short ayah files
  const enough = await hasEnoughStorage(approxBytes);
  if (!enough) return { ok: false, downloaded: 0, total, error: "storage-low" };

  const cache = await caches.open(AUDIO_CACHE_NAME);
  const workerCount = Math.min(total, getAdaptiveDownloadConcurrency());
  const poolController = new AbortController();
  const onParentAbort = () => poolController.abort();
  if (signal) {
    if (signal.aborted) return { ok: false, downloaded: 0, total, error: "cancelled" };
    signal.addEventListener("abort", onParentAbort, { once: true });
  }

  let downloaded = 0;
  let nextIndex = 0;
  let failureError: string | null = null;

  const worker = async () => {
    while (!poolController.signal.aborted && !failureError) {
      const idx = nextIndex++;
      if (idx >= urls.length) break;
      const url = urls[idx];
      try {
        const existing = await cache.match(url);
        if (!existing) {
          const startedAt = Date.now();
          let res: Response;
          try {
            res = await fetch(url, { signal: poolController.signal });
          } catch (corsErr) {
            if (poolController.signal.aborted) throw corsErr;
            if (typeof navigator !== "undefined" && !navigator.onLine) throw corsErr;
            // Some audio CDNs omit Access-Control-Allow-Origin; no-cors opaque responses
            // can still be cached in Cache Storage and served by the Service Worker to <audio>.
            res = await fetch(url, { mode: "no-cors", signal: poolController.signal });
          }
          if (!res.ok && res.type !== "opaque") throw new Error(`HTTP ${res.status}`);
          if (poolController.signal.aborted) return;
          await cache.put(url, res.clone());
          const elapsed = Date.now() - startedAt;
          lastMeasuredMsPerFile = lastMeasuredMsPerFile === null ? elapsed : lastMeasuredMsPerFile * 0.7 + elapsed * 0.3;
        }
        downloaded += 1;
        onProgress?.(downloaded, total);
      } catch (error: unknown) {
        const isAbort = typeof error === "object" && error !== null && "name" in error && error.name === "AbortError";
        if (signal?.aborted || poolController.signal.aborted || isAbort) {
          if (!failureError) failureError = "cancelled";
          return;
        }
        failureError = "download-failed";
        poolController.abort();
        return;
      }
    }
  };

  try {
    await Promise.all(Array.from({ length: workerCount }, () => worker()));
  } finally {
    signal?.removeEventListener("abort", onParentAbort);
  }

  if (signal?.aborted || failureError === "cancelled") {
    return { ok: false, downloaded, total, error: "cancelled" };
  }
  if (failureError) {
    return { ok: false, downloaded, total, error: failureError };
  }

  markAudioScopeSaved(scope);
  return { ok: true, downloaded, total };
}

export async function removeAudioScope(
  scope: OfflineAudioScope,
  quranData: { id: number; verses: { id: number }[] }[],
): Promise<void> {
  if (typeof caches === "undefined") return;
  const globalMap = getGlobalAyahNumberMap(quranData);
  const cache = await caches.open(AUDIO_CACHE_NAME);
  for (let ayah = scope.fromAyah; ayah <= scope.toAyah; ayah++) {
    const global = globalMap.get(`${scope.surahId}:${ayah}`);
    if (!global) continue;
    await cache.delete(getAyahAudioUrl(global, scope.reciterId));
  }
  unmarkAudioScopeSaved(scope);
}

export async function isAudioScopeCached(
  scope: OfflineAudioScope,
  quranData: { id: number; verses: { id: number }[] }[],
): Promise<boolean> {
  if (typeof caches === "undefined") return false;
  try {
    const globalMap = getGlobalAyahNumberMap(quranData);
    const cache = await caches.open(AUDIO_CACHE_NAME);
    for (let ayah = scope.fromAyah; ayah <= scope.toAyah; ayah++) {
      const global = globalMap.get(`${scope.surahId}:${ayah}`);
      if (!global) return false;
      const match = await cache.match(getAyahAudioUrl(global, scope.reciterId));
      if (!match) return false;
    }
    return true;
  } catch {
    return false;
  }
}

export async function requestPersistentStorage(): Promise<boolean | null> {
  if (typeof navigator === "undefined" || !navigator.storage?.persist) return null;
  try {
    return await navigator.storage.persist();
  } catch {
    return null;
  }
}

export async function getQuranAudioStorageStats(): Promise<{ cachedFiles: number; estimatedBytes: number }> {
  if (typeof caches === "undefined") return { cachedFiles: 0, estimatedBytes: 0 };
  try {
    const cache = await caches.open(AUDIO_CACHE_NAME);
    const keys = await cache.keys();
    return {
      cachedFiles: keys.length,
      estimatedBytes: keys.length * 38 * 1024,
    };
  } catch {
    return { cachedFiles: 0, estimatedBytes: 0 };
  }
}

export async function isAyahAudioCached(globalNumber: number, reciterId: string): Promise<boolean> {
  if (typeof caches === "undefined") return false;
  try {
    const cache = await caches.open(AUDIO_CACHE_NAME);
    const match = await cache.match(getAyahAudioUrl(globalNumber, reciterId));
    return Boolean(match);
  } catch {
    return false;
  }
}

export async function downloadSurahAudio(
  reciterId: string,
  surahId: number,
  quranData: { id: number; verses: { id: number }[] }[],
  onProgress?: (done: number, total: number, status: AudioDownloadStatus) => void,
  signal?: AbortSignal,
  pauseMode?: () => boolean,
): Promise<{ ok: boolean; downloaded: number; total: number; status: AudioDownloadStatus; error?: string }> {
  const surah = quranData.find((s) => s.id === surahId);
  const total = surah?.verses.length ?? 0;
  if (!surah || total === 0) {
    return { ok: false, downloaded: 0, total: 0, status: "failed", error: "surah-not-found" };
  }

  await saveAudioDownloadRecord({
    id: `${reciterId}:${surahId}`,
    reciterId,
    surahId,
    status: "downloading",
    downloadedAyahs: 0,
    totalAyahs: total,
    bytesEstimated: total * 38 * 1024,
    updatedAt: new Date().toISOString(),
  });
  onProgress?.(0, total, "downloading");

  const result = await downloadAudioScope(
    { reciterId, surahId, fromAyah: 1, toAyah: total },
    quranData,
    (done, t) => {
      onProgress?.(done, t, "downloading");
    },
    signal,
  );

  const finalStatus: AudioDownloadStatus = result.ok
    ? "downloaded"
    : result.error === "cancelled"
      ? (pauseMode?.() ? "paused" : "not_downloaded")
      : "failed";

  if (finalStatus === "not_downloaded") {
    await deleteAudioDownloadRecord(reciterId, surahId);
  } else {
    await saveAudioDownloadRecord({
      id: `${reciterId}:${surahId}`,
      reciterId,
      surahId,
      status: finalStatus,
      downloadedAyahs: result.downloaded,
      totalAyahs: total,
      bytesEstimated: result.downloaded * 38 * 1024,
      updatedAt: new Date().toISOString(),
      error: result.error,
    });
  }
  onProgress?.(result.downloaded, total, finalStatus);

  return { ...result, status: finalStatus };
}

export async function removeSurahAudio(
  reciterId: string,
  surahId: number,
  quranData: { id: number; verses: { id: number }[] }[],
): Promise<void> {
  const surah = quranData.find((s) => s.id === surahId);
  const total = surah?.verses.length ?? 0;
  if (total > 0) {
    await removeAudioScope({ reciterId, surahId, fromAyah: 1, toAyah: total }, quranData);
  }
  await deleteAudioDownloadRecord(reciterId, surahId);
}

export async function downloadFullQuranAudio(
  reciterId: string,
  quranData: { id: number; verses: { id: number }[] }[],
  onProgress?: (surahIndex: number, totalSurahs: number, currentSurahId: number) => void,
  signal?: AbortSignal,
  pauseMode?: () => boolean,
): Promise<{ ok: boolean; completedSurahs: number; totalSurahs: number; error?: string }> {
  const totalSurahs = quranData.length;
  if (totalSurahs === 0) return { ok: true, completedSurahs: 0, totalSurahs: 0 };

  const { surahConcurrency } = getNetworkSpeedProfile();
  const workerCount = Math.min(totalSurahs, surahConcurrency);
  const poolController = new AbortController();
  const onParentAbort = () => poolController.abort();
  if (signal) {
    if (signal.aborted) return { ok: false, completedSurahs: 0, totalSurahs, error: "cancelled" };
    signal.addEventListener("abort", onParentAbort, { once: true });
  }

  let completedSurahs = 0;
  let nextIdx = 0;
  let failureError: string | undefined;

  const worker = async () => {
    while (!poolController.signal.aborted && !failureError) {
      const idx = nextIdx++;
      if (idx >= totalSurahs) break;
      const surah = quranData[idx];
      onProgress?.(completedSurahs, totalSurahs, surah.id);
      const res = await downloadSurahAudio(reciterId, surah.id, quranData, undefined, poolController.signal, pauseMode);
      if (!res.ok) {
        failureError = res.error ?? "download-failed";
        poolController.abort();
        return;
      }
      completedSurahs += 1;
      onProgress?.(completedSurahs, totalSurahs, surah.id);
    }
  };

  try {
    await Promise.all(Array.from({ length: workerCount }, () => worker()));
  } finally {
    signal?.removeEventListener("abort", onParentAbort);
  }

  if (signal?.aborted || failureError === "cancelled") {
    return { ok: false, completedSurahs, totalSurahs, error: "cancelled" };
  }
  if (failureError) {
    return { ok: false, completedSurahs, totalSurahs, error: failureError };
  }
  return { ok: true, completedSurahs, totalSurahs };
}
