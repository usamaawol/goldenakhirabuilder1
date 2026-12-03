import type { PrayerId } from '@/lib/prayerNotificationService';

export interface AzanAudioSource {
  id: string;
  nameEn: string;
  nameAr: string;
  url: string;
  licenseNote: string;
}

export interface AzanSettings {
  azanEnabled: boolean;
  notificationsEnabled: boolean;
  prayers: Record<PrayerId, boolean>;
  sourceId: string;
  customAudioUrl: string;
  volume: number;
  audioUnlocked: boolean;
}

export type AzanPlaybackStatus =
  | 'idle'
  | 'loading'
  | 'playing'
  | 'silenced'
  | 'blocked'
  | 'error';

export interface ActiveAzanInfo {
  prayerId: PrayerId | 'test';
  prayerNameEn: string;
  prayerNameAr: string;
  prayerTimeFormatted: string;
  dateKey: string;
}

export interface AzanControllerState {
  status: AzanPlaybackStatus;
  activeAzan: ActiveAzanInfo | null;
  errorMessage: string | null;
  volume: number;
  audioUnlocked: boolean;
  nextScheduledPrayer: {
    prayerId: PrayerId;
    nameEn: string;
    nameAr: string;
    atIso: string;
  } | null;
}

export const AZAN_SETTINGS_STORAGE_KEY = 'golden-akhira-azan-settings';
export const AZAN_FIRED_STORAGE_KEY = 'golden-akhira-azan-fired';
export const AZAN_CACHE_NAME = 'golden-akhira-azan-v1';

export const MAKKAH_AZAN_SOURCES: AzanAudioSource[] = [
  {
    id: 'makkah-haram-ali-mullah',
    nameEn: 'Makkah — Masjid al-Haram (Sheikh Ali Ahmed Mullah)',
    nameAr: 'مكة المكرمة — المسجد الحرام (الشيخ علي أحمد ملا)',
    url: '/audio/makkah-azan.mp3',
    licenseNote: 'Internet Archive (MakkahAzan) — Public Domain',
  },
  {
    id: 'custom',
    nameEn: 'Custom Makkah Azan URL',
    nameAr: 'رابط أذان مخصص',
    url: '',
    licenseNote: 'User-configured audio URL or local asset',
  },
];

export const DEFAULT_AZAN_SETTINGS: AzanSettings = {
  azanEnabled: true,
  notificationsEnabled: true,
  prayers: {
    fajr: true,
    dhuhr: true,
    asr: true,
    maghrib: true,
    isha: true,
  },
  sourceId: 'makkah-haram-ali-mullah',
  customAudioUrl: '',
  volume: 0.85,
  audioUnlocked: false,
};
