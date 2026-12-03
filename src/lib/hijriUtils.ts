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
  { day: 8, month: 12, name: 'Day of Tarwiyah', nameAr: 'يوم التروية' },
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
 * Converts a Gregorian Date to Hijri Date using the Umm al-Qura calendar logic
 * implemented via Intl.DateTimeFormat for reliability.
 */
export function getHijriDate(date: Date, adjustment: number = 0): HijriDate {
  const adjustedDate = new Date(date);
  adjustedDate.setDate(adjustedDate.getDate() + adjustment);

  const formatter = new Intl.DateTimeFormat('en-u-ca-islamic-uma', {
    day: 'numeric',
    month: 'numeric',
    year: 'numeric',
  });

  const parts = formatter.formatToParts(adjustedDate);
  const day = parseInt(parts.find(p => p.type === 'day')?.value || '1');
  const month = parseInt(parts.find(p => p.type === 'month')?.value || '1');
  const year = parseInt(parts.find(p => p.type === 'year')?.value || '1446');

  return {
    day,
    month,
    monthName: HIJRI_MONTH_NAMES[month - 1].en,
    monthNameAr: HIJRI_MONTH_NAMES[month - 1].ar,
    year,
  };
}

/**
 * Returns the Gregorian date for the start of a specific Hijri month and year.
 * This is an approximation used for calendar rendering.
 */
export function getGregorianFromHijri(hDay: number, hMonth: number, hYear: number): Date {
  // We use an iterative approach to find the Gregorian date that matches the target Hijri date
  // Start with an approximation: 1446 AH is roughly 2024 CE
  const gDate = new Date((hYear - 1446) * 354.36 * 86400000 + new Date(2024, 6, 7).getTime());
  
  // Refine the date
  for (let i = 0; i < 60; i++) {
    const h = getHijriDate(gDate);
    if (h.year === hYear && h.month === hMonth && h.day === hDay) return gDate;
    
    // Adjust gDate based on the difference
    const diff = (hYear - h.year) * 354 + (hMonth - h.month) * 29.5 + (hDay - h.day);
    gDate.setDate(gDate.getDate() + Math.round(diff));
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
