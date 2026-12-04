import { DateTime } from 'luxon';

export interface HijriDate {
  day: number;
  month: number;
  monthName: string;
  monthNameAr: string;
  year: number;
}

export interface IslamicEvent {
  day: number;
  month: number;
  name: string;
  nameAr: string;
}

export const ISLAMIC_EVENTS: IslamicEvent[] = [
  { day: 1, month: 1, name: 'Islamic New Year', nameAr: 'رأس السنة الهجرية' },
  { day: 10, month: 1, name: 'Ashura', nameAr: 'عاشوراء' },
  { day: 12, month: 3, name: 'Mawlid al-Nabi', nameAr: 'المولد النبوي' },
  { day: 27, month: 7, name: 'Isra and Mi\'raj', nameAr: 'الإسراء والمعراج' },
  { day: 1, month: 9, name: 'First Day of Ramadan', nameAr: 'أول رمضان' },
  { day: 17, month: 9, name: 'Battle of Badr', nameAr: 'غزوة بدر' },
  { day: 27, month: 9, name: 'Laylat al-Qadr', nameAr: 'ليلة القدر' },
  { day: 1, month: 10, name: 'Eid al-Fitr', nameAr: 'عيد الفطر' },
  { day: 9, month: 12, name: 'Day of Arafah', nameAr: 'يوم عرفة' },
  { day: 10, month: 12, name: 'Eid al-Adha', nameAr: 'عيد الأضحى' },
];

export const HIJRI_MONTH_NAMES = [
  { en: 'Muharram', ar: 'محرم' },
  { en: 'Safar', ar: 'صفر' },
  { en: 'Rabi\' al-Awwal', ar: 'ربيع الأول' },
  { en: 'Rabi\' al-Thani', ar: 'ربيع الثاني' },
  { en: 'Jumada al-Ula', ar: 'جمادى الأولى' },
  { en: 'Jumada al-Akhirah', ar: 'جمادى الآخرة' },
  { en: 'Rajab', ar: 'رجب' },
  { en: 'Sha\'ban', ar: 'شعبان' },
  { en: 'Ramadan', ar: 'رمضان' },
  { en: 'Shawwal', ar: 'شوال' },
  { en: 'Dhu al-Qi\'dah', ar: 'ذو القعدة' },
  { en: 'Dhu al-Hijjah', ar: 'ذو الحجة' },
];

/**
 * Converts a Gregorian Date to Hijri Date using the official Saudi Umm al-Qura calendar
 * (`islamic-umalqura`) via Intl.DateTimeFormat for offline reliability.
 */
export function getHijriDate(date: Date, adjustment: number = 0): HijriDate {
  const adjustedDate = new Date(date.getFullYear(), date.getMonth(), date.getDate() + adjustment, 12, 0, 0, 0);

  const formatter = new Intl.DateTimeFormat('en-u-ca-islamic-umalqura', {
    day: 'numeric',
    month: 'numeric',
    year: 'numeric',
  });

  const parts = formatter.formatToParts(adjustedDate);
  const day = parseInt(parts.find(p => p.type === 'day')?.value || '1', 10);
  const month = parseInt(parts.find(p => p.type === 'month')?.value || '1', 10);
  const year = parseInt(parts.find(p => p.type === 'year')?.value || '1448', 10);
  const safeMonth = Math.min(12, Math.max(1, month));

  return {
    day,
    month: safeMonth,
    monthName: HIJRI_MONTH_NAMES[safeMonth - 1].en,
    monthNameAr: HIJRI_MONTH_NAMES[safeMonth - 1].ar,
    year,
  };
}

/**
 * Returns the Gregorian date for a specific Saudi Umm al-Qura Hijri date.
 */
export function getGregorianFromHijri(hDay: number, hMonth: number, hYear: number): Date {
  // Approximate Gregorian date anchored to 1 Muharram 1446 AH = 2024-07-07 (local noon)
  const approxDays = Math.round((hYear - 1446) * 354.36667 + (hMonth - 1) * 29.53059 + (hDay - 1));
  const gDate = new Date(2024, 6, 7 + approxDays, 12, 0, 0, 0);

  for (let i = 0; i < 60; i++) {
    const h = getHijriDate(gDate);
    if (h.year === hYear && h.month === hMonth && h.day === hDay) return gDate;

    const diff = (hYear - h.year) * 354.36667 + (hMonth - h.month) * 29.53059 + (hDay - h.day);
    const step = diff === 0 ? 0 : diff > 0 ? Math.max(1, Math.round(diff)) : Math.min(-1, Math.round(diff));
    if (step === 0) break;
    gDate.setDate(gDate.getDate() + step);
  }

  return gDate;
}

export function getDaysInHijriMonth(month: number, year: number): number {
  // A Hijri month is either 29 or 30 days
  // We check the 30th day to see if it still belongs to the same month
  const gDate = getGregorianFromHijri(30, month, year);
  const hDate = getHijriDate(gDate);
  return hDate.month === month ? 30 : 29;
}
