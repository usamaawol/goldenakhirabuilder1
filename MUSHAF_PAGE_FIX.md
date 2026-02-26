# CRITICAL: Madinah Mushaf Page Data Issue

## Problem
The current PAGE_DATA array in `src/lib/mushafPages.ts` does NOT match the official Madinah Mushaf 604-page layout.

## Evidence
- Page 22 currently shows: Al-Baqarah ayah 102
- Page 22 SHOULD show: Al-Baqarah ayah 142 (Juz 2 start)

## Impact
- Juz navigation is broken
- Page-based Quran goals will be inaccurate
- Users cannot follow along with physical Mushaf

## Solution Required
The entire PAGE_DATA array (604 entries) must be replaced with the official Madinah Mushaf page-to-ayah mapping.

## Verification Points (Must Match Exactly)
- Page 1: Al-Fatiha 1 ✓
- Page 22: Al-Baqarah 142 (Juz 2) ❌ Currently shows 102
- Page 42: Al-Baqarah 253 (Juz 3)
- Page 62: Aal-Imran 93 (Juz 4)
- Page 82: An-Nisa 24 (Juz 5)
- Page 102: An-Nisa 148 (Juz 6)
- Page 122: Al-Ma'idah 82 (Juz 7)
- Page 142: Al-An'am 111 (Juz 8)
- Page 162: Al-A'raf 88 (Juz 9)
- Page 182: Al-Anfal 41 (Juz 10)
- Page 202: At-Tawbah 94 (Juz 11)
- Page 222: Hud 6 (Juz 12)
- Page 242: Yusuf 53 (Juz 13)
- Page 262: Al-Hijr 1 (Juz 14)
- Page 282: Al-Isra 1 (Juz 15)
- Page 302: Al-Kahf 75 (Juz 16)
- Page 322: Al-Anbiya 1 (Juz 17)
- Page 342: Al-Mu'minun 1 (Juz 18)
- Page 362: Al-Furqan 21 (Juz 19)
- Page 382: An-Naml 56 (Juz 20)
- Page 402: Al-Ankabut 46 (Juz 21)
- Page 422: Al-Ahzab 31 (Juz 22)
- Page 442: Ya-Sin 28 (Juz 23)
- Page 462: Az-Zumar 32 (Juz 24)
- Page 482: Fussilat 47 (Juz 25)
- Page 502: Al-Ahqaf 1 (Juz 26)
- Page 522: Adh-Dhariyat 31 (Juz 27)
- Page 542: Al-Mujadila 1 (Juz 28)
- Page 562: Al-Mulk 1 (Juz 29)
- Page 582: An-Naba 1 (Juz 30)
- Page 604: An-Nas 6 (last page)

## Data Source Needed
We need the official King Fahd Complex / Madinah Mushaf page mapping data.

Possible sources:
1. Tanzil.net Quran data with page numbers
2. QuranComplex.gov.sa official data
3. Verified Mushaf page mapping datasets
