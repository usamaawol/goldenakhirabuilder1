import { Coordinates, CalculationMethod, PrayerTimes, Madhab } from 'adhan';
import { DateTime } from 'luxon';

export type CalculationMethodName = keyof typeof CalculationMethod;
export type MadhabName = 'Shafi' | 'Hanafi';

export interface PrayerTimeSettings {
  method: CalculationMethodName;
  madhab: MadhabName;
}

export const DEFAULT_SETTINGS: PrayerTimeSettings = {
  method: 'MuslimWorldLeague',
  madhab: 'Shafi',
};

export interface PrayerTimeInfo {
  name: string;
  time: DateTime;
  isCurrent: boolean;
  isNext: boolean;
}

export function calculatePrayerTimes(
  lat: number,
  lng: number,
  date: Date = new Date(),
  settings: PrayerTimeSettings = DEFAULT_SETTINGS
): PrayerTimes {
  const coords = new Coordinates(lat, lng);
  const params = CalculationMethod[settings.method]();
  
  if (settings.madhab === 'Hanafi') {
    params.madhab = Madhab.Hanafi;
  } else {
    params.madhab = Madhab.Shafi;
  }

  return new PrayerTimes(coords, date, params);
}

export function formatPrayerTime(date: Date, timezone: string): string {
  return DateTime.fromJSDate(date).setZone(timezone).toFormat('HH:mm');
}

export const PRAYER_NAMES = ['Fajr', 'Sunrise', 'Dhuhr', 'Asr', 'Maghrib', 'Isha'];

export const CALCULATION_METHODS: { value: CalculationMethodName; label: string }[] = [
  { value: 'MuslimWorldLeague', label: 'Muslim World League' },
  { value: 'Egyptian', label: 'Egyptian General Authority of Survey' },
  { value: 'Karachi', label: 'University of Islamic Sciences, Karachi' },
  { value: 'UmmAlQura', label: 'Umm al-Qura University, Makkah' },
  { value: 'Dubai', label: 'Dubai' },
  { value: 'MoonsightingCommittee', label: 'Moonsighting Committee' },
  { value: 'NorthAmerica', label: 'ISNA (North America)' },
  { value: 'Kuwait', label: 'Kuwait' },
  { value: 'Qatar', label: 'Qatar' },
  { value: 'Singapore', label: 'Singapore' },
  { value: 'Tehran', label: 'Institute of Geophysics, University of Tehran' },
  { value: 'Turkey', label: 'Turkey' },
];

export interface PresetLocation {
  id: string;
  labelEn: string;
  labelAr: string;
  lat: number;
  lng: number;
  recommendedMethod: CalculationMethodName;
}

export const PRESET_LOCATIONS: PresetLocation[] = [
  { id: 'et-addis', labelEn: 'Ethiopia — Addis Ababa', labelAr: 'إثيوبيا — أديس أبابا', lat: 9.032, lng: 38.7469, recommendedMethod: 'MuslimWorldLeague' },
  { id: 'et-diredawa', labelEn: 'Ethiopia — Dire Dawa', labelAr: 'إثيوبيا — دير داوا', lat: 9.5931, lng: 41.8661, recommendedMethod: 'MuslimWorldLeague' },
  { id: 'sa-makkah', labelEn: 'Saudi Arabia — Makkah', labelAr: 'السعودية — مكة المكرمة', lat: 21.4225, lng: 39.8262, recommendedMethod: 'UmmAlQura' },
  { id: 'sa-madinah', labelEn: 'Saudi Arabia — Madinah', labelAr: 'السعودية — المدينة المنورة', lat: 24.4672, lng: 39.6111, recommendedMethod: 'UmmAlQura' },
  { id: 'sa-riyadh', labelEn: 'Saudi Arabia — Riyadh', labelAr: 'السعودية — الرياض', lat: 24.7136, lng: 46.6753, recommendedMethod: 'UmmAlQura' },
  { id: 'eg-cairo', labelEn: 'Egypt — Cairo', labelAr: 'مصر — القاهرة', lat: 30.0444, lng: 31.2357, recommendedMethod: 'Egyptian' },
  { id: 'ae-dubai', labelEn: 'UAE — Dubai', labelAr: 'الإمارات — دبي', lat: 25.2048, lng: 55.2708, recommendedMethod: 'Dubai' },
  { id: 'tr-istanbul', labelEn: 'Turkey — Istanbul', labelAr: 'تركيا — إسطنبول', lat: 41.0082, lng: 28.9784, recommendedMethod: 'Turkey' },
  { id: 'id-jakarta', labelEn: 'Indonesia — Jakarta', labelAr: 'إندونيسيا — جاكرتا', lat: -6.2088, lng: 106.8456, recommendedMethod: 'Singapore' },
  { id: 'gb-london', labelEn: 'UK — London', labelAr: 'المملكة المتحدة — لندن', lat: 51.5074, lng: -0.1278, recommendedMethod: 'MuslimWorldLeague' },
  { id: 'us-ny', labelEn: 'USA — New York', labelAr: 'الولايات المتحدة — نيويورك', lat: 40.7128, lng: -74.006, recommendedMethod: 'NorthAmerica' },
];
