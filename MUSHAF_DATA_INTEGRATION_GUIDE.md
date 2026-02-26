# Official Madinah Mushaf Data Integration Guide

## CRITICAL: This Must Be Done to Fix Juz Navigation

The current PAGE_DATA array is manually created and inaccurate. You MUST replace it with official verified data.

## Step 1: Obtain Official Madinah Mushaf Data

### Option A: Tanzil.net (RECOMMENDED)
1. Visit: https://tanzil.net/download/
2. Download: "Quran Text (Simple)" with "Madinah Mushaf Page Numbers"
3. Format: Choose JSON or XML
4. This provides: Surah, Ayah, Page number for every verse

### Option B: Quran.com API
1. API Endpoint: `https://api.quran.com/api/v4/verses/by_page/{page_number}`
2. Fetch all 604 pages
3. Extract: page, surah, verse_key, juz_number

### Option C: Islamic Network
1. API: `http://api.alquran.cloud/v1/page/{page_number}/quran-uthmani`
2. Includes: page, surah, ayah, juz

## Step 2: Create the Dataset File

Create a file: `src/lib/mushafDataOfficial.json`

Required structure:
```json
{
  "pages": [
    {
      "page": 1,
      "surah": 1,
      "startAyah": 1,
      "endAyah": 7,
      "juz": 1
    },
    {
      "page": 2,
      "surah": 2,
      "startAyah": 1,
      "endAyah": 5,
      "juz": 1
    },
    ...
    {
      "page": 604,
      "surah": 114,
      "startAyah": 1,
      "endAyah": 6,
      "juz": 30
    }
  ]
}
```

## Step 3: Download Script (Run This)

Save this as `download-mushaf-data.js` and run with Node.js:

```javascript
const fs = require('fs');
const https = require('https');

async function downloadMushafData() {
  const pages = [];
  
  console.log('Downloading official Madinah Mushaf data...');
  
  for (let page = 1; page <= 604; page++) {
    const url = `https://api.quran.com/api/v4/verses/by_page/${page}?words=false&translations=false&audio=false&tafsirs=false`;
    
    try {
      const data = await fetch(url).then(r => r.json());
      const verses = data.verses;
      
      if (verses && verses.length > 0) {
        const firstVerse = verses[0];
        const lastVerse = verses[verses.length - 1];
        
        pages.push({
          page: page,
          surah: firstVerse.chapter_id,
          startAyah: firstVerse.verse_number,
          endAyah: lastVerse.verse_number,
          juz: firstVerse.juz_number
        });
        
        console.log(`Page ${page}/604 - Surah ${firstVerse.chapter_id}:${firstVerse.verse_number}`);
      }
      
      // Rate limiting
      await new Promise(resolve => setTimeout(resolve, 100));
    } catch (error) {
      console.error(`Error on page ${page}:`, error.message);
    }
  }
  
  // Save to file
  fs.writeFileSync(
    'src/lib/mushafDataOfficial.json',
    JSON.stringify({ pages }, null, 2)
  );
  
  console.log('✅ Data saved to src/lib/mushafDataOfficial.json');
  console.log(`Total pages: ${pages.length}`);
}

downloadMushafData();
```

## Step 4: Update mushafPagesCorrect.ts

After obtaining the data, update the file:

```typescript
import mushafData from './mushafDataOfficial.json';

export interface MushafPage {
  page: number;
  surah: number;
  startAyah: number;
  endAyah: number;
  juz: number;
}

// Official Madinah Mushaf 604-page data
const MUSHAF_PAGES: MushafPage[] = mushafData.pages;

// Build PAGE_DATA array from official data
const PAGE_DATA: [number, number][] = MUSHAF_PAGES.map(p => [p.surah, p.startAyah]);

export function getPageContent(
  pageNum: number,
  quranData: { id: number; name: string; transliteration: string; verses: { id: number; text: string }[] }[]
): { surahId: number; surahName: string; transliteration: string; ayah: number; text: string }[] {
  if (pageNum < 1 || pageNum > 604 || !quranData.length) return [];

  const currentPage = MUSHAF_PAGES[pageNum - 1];
  const nextPage = pageNum < 604 ? MUSHAF_PAGES[pageNum] : null;

  const result: { surahId: number; surahName: string; transliteration: string; ayah: number; text: string }[] = [];

  for (const surah of quranData) {
    if (surah.id < currentPage.surah) continue;
    if (nextPage && surah.id > nextPage.surah) break;

    for (const verse of surah.verses) {
      // Include verse if it's on this page
      if (surah.id === currentPage.surah && verse.id < currentPage.startAyah) continue;
      if (surah.id === currentPage.surah && currentPage.endAyah && verse.id > currentPage.endAyah) break;
      if (nextPage && surah.id === nextPage.surah && verse.id >= nextPage.startAyah) break;

      result.push({
        surahId: surah.id,
        surahName: surah.name,
        transliteration: surah.transliteration,
        ayah: verse.id,
        text: verse.text
      });
    }
  }

  return result;
}

export function getSurahStartPage(surahNum: number): number {
  const page = MUSHAF_PAGES.find(p => p.surah === surahNum && p.startAyah === 1);
  return page ? page.page : 1;
}

export function getJuzStartPage(juzNum: number): number {
  const page = MUSHAF_PAGES.find(p => p.juz === juzNum && (
    juzNum === 1 || MUSHAF_PAGES[p.page - 2]?.juz !== juzNum
  ));
  return page ? page.page : 1;
}

export { MUSHAF_PAGES, PAGE_DATA };
```

## Step 5: Verification

After integration, test these critical points:

```bash
# Test in browser console:
import { getJuzStartPage, MUSHAF_PAGES } from './lib/mushafPagesCorrect';

// Juz 12 should be Hud 11:6
const juz12Page = getJuzStartPage(12);
console.log('Juz 12:', MUSHAF_PAGES[juz12Page - 1]); // Should show: {surah: 11, startAyah: 6}

// Juz 13 should be Yusuf 12:53
const juz13Page = getJuzStartPage(13);
console.log('Juz 13:', MUSHAF_PAGES[juz13Page - 1]); // Should show: {surah: 12, startAyah: 53}

// Juz 30 should be An-Naba 78:1
const juz30Page = getJuzStartPage(30);
console.log('Juz 30:', MUSHAF_PAGES[juz30Page - 1]); // Should show: {surah: 78, startAyah: 1}
```

## Step 6: Final Checklist

- [ ] Downloaded official Madinah Mushaf data
- [ ] Created mushafDataOfficial.json with 604 pages
- [ ] Updated mushafPagesCorrect.ts to use official data
- [ ] Verified total pages = 604
- [ ] Tested Juz 12 → Hud 11:6
- [ ] Tested Juz 13 → Yusuf 12:53
- [ ] Tested Juz 16 → Al-Kahf 18:75
- [ ] Tested Juz 23 → Ya-Sin 36:28
- [ ] Tested Juz 30 → An-Naba 78:1
- [ ] All 30 Juz navigation working correctly
- [ ] No API calls at runtime (fully offline)

## IMPORTANT NOTES

1. **Do NOT manually create the data** - Use official sources only
2. **Verify the data** - Check critical Juz points match Madinah Mushaf
3. **No approximations** - Every page must be exact
4. **Offline first** - Data must be bundled with the app
5. **604 pages exactly** - No more, no less

## Status: ⏳ AWAITING DATA INTEGRATION

Once you complete these steps, the Juz navigation will work 100% correctly according to the official Madinah Mushaf.
