export interface QuranLastRead {
  page: number;
  surahId: number;
  ayah: number;
  surahName: string;
  transliteration: string;
  updatedAt: string;
}

const LAST_READ_KEY_PREFIX = "golden-akhira-quran-last-read:";

export function loadLastReadPosition(userId?: string | null): QuranLastRead | null {
  if (typeof window === "undefined" || !window.localStorage) return null;
  try {
    const raw = window.localStorage.getItem(`${LAST_READ_KEY_PREFIX}${userId || "guest"}`);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<QuranLastRead>;
    if (
      typeof parsed.page !== "number" ||
      parsed.page < 1 ||
      parsed.page > 604 ||
      typeof parsed.surahId !== "number" ||
      typeof parsed.ayah !== "number"
    ) {
      return null;
    }
    return {
      page: parsed.page,
      surahId: parsed.surahId,
      ayah: parsed.ayah,
      surahName: typeof parsed.surahName === "string" ? parsed.surahName : "",
      transliteration: typeof parsed.transliteration === "string" ? parsed.transliteration : "",
      updatedAt: typeof parsed.updatedAt === "string" ? parsed.updatedAt : new Date().toISOString(),
    };
  } catch {
    return null;
  }
}

export function saveLastReadPosition(
  userId: string | null | undefined,
  pos: QuranLastRead,
): void {
  if (typeof window === "undefined" || !window.localStorage) return;
  try {
    window.localStorage.setItem(`${LAST_READ_KEY_PREFIX}${userId || "guest"}`, JSON.stringify(pos));
  } catch {
    // Ignore storage quota errors
  }
}
