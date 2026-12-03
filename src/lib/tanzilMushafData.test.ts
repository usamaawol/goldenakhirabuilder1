import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import {
  getHizbInfo,
  getHizbStartPage,
  getJuzForPage,
  getJuzStartPage,
  getPageContent,
  getPageForAyah,
  getSurahStartPage,
  HIZB_DATA,
  JUZ_DATA,
  normalizeArabicForSearch,
  PAGE_DATA,
} from "./tanzilMushafData";

interface QuranSurah {
  id: number;
  name: string;
  transliteration: string;
  total_verses: number;
  verses: { id: number; text: string }[];
}

const quranData: QuranSurah[] = JSON.parse(
  readFileSync(resolve(process.cwd(), "public/quran-text.json"), "utf8"),
);

describe("Madinah Mushaf mapping integrity", () => {
  it("contains all 114 surahs and 6236 ayahs across 604 pages without gaps or duplicates", () => {
    expect(quranData).toHaveLength(114);
    expect(PAGE_DATA).toHaveLength(604);

    let totalVerses = 0;
    for (let page = 1; page <= 604; page++) {
      const verses = getPageContent(page, quranData);
      expect(verses.length).toBeGreaterThan(0);
      totalVerses += verses.length;
    }
    expect(totalVerses).toBe(6236);
  });

  it("maps every surah (including mid-page surahs like 113 & 114) to the exact page containing ayah 1", () => {
    for (let surahId = 1; surahId <= 114; surahId++) {
      const startPage = getSurahStartPage(surahId);
      const versesOnPage = getPageContent(startPage, quranData);
      expect(
        versesOnPage.some((v) => v.surahId === surahId && v.ayah === 1),
      ).toBe(true);
      expect(getPageForAyah(surahId, 1)).toBe(startPage);
    }
  });

  it("maps every Juz (1-30) to the exact page containing its starting ayah", () => {
    for (let juz = 1; juz <= 30; juz++) {
      const [surah, ayah] = JUZ_DATA[juz - 1];
      const page = getJuzStartPage(juz);
      const versesOnPage = getPageContent(page, quranData);
      expect(
        versesOnPage.some((v) => v.surahId === surah && v.ayah === ayah),
      ).toBe(true);
      expect(getJuzForPage(page)).toBe(juz);
    }

    // Explicitly verify Juz 11 boundaries (pages 201-221, 9:93 to 11:5; Juz 12 starts at 222 with 11:6)
    expect(getJuzStartPage(11)).toBe(201);
    expect(getJuzForPage(201)).toBe(11);
    expect(getJuzForPage(221)).toBe(11);
    expect(getJuzStartPage(12)).toBe(222);
    expect(getJuzForPage(222)).toBe(12);
  });

  it("maps all 60 Ahzab to their exact Madinah Mushaf pages and starting ayahs", () => {
    expect(HIZB_DATA).toHaveLength(60);
    for (let hizb = 1; hizb <= 60; hizb++) {
      const info = getHizbInfo(hizb);
      const [surah, ayah] = HIZB_DATA[hizb - 1];
      const versesOnPage = getPageContent(info.page, quranData);
      expect(
        versesOnPage.some((v) => v.surahId === surah && v.ayah === ayah),
      ).toBe(true);
      expect(getHizbStartPage(hizb * 4 - 3)).toBe(info.page);
    }
    // Hizb 21 starts Juz 11 at 9:93 on page 201
    expect(getHizbInfo(21)).toMatchObject({ hizb: 21, surah: 9, ayah: 93, page: 201, juz: 11 });
  });

  it("normalizes Uthmani Arabic text for accurate diacritic-insensitive search", () => {
    expect(normalizeArabicForSearch("ٱلۡحَمۡدُ لِلَّهِ رَبِّ ٱلۡعَٰلَمِينَ")).toBe("الحمد لله رب العلمين");
    expect(normalizeArabicForSearch("سورة البقرة")).toBe("سوره البقره");
  });
});
