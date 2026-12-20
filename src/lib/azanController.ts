import { DateTime } from 'luxon';
import { calculatePrayerTimes, type PrayerTimeSettings } from '@/lib/prayerService';
import type { PrayerId } from '@/lib/prayerNotificationService';
import {
  isAzanFiredOrSilenced,
  markAzanFired,
  resolveAzanAudioUrl,
} from '@/lib/azanService';
import {
  DEFAULT_AZAN_SETTINGS,
  type ActiveAzanInfo,
  type AzanControllerState,
  type AzanSettings,
} from '@/lib/azanTypes';

export interface PrayerScheduleItem {
  id: PrayerId;
  nameEn: string;
  nameAr: string;
  at: DateTime;
  dateKey: string;
  formattedTime: string;
}

export interface AzanAudioAdapter {
  src: string;
  volume: number;
  currentTime: number;
  play: () => Promise<void>;
  pause: () => void;
  onended: ((ev: Event) => unknown) | null;
  onerror: ((ev: Event | string) => unknown) | null;
}

export interface AzanControllerDeps {
  createAudio?: () => AzanAudioAdapter;
  showNotification?: (title: string, body: string, tag: string) => void;
  getPermission?: () => NotificationPermission | 'unsupported';
  now?: () => DateTime;
}

const ARRIVAL_GRACE_MS = 120_000; // 2 minutes grace window when returning from background
const MAX_TIMEOUT_MS = 2_147_483_647; // 32-bit signed int max for setTimeout

const PRAYER_META: Array<{ id: PrayerId; nameEn: string; nameAr: string }> = [
  { id: 'fajr', nameEn: 'Fajr', nameAr: 'الفجر' },
  { id: 'dhuhr', nameEn: 'Dhuhr', nameAr: 'الظهر' },
  { id: 'asr', nameEn: 'Asr', nameAr: 'العصر' },
  { id: 'maghrib', nameEn: 'Maghrib', nameAr: 'المغرب' },
  { id: 'isha', nameEn: 'Isha', nameAr: 'العشاء' },
];

export function buildDailyAzanSchedule(
  lat: number,
  lng: number,
  prayerSettings: PrayerTimeSettings,
  now: DateTime = DateTime.now(),
): PrayerScheduleItem[] {
  const jsDate = now.toJSDate();
  const times = calculatePrayerTimes(lat, lng, jsDate, prayerSettings);
  const dateKey = now.toFormat('yyyy-MM-dd');

  return PRAYER_META.map((meta) => {
    const rawDate = times[meta.id];
    const at = DateTime.fromJSDate(rawDate).setZone(now.zoneName ?? undefined);
    return {
      id: meta.id,
      nameEn: meta.nameEn,
      nameAr: meta.nameAr,
      at,
      dateKey,
      formattedTime: at.toFormat('hh:mm a'),
    };
  });
}

function defaultCreateAudio(): AzanAudioAdapter {
  const audio = new Audio();
  audio.preload = 'auto';
  return audio;
}

function defaultGetPermission(): NotificationPermission | 'unsupported' {
  if (typeof window === 'undefined' || !('Notification' in window)) return 'unsupported';
  return Notification.permission;
}

function defaultShowNotification(title: string, body: string, tag: string): void {
  if (defaultGetPermission() !== 'granted') return;

  const options: NotificationOptions = {
    body,
    icon: '/icon-192.png',
    badge: '/icon-192.png',
    tag,
    data: { url: '/prayer-times' },
  };

  if (typeof navigator !== 'undefined' && 'serviceWorker' in navigator) {
    navigator.serviceWorker.ready
      .then((registration) => registration.showNotification(title, options))
      .catch(() => {
        if (typeof Notification !== 'undefined') new Notification(title, options);
      });
    return;
  }

  if (typeof Notification !== 'undefined') {
    new Notification(title, options);
  }
}

export class AzanController {
  private settings: AzanSettings = {
    ...DEFAULT_AZAN_SETTINGS,
    prayers: { ...DEFAULT_AZAN_SETTINGS.prayers },
  };
  private location: { lat: number; lng: number } | null = null;
  private prayerSettings: PrayerTimeSettings | null = null;
  private lang: 'en' | 'ar' = 'en';
  private automaticSchedulingEnabled = true;

  private timers = new Map<string, number>();
  private midnightTimer: number | null = null;
  private audio: AzanAudioAdapter | null = null;
  private listeners = new Set<(state: AzanControllerState) => void>();

  private state: AzanControllerState = {
    status: 'idle',
    activeAzan: null,
    errorMessage: null,
    volume: DEFAULT_AZAN_SETTINGS.volume,
    audioUnlocked: DEFAULT_AZAN_SETTINGS.audioUnlocked,
    nextScheduledPrayer: null,
  };

  private readonly createAudio: () => AzanAudioAdapter;
  private readonly notify: (title: string, body: string, tag: string) => void;
  private readonly getPermission: () => NotificationPermission | 'unsupported';
  private readonly now: () => DateTime;

  constructor(deps: AzanControllerDeps = {}) {
    this.createAudio = deps.createAudio ?? defaultCreateAudio;
    this.notify = deps.showNotification ?? defaultShowNotification;
    this.getPermission = deps.getPermission ?? defaultGetPermission;
    this.now = deps.now ?? (() => DateTime.now());
  }

  getState(): AzanControllerState {
    return this.state;
  }

  subscribe(listener: (state: AzanControllerState) => void): () => void {
    this.listeners.add(listener);
    listener(this.state);
    return () => {
      this.listeners.delete(listener);
    };
  }

  private setState(patch: Partial<AzanControllerState>): void {
    this.state = { ...this.state, ...patch };
    this.listeners.forEach((listener) => listener(this.state));
  }

  private ensureAudio(): AzanAudioAdapter {
    if (!this.audio) {
      this.audio = this.createAudio();
      this.audio.volume = this.settings.volume;
      this.audio.onended = () => {
        this.setState({
          status: 'idle',
          activeAzan: null,
          errorMessage: null,
        });
      };
      this.audio.onerror = () => {
        this.setState({
          status: 'error',
          errorMessage:
            this.lang === 'ar'
              ? 'تعذر تحميل ملف صوت الأذان. تحقق من الاتصال أو اختر رابطاً آخر.'
              : 'Could not load Makkah Azan audio. Check your connection or audio source.',
        });
      };
    }
    return this.audio;
  }

  configure(params: {
    settings: AzanSettings;
    location: { lat: number; lng: number } | null;
    prayerSettings: PrayerTimeSettings;
    lang: 'en' | 'ar';
    autoSchedule?: boolean;
  }): void {
    this.settings = {
      ...params.settings,
      prayers: { ...params.settings.prayers },
    };
    this.location = params.location;
    this.prayerSettings = params.prayerSettings;
    this.lang = params.lang;
    this.automaticSchedulingEnabled = params.autoSchedule ?? true;

    if (this.audio) {
      this.audio.volume = this.settings.volume;
    }

    this.setState({
      volume: this.settings.volume,
      audioUnlocked: this.settings.audioUnlocked || this.state.audioUnlocked,
    });

    this.reschedule();
  }

  setVolume(volume: number): void {
    const clamped = Math.min(1, Math.max(0, volume));
    this.settings = { ...this.settings, volume: clamped };
    if (this.audio) {
      this.audio.volume = clamped;
    }
    this.setState({ volume: clamped });
  }

  async unlockAudio(): Promise<boolean> {
    try {
      const audio = this.ensureAudio();
      const url = resolveAzanAudioUrl(this.settings);
      if (url && !audio.src) {
        audio.src = url;
      }
      // Unlock HTMLAudioElement on user gesture with silent/muted play+pause
      const prevVolume = audio.volume;
      audio.volume = 0;
      await audio.play();
      audio.pause();
      audio.currentTime = 0;
      audio.volume = prevVolume;

      this.settings = { ...this.settings, audioUnlocked: true };
      this.setState({ audioUnlocked: true, errorMessage: null });
      return true;
    } catch {
      // Even if remote audio isn't loaded yet, Web Audio API beep unlock can succeed
      try {
        const AudioCtx =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
        if (AudioCtx) {
          const ctx = new AudioCtx();
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          gain.gain.value = 0;
          osc.connect(gain);
          gain.connect(ctx.destination);
          osc.start();
          osc.stop(ctx.currentTime + 0.01);
          await ctx.close();
          this.settings = { ...this.settings, audioUnlocked: true };
          this.setState({ audioUnlocked: true, errorMessage: null });
          return true;
        }
      } catch {
        // Ignore fallback failure
      }
      return false;
    }
  }

  reschedule(): void {
    this.clearTimers();

    if (!this.automaticSchedulingEnabled) {
      this.setState({ nextScheduledPrayer: null });
      return;
    }

    if (!this.location || !this.prayerSettings) {
      this.setState({ nextScheduledPrayer: null });
      return;
    }

    if (!this.settings.azanEnabled && !this.settings.notificationsEnabled) {
      this.setState({ nextScheduledPrayer: null });
      return;
    }

    const currentNow = this.now();
    const todaySchedule = buildDailyAzanSchedule(
      this.location.lat,
      this.location.lng,
      this.prayerSettings,
      currentNow,
    );

    let nextUpcoming: PrayerScheduleItem | null = null;

    for (const item of todaySchedule) {
      if (!this.settings.prayers[item.id]) continue;
      if (isAzanFiredOrSilenced(item.dateKey, item.id)) continue;

      const diffMs = item.at.diff(currentNow).as('milliseconds');

      // Within arrival grace window (e.g. app just returned from background)
      if (diffMs <= 0 && Math.abs(diffMs) <= ARRIVAL_GRACE_MS) {
        void this.triggerPrayer(item);
        continue;
      }

      if (diffMs > 0) {
        if (!nextUpcoming || item.at < nextUpcoming.at) {
          nextUpcoming = item;
        }
        const delay = Math.min(diffMs, MAX_TIMEOUT_MS);
        const timerId = window.setTimeout(() => {
          this.timers.delete(item.id);
          void this.triggerPrayer(item);
          this.reschedule();
        }, delay);
        this.timers.set(item.id, timerId);
      }
    }

    // Schedule next day's calculation shortly after midnight
    const nextMidnight = currentNow.plus({ days: 1 }).startOf('day').plus({ seconds: 5 });
    const midnightDelay = Math.min(
      Math.max(1000, nextMidnight.diff(currentNow).as('milliseconds')),
      MAX_TIMEOUT_MS,
    );
    this.midnightTimer = window.setTimeout(() => {
      this.reschedule();
    }, midnightDelay);

    this.setState({
      nextScheduledPrayer: nextUpcoming
        ? {
            prayerId: nextUpcoming.id,
            nameEn: nextUpcoming.nameEn,
            nameAr: nextUpcoming.nameAr,
            atIso: nextUpcoming.at.toISO() ?? '',
          }
        : null,
    });
  }

  async triggerPrayer(item: PrayerScheduleItem): Promise<void> {
    if (isAzanFiredOrSilenced(item.dateKey, item.id)) {
      return;
    }

    // Record immediately to prevent duplicate triggers on refresh or parallel events
    markAzanFired(item.dateKey, item.id, false, this.now().toISO() ?? new Date().toISOString());

    const activeInfo: ActiveAzanInfo = {
      prayerId: item.id,
      prayerNameEn: item.nameEn,
      prayerNameAr: item.nameAr,
      prayerTimeFormatted: item.formattedTime,
      dateKey: item.dateKey,
    };

    if (this.settings.notificationsEnabled && this.getPermission() === 'granted') {
      const title =
        this.lang === 'ar'
          ? `حان وقت صلاة ${item.nameAr} — أذان مكة`
          : `${item.nameEn} Prayer Time — Makkah Azan`;
      const body =
        this.lang === 'ar'
          ? `${item.nameAr} (${item.formattedTime}) — ${
              this.settings.azanEnabled ? 'يصدح الآن أذان مكة المكرمة.' : 'حان وقت الصلاة.'
            }`
          : `${item.nameEn} (${item.formattedTime}) — ${
              this.settings.azanEnabled ? 'Makkah Azan is playing.' : 'It is time for prayer.'
            }`;

      this.notify(title, body, `azan-${item.dateKey}-${item.id}`);
    }

    if (this.settings.azanEnabled) {
      await this.startPlayback(activeInfo);
    }
  }

  async playTestAzan(): Promise<void> {
    const currentNow = this.now();
    const info: ActiveAzanInfo = {
      prayerId: 'test',
      prayerNameEn: 'Makkah Azan (Test)',
      prayerNameAr: 'أذان مكة (تجربة)',
      prayerTimeFormatted: currentNow.toFormat('hh:mm a'),
      dateKey: currentNow.toFormat('yyyy-MM-dd'),
    };
    await this.startPlayback(info);
  }

  async replayActiveOrTest(): Promise<void> {
    if (this.state.activeAzan) {
      await this.startPlayback(this.state.activeAzan);
    } else {
      await this.playTestAzan();
    }
  }

  private async startPlayback(info: ActiveAzanInfo): Promise<void> {
    const url = resolveAzanAudioUrl(this.settings);
    if (!url) {
      this.setState({
        status: 'error',
        activeAzan: info,
        errorMessage:
          this.lang === 'ar'
            ? 'يرجى تحديد رابط صوت الأذان في الإعدادات.'
            : 'No Makkah Azan audio URL configured.',
      });
      return;
    }

    const audio = this.ensureAudio();
    audio.pause();
    audio.currentTime = 0;
    audio.src = url;
    audio.volume = this.settings.volume;

    this.setState({
      status: 'loading',
      activeAzan: info,
      errorMessage: null,
    });

    try {
      await audio.play();
      this.setState({
        status: 'playing',
        activeAzan: info,
        errorMessage: null,
        audioUnlocked: true,
      });
    } catch (err: unknown) {
      const isAutoplayBlocked =
        err instanceof Error &&
        (err.name === 'NotAllowedError' || err.message.toLowerCase().includes('user gesture'));

      this.setState({
        status: isAutoplayBlocked ? 'blocked' : 'error',
        activeAzan: info,
        errorMessage: isAutoplayBlocked
          ? this.lang === 'ar'
            ? 'منع المتصفح التشغيل التلقائي للصوت. اضغط على تشغيل لسماع الأذان.'
            : 'Browser blocked automatic audio playback. Tap Play to start Makkah Azan.'
          : this.lang === 'ar'
            ? 'تعذر تشغيل صوت الأذان. تحقق من الاتصال بالإنترنت أو رابط الصوت.'
            : 'Failed to play Makkah Azan audio. Check your internet connection or audio source.',
      });
    }
  }

  silenceAzan(): void {
    if (this.audio) {
      this.audio.pause();
      this.audio.currentTime = 0;
    }

    const current = this.state.activeAzan;
    if (current && current.prayerId !== 'test') {
      markAzanFired(
        current.dateKey,
        current.prayerId,
        true,
        this.now().toISO() ?? new Date().toISOString(),
      );
    }

    this.setState({
      status: 'idle',
      activeAzan: null,
      errorMessage: null,
    });

    // Ensure upcoming prayers for today remain scheduled
    this.reschedule();
  }

  clearTimers(): void {
    this.timers.forEach((id) => window.clearTimeout(id));
    this.timers.clear();
    if (this.midnightTimer !== null) {
      window.clearTimeout(this.midnightTimer);
      this.midnightTimer = null;
    }
  }

  destroy(): void {
    this.clearTimers();
    if (this.audio) {
      this.audio.pause();
      this.audio.onended = null;
      this.audio.onerror = null;
      this.audio = null;
    }
    this.listeners.clear();
  }
}

export const azanController = new AzanController();
