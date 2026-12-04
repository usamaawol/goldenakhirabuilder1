import { useCallback, useEffect, useMemo, useRef, useState } from "react";

const AUDIO_CACHE_NAME = "ramadan-faith-audio-v1";

export interface AudioAyah {
  surahId: number;
  ayah: number;
  text: string;
  surahName: string;
  transliteration: string;
  globalNumber: number;
}

export type RepeatMode = "off" | "ayah" | "page";

export interface QuranReciter {
  id: string;
  name: string;
  nameAr: string;
  audioBaseUrl: string;
}

export const QURAN_RECITERS: QuranReciter[] = [
  {
    id: "ar.alafasy",
    name: "Mishary Rashid Alafasy",
    nameAr: "مشاري راشد العفاسي",
    audioBaseUrl: "https://cdn.islamic.network/quran/audio/128/ar.alafasy",
  },
  {
    id: "ar.husary",
    name: "Mahmoud Khalil Al-Husary",
    nameAr: "محمود خليل الحصري",
    audioBaseUrl: "https://cdn.islamic.network/quran/audio/128/ar.husary",
  },
  {
    id: "ar.minshawi",
    name: "Mohamed Siddiq Al-Minshawi",
    nameAr: "محمد صديق المنشاوي",
    audioBaseUrl: "https://cdn.islamic.network/quran/audio/128/ar.minshawi",
  },
  {
    id: "ar.mahermuaiqly",
    name: "Maher Al-Muaiqly",
    nameAr: "ماهر المعيقلي",
    audioBaseUrl: "https://cdn.islamic.network/quran/audio/128/ar.mahermuaiqly",
  },
  {
    id: "ar.hudhaify",
    name: "Ali Al-Hudhaify",
    nameAr: "علي الحذيفي",
    audioBaseUrl: "https://cdn.islamic.network/quran/audio/128/ar.hudhaify",
  },
  {
    id: "ar.shaatree",
    name: "Abu Bakr Ash-Shaatree",
    nameAr: "أبو بكر الشاطري",
    audioBaseUrl: "https://cdn.islamic.network/quran/audio/128/ar.shaatree",
  },
];

export const DEFAULT_RECITER_ID = "ar.alafasy";
const RECITER_STORAGE_KEY = "quran-reciter-id";

export function getReciterById(reciterId: string) {
  return QURAN_RECITERS.find((reciter) => reciter.id === reciterId) ?? QURAN_RECITERS[0];
}

export function getAyahAudioUrl(globalNumber: number, reciterId: string = DEFAULT_RECITER_ID) {
  const reciter = getReciterById(reciterId);
  return `${reciter.audioBaseUrl}/${globalNumber}.mp3`;
}

export interface UseQuranAudioOptions {
  onPlaylistEnd?: () => boolean | void;
  initialRepeatMode?: RepeatMode;
}

export function useQuranAudio(playlist: AudioAyah[], options?: UseQuranAudioOptions) {
  const onPlaylistEndRef = useRef(options?.onPlaylistEnd);
  onPlaylistEndRef.current = options?.onPlaylistEnd;
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const shouldPlayRef = useRef(false);
  const pendingSeekRef = useRef<number | null>(null);
  const currentSourceUrlRef = useRef<string>("");
  const activeBlobUrlRef = useRef<string | null>(null);
  const playRequestIdRef = useRef(0);
  const retryCountRef = useRef(0);
  const retryTimerRef = useRef<number | null>(null);
  const prefetchAudioRef = useRef<HTMLAudioElement | null>(null);
  const nextAyahUrlRef = useRef<string | null>(null);
  const [reciterId, setReciterIdState] = useState<string>(() => {
    if (typeof window === "undefined") return DEFAULT_RECITER_ID;
    const saved = localStorage.getItem(RECITER_STORAGE_KEY);
    return saved && QURAN_RECITERS.some((r) => r.id === saved) ? saved : DEFAULT_RECITER_ID;
  });
  const [currentIndex, setCurrentIndex] = useState<number>(-1);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [repeatMode, setRepeatMode] = useState<RepeatMode>(options?.initialRepeatMode ?? "off");
  const [error, setError] = useState<string | null>(null);

  const reciter = useMemo(() => getReciterById(reciterId), [reciterId]);
  const currentAyah = currentIndex >= 0 ? playlist[currentIndex] ?? null : null;

  const indexByKey = useMemo(() => {
    const map = new Map<string, number>();
    playlist.forEach((ayah, index) => {
      map.set(`${ayah.surahId}:${ayah.ayah}`, index);
    });
    return map;
  }, [playlist]);

  useEffect(() => {
    localStorage.setItem(RECITER_STORAGE_KEY, reciter.id);
  }, [reciter.id]);

  useEffect(() => {
    if (currentIndex < 0) return;
    const current = playlist[currentIndex];
    if (current) return;

    const audio = audioRef.current;
    const src = audio?.src ?? "";
    const match = src.match(/\/(\d+)\.mp3(?:\?|$)/);
    const globalNumber = match ? Number(match[1]) : NaN;
    if (Number.isFinite(globalNumber)) {
      const idx = playlist.findIndex((a) => a.globalNumber === globalNumber);
      if (idx >= 0) {
        setCurrentIndex(idx);
        return;
      }
    }

    setCurrentIndex(-1);
  }, [currentIndex, playlist]);

  useEffect(() => {
    const audio = new Audio();
    audio.preload = "auto";
    audio.setAttribute("playsinline", "true");
    audioRef.current = audio;

    const onTimeUpdate = () => setCurrentTime(audio.currentTime || 0);
    const onDurationChange = () => {
      const nextDuration = Number.isFinite(audio.duration) ? audio.duration : 0;
      setDuration(nextDuration);
    };
    const onLoadedMetadata = () => {
      const nextDuration = Number.isFinite(audio.duration) ? audio.duration : 0;
      setDuration(nextDuration);
      if (pendingSeekRef.current !== null) {
        const seekTo = Math.max(0, Math.min(pendingSeekRef.current, nextDuration || pendingSeekRef.current));
        audio.currentTime = seekTo;
        setCurrentTime(seekTo);
        pendingSeekRef.current = null;
      }
    };
    const onCanPlay = () => {
      setIsLoading(false);
    };
    const onPlaying = () => {
      retryCountRef.current = 0;
      setIsLoading(false);
      setIsPlaying(true);
      setError(null);
      if (nextAyahUrlRef.current && (typeof navigator === "undefined" || navigator.onLine)) {
        try {
          if (!prefetchAudioRef.current) {
            prefetchAudioRef.current = new Audio();
            prefetchAudioRef.current.preload = "auto";
          }
          if (prefetchAudioRef.current.src !== nextAyahUrlRef.current) {
            prefetchAudioRef.current.src = nextAyahUrlRef.current;
            prefetchAudioRef.current.load();
          }
        } catch {
          // Ignore prefetch errors
        }
      }
    };
    const onPause = () => {
      setIsPlaying(false);
      setIsLoading(false);
    };
    const onWaiting = () => {
      if (shouldPlayRef.current) setIsLoading(true);
    };
    const onEnded = () => {
      setIsPlaying(false);
      setCurrentTime(0);
    };
    const onError = () => {
      const canRetry =
        shouldPlayRef.current &&
        retryCountRef.current < 2 &&
        (typeof navigator === "undefined" || navigator.onLine) &&
        Boolean(currentSourceUrlRef.current);
      if (canRetry) {
        const attempt = retryCountRef.current + 1;
        retryCountRef.current = attempt;
        const reqId = playRequestIdRef.current;
        if (retryTimerRef.current !== null) window.clearTimeout(retryTimerRef.current);
        setIsLoading(true);
        retryTimerRef.current = window.setTimeout(() => {
          if (reqId !== playRequestIdRef.current || !shouldPlayRef.current) return;
          audio.load();
          void audio.play().catch(() => {
            if (reqId !== playRequestIdRef.current) return;
            setIsLoading(false);
            setIsPlaying(false);
            shouldPlayRef.current = false;
            setError("playback-error");
          });
        }, 700 * attempt);
        return;
      }
      setIsLoading(false);
      setIsPlaying(false);
      shouldPlayRef.current = false;
      setError("playback-error");
    };

    audio.addEventListener("timeupdate", onTimeUpdate);
    audio.addEventListener("durationchange", onDurationChange);
    audio.addEventListener("loadedmetadata", onLoadedMetadata);
    audio.addEventListener("canplay", onCanPlay);
    audio.addEventListener("playing", onPlaying);
    audio.addEventListener("pause", onPause);
    audio.addEventListener("waiting", onWaiting);
    audio.addEventListener("ended", onEnded);
    audio.addEventListener("error", onError);

    return () => {
      if (retryTimerRef.current !== null) {
        window.clearTimeout(retryTimerRef.current);
        retryTimerRef.current = null;
      }
      if (prefetchAudioRef.current) {
        prefetchAudioRef.current.src = "";
        prefetchAudioRef.current = null;
      }
      audio.pause();
      audio.src = "";
      if (activeBlobUrlRef.current) {
        URL.revokeObjectURL(activeBlobUrlRef.current);
        activeBlobUrlRef.current = null;
      }
      audio.removeEventListener("timeupdate", onTimeUpdate);
      audio.removeEventListener("durationchange", onDurationChange);
      audio.removeEventListener("loadedmetadata", onLoadedMetadata);
      audio.removeEventListener("canplay", onCanPlay);
      audio.removeEventListener("playing", onPlaying);
      audio.removeEventListener("pause", onPause);
      audio.removeEventListener("waiting", onWaiting);
      audio.removeEventListener("ended", onEnded);
      audio.removeEventListener("error", onError);
      audioRef.current = null;
    };
  }, []);

  const playAtIndex = useCallback(async (index: number, autoplay = true) => {
    const audio = audioRef.current;
    if (!audio || index < 0 || index >= playlist.length) return;

    const reqId = ++playRequestIdRef.current;
    retryCountRef.current = 0;
    if (retryTimerRef.current !== null) {
      window.clearTimeout(retryTimerRef.current);
      retryTimerRef.current = null;
    }

    const ayah = playlist[index];
    const nextSrc = getAyahAudioUrl(ayah.globalNumber, reciter.id);
    const nextItem = playlist[index + 1];
    nextAyahUrlRef.current = nextItem ? getAyahAudioUrl(nextItem.globalNumber, reciter.id) : null;
    const srcChanged = currentSourceUrlRef.current !== nextSrc;

    setCurrentIndex(index);
    setError(null);

    if (srcChanged) {
      currentSourceUrlRef.current = nextSrc;
      if (activeBlobUrlRef.current) {
        URL.revokeObjectURL(activeBlobUrlRef.current);
        activeBlobUrlRef.current = null;
      }

      // Check local offline CacheStorage first for instant zero-network startup when downloaded.
      let assignedCachedBlob = false;
      if (typeof caches !== "undefined") {
        try {
          const cache = await caches.open(AUDIO_CACHE_NAME);
          if (reqId !== playRequestIdRef.current) return;
          const cached = await cache.match(nextSrc);
          if (cached && cached.type !== "opaque") {
            const blob = await cached.blob();
            if (reqId !== playRequestIdRef.current) return;
            if (blob.size > 0) {
              const objectUrl = URL.createObjectURL(blob);
              activeBlobUrlRef.current = objectUrl;
              audio.src = objectUrl;
              assignedCachedBlob = true;
            }
          }
        } catch {
          // Fall back to canonical URL below
        }
      }

      if (!assignedCachedBlob) {
        audio.src = nextSrc;
      }
      audio.load();
      setCurrentTime(0);
      setDuration(0);
    }

    shouldPlayRef.current = autoplay;
    if (!autoplay) {
      audio.pause();
      return;
    }

    setIsLoading(true);
    try {
      await audio.play();
    } catch (err: unknown) {
      if (reqId !== playRequestIdRef.current) return;
      const name = typeof err === "object" && err !== null && "name" in err ? String((err as { name?: unknown }).name) : "";
      if (name === "AbortError") {
        return;
      }

      // Fallback to non-opaque CacheStorage blob if not already attempted
      if (typeof caches !== "undefined" && !activeBlobUrlRef.current) {
        try {
          const cache = await caches.open(AUDIO_CACHE_NAME);
          const cached = await cache.match(nextSrc);
          if (reqId !== playRequestIdRef.current) return;
          if (cached && cached.type !== "opaque") {
            const blob = await cached.blob();
            if (reqId !== playRequestIdRef.current) return;
            if (blob.size > 0) {
              const objectUrl = URL.createObjectURL(blob);
              activeBlobUrlRef.current = objectUrl;
              audio.src = objectUrl;
              audio.load();
              await audio.play();
              return;
            }
          }
        } catch {
          // Fall through to error handling
        }
      }

      setIsLoading(false);
      setIsPlaying(false);
      shouldPlayRef.current = false;
      setError(name === "NotAllowedError" ? "autoplay-blocked" : "playback-error");
    }
  }, [playlist, reciter.id]);

  const playAyah = useCallback((surahId: number, ayah: number, autoplay = true) => {
    const index = indexByKey.get(`${surahId}:${ayah}`);
    if (index === undefined) return;
    void playAtIndex(index, autoplay);
  }, [indexByKey, playAtIndex]);

  const togglePlay = useCallback(async () => {
    const audio = audioRef.current;
    if (!audio) return;

    if (!currentAyah) {
      if (playlist.length > 0) void playAtIndex(0, true);
      return;
    }

    if (audio.paused) {
      shouldPlayRef.current = true;
      setError(null);
      setIsLoading(true);
      try {
        await audio.play();
      } catch {
        setIsLoading(false);
        setIsPlaying(false);
        shouldPlayRef.current = false;
        setError("playback-error");
      }
    } else {
      shouldPlayRef.current = false;
      audio.pause();
    }
  }, [currentAyah, playAtIndex, playlist.length]);

  const nextAyah = useCallback((autoplay = shouldPlayRef.current || isPlaying) => {
    if (currentIndex < 0) return;
    if (currentIndex >= playlist.length - 1) {
      shouldPlayRef.current = false;
      audioRef.current?.pause();
      return;
    }
    void playAtIndex(currentIndex + 1, autoplay);
  }, [currentIndex, isPlaying, playAtIndex, playlist.length]);

  const prevAyah = useCallback((autoplay = shouldPlayRef.current || isPlaying) => {
    if (currentIndex < 0) return;
    if (currentIndex <= 0) {
      const audio = audioRef.current;
      if (audio) {
        audio.currentTime = 0;
        setCurrentTime(0);
      }
      return;
    }
    void playAtIndex(currentIndex - 1, autoplay);
  }, [currentIndex, isPlaying, playAtIndex]);

  const seek = useCallback((time: number) => {
    const audio = audioRef.current;
    if (!audio) return;
    const safeDuration = Number.isFinite(audio.duration) ? audio.duration : duration;
    const max = safeDuration > 0 ? safeDuration : Math.max(time, 0);
    const nextTime = Math.max(0, Math.min(time, max));
    if (Number.isFinite(audio.duration) && audio.readyState > 0) {
      audio.currentTime = nextTime;
      setCurrentTime(nextTime);
    } else {
      pendingSeekRef.current = nextTime;
      setCurrentTime(nextTime);
    }
  }, [duration]);

  const cycleRepeatMode = useCallback(() => {
    setRepeatMode((mode) => (mode === "off" ? "ayah" : mode === "ayah" ? "page" : "off"));
  }, []);

  const setReciter = useCallback((nextReciterId: string) => {
    const nextReciter = getReciterById(nextReciterId);
    const audio = audioRef.current;

    setReciterIdState(nextReciter.id);
    setError(null);

    if (!audio || !currentAyah) return;

    const wasPlaying = !audio.paused || shouldPlayRef.current;
    const resumeTime = Number.isFinite(audio.currentTime) && audio.currentTime > 0.25 ? audio.currentTime : 0;
    pendingSeekRef.current = resumeTime > 0 ? resumeTime : null;
    setCurrentTime(resumeTime);
    setDuration(0);

    const nextSrc = getAyahAudioUrl(currentAyah.globalNumber, nextReciter.id);
    if (currentSourceUrlRef.current === nextSrc && audio.src === nextSrc) return;

    currentSourceUrlRef.current = nextSrc;
    if (activeBlobUrlRef.current) {
      URL.revokeObjectURL(activeBlobUrlRef.current);
      activeBlobUrlRef.current = null;
    }
    audio.src = nextSrc;
    audio.load();
    shouldPlayRef.current = wasPlaying;

    if (wasPlaying) {
      setIsLoading(true);
      void audio.play().catch((err: unknown) => {
        const name = typeof err === "object" && err !== null && "name" in err ? String((err as { name?: unknown }).name) : "";
        if (name === "AbortError") return;
        setIsLoading(false);
        setIsPlaying(false);
        shouldPlayRef.current = false;
        setError(name === "NotAllowedError" ? "autoplay-blocked" : "playback-error");
      });
    } else {
      setIsPlaying(false);
    }
  }, [currentAyah, currentTime]);

  const stop = useCallback(() => {
    const audio = audioRef.current;
    shouldPlayRef.current = false;
    if (audio) {
      audio.pause();
      audio.currentTime = 0;
    }
    setCurrentTime(0);
    setIsPlaying(false);
  }, []);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;

    const handleEnded = () => {
      if (repeatMode === "ayah") {
        audio.currentTime = 0;
        void audio.play().catch(() => setError("playback-error"));
        return;
      }

      if (currentIndex >= 0 && currentIndex < playlist.length - 1) {
        void playAtIndex(currentIndex + 1, true);
        return;
      }

      if (repeatMode === "page" && playlist.length > 0) {
        void playAtIndex(0, true);
        return;
      }

      if (onPlaylistEndRef.current?.()) {
        return;
      }

      shouldPlayRef.current = false;
      setIsPlaying(false);
    };

    audio.addEventListener("ended", handleEnded);
    return () => audio.removeEventListener("ended", handleEnded);
  }, [currentIndex, playAtIndex, playlist.length, repeatMode]);

  // Background / lock-screen playback controls via Media Session API
  useEffect(() => {
    if (typeof navigator === "undefined" || !("mediaSession" in navigator)) return;
    const ms = navigator.mediaSession;

    if (currentAyah && typeof MediaMetadata !== "undefined") {
      ms.metadata = new MediaMetadata({
        title: `${currentAyah.surahName} · ${currentAyah.ayah}`,
        artist: reciter.name,
        album: "Golden Ahkira · Al-Qur'an",
        artwork: [
          { src: "/icon-192.png", sizes: "192x192", type: "image/png" },
          { src: "/icon-512.png", sizes: "512x512", type: "image/png" },
        ],
      });
    }
    ms.playbackState = isPlaying ? "playing" : "paused";

    const safeSetHandler = (action: MediaSessionAction, handler: MediaSessionActionHandler | null) => {
      try {
        ms.setActionHandler(action, handler);
      } catch {
        // Ignore unsupported MediaSession actions
      }
    };

    safeSetHandler("play", () => { void togglePlay(); });
    safeSetHandler("pause", () => {
      shouldPlayRef.current = false;
      audioRef.current?.pause();
    });
    safeSetHandler("nexttrack", () => nextAyah(true));
    safeSetHandler("previoustrack", () => prevAyah(true));
    safeSetHandler("seekto", (details) => {
      if (typeof details.seekTime === "number") seek(details.seekTime);
    });

    return () => {
      safeSetHandler("play", null);
      safeSetHandler("pause", null);
      safeSetHandler("nexttrack", null);
      safeSetHandler("previoustrack", null);
      safeSetHandler("seekto", null);
    };
  }, [currentAyah, isPlaying, nextAyah, prevAyah, reciter.name, seek, togglePlay]);

  return {
    currentAyah,
    currentIndex,
    isPlaying,
    isLoading,
    currentTime,
    duration,
    repeatMode,
    error,
    reciterId: reciter.id,
    reciter,
    reciters: QURAN_RECITERS,
    setReciter,
    setError,
    playAyah,
    togglePlay,
    nextAyah,
    prevAyah,
    seek,
    cycleRepeatMode,
    stop,
  };
}
