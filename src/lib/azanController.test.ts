import { DateTime } from 'luxon';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AzanController, buildDailyAzanSchedule, type AzanAudioAdapter } from './azanController';
import {
  isAzanFiredOrSilenced,
  loadAzanSettings,
  markAzanFired,
  resolveAzanAudioUrl,
  saveAzanSettings,
} from './azanService';
import { DEFAULT_AZAN_SETTINGS } from './azanTypes';
import { DEFAULT_SETTINGS } from './prayerService';

function createMockAudio(playImpl?: () => Promise<void>): AzanAudioAdapter & {
  playMock: ReturnType<typeof vi.fn>;
  pauseMock: ReturnType<typeof vi.fn>;
} {
  const playMock = vi.fn(playImpl ?? (async () => {}));
  const pauseMock = vi.fn();
  return {
    src: '',
    volume: 1,
    currentTime: 0,
    play: playMock,
    pause: pauseMock,
    onended: null,
    onerror: null,
    playMock,
    pauseMock,
  };
}

describe('AzanController & AzanService', () => {
  beforeEach(() => {
    window.localStorage.clear();
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it('persists and resolves user-selected Azan settings and custom URL', () => {
    const custom = {
      ...DEFAULT_AZAN_SETTINGS,
      sourceId: 'custom',
      customAudioUrl: 'https://example.com/custom-makkah.mp3',
      volume: 0.6,
      prayers: { ...DEFAULT_AZAN_SETTINGS.prayers, fajr: false },
    };
    saveAzanSettings(custom);
    const loaded = loadAzanSettings();
    expect(loaded.prayers.fajr).toBe(false);
    expect(loaded.volume).toBe(0.6);
    expect(resolveAzanAudioUrl(loaded)).toBe('https://example.com/custom-makkah.mp3');
  });

  it('builds prayer schedule respecting timezone', () => {
    const nyNow = DateTime.fromISO('2026-06-15T03:00:00', { zone: 'America/New_York' });
    const tokyoNow = DateTime.fromISO('2026-06-15T03:00:00', { zone: 'Asia/Tokyo' });

    const nySchedule = buildDailyAzanSchedule(40.7128, -74.006, DEFAULT_SETTINGS, nyNow);
    const tokyoSchedule = buildDailyAzanSchedule(35.6762, 139.6503, DEFAULT_SETTINGS, tokyoNow);

    expect(nySchedule).toHaveLength(5);
    expect(nySchedule[0].at.zoneName).toBe('America/New_York');
    expect(tokyoSchedule[0].at.zoneName).toBe('Asia/Tokyo');
    expect(nySchedule[0].formattedTime).not.toBe(tokyoSchedule[0].formattedTime);
  });

  it('schedules enabled prayers and fires Azan + notification when prayer time arrives', async () => {
    const now = DateTime.fromISO('2026-06-15T00:05:00', { zone: 'Asia/Riyadh' });
    const schedule = buildDailyAzanSchedule(21.4225, 39.8262, DEFAULT_SETTINGS, now);
    const fajrTime = schedule[0].at;
    const msUntilFajr = fajrTime.diff(now).as('milliseconds');

    const audio = createMockAudio();
    const showNotification = vi.fn();
    let current: DateTime = now;

    const controller = new AzanController({
      createAudio: () => audio,
      showNotification,
      getPermission: () => 'granted',
      now: () => current,
    });

    controller.configure({
      settings: { ...DEFAULT_AZAN_SETTINGS },
      location: { lat: 21.4225, lng: 39.8262 },
      prayerSettings: DEFAULT_SETTINGS,
      lang: 'en',
    });

    expect(controller.getState().nextScheduledPrayer?.prayerId).toBe('fajr');

    current = fajrTime;
    await vi.advanceTimersByTimeAsync(msUntilFajr + 10);

    expect(audio.playMock).toHaveBeenCalledTimes(1);
    expect(showNotification).toHaveBeenCalledTimes(1);
    expect(showNotification.mock.calls[0][0]).toContain('Fajr');
    expect(controller.getState().status).toBe('playing');
    expect(controller.getState().activeAzan?.prayerId).toBe('fajr');

    controller.destroy();
  });

  it('does not auto-play or notify when native Android owns TWA prayer alarms', async () => {
    const now = DateTime.fromISO('2026-06-15T00:05:00', { zone: 'Asia/Riyadh' });
    const schedule = buildDailyAzanSchedule(21.4225, 39.8262, DEFAULT_SETTINGS, now);
    const audio = createMockAudio();
    const showNotification = vi.fn();
    const controller = new AzanController({
      createAudio: () => audio,
      showNotification,
      getPermission: () => 'granted',
      now: () => now,
    });

    controller.configure({
      settings: { ...DEFAULT_AZAN_SETTINGS },
      location: { lat: 21.4225, lng: 39.8262 },
      prayerSettings: DEFAULT_SETTINGS,
      lang: 'en',
      autoSchedule: false,
    });
    await vi.advanceTimersByTimeAsync(schedule[0].at.diff(now).as('milliseconds') + 10);

    expect(audio.playMock).not.toHaveBeenCalled();
    expect(showNotification).not.toHaveBeenCalled();
    expect(controller.getState().nextScheduledPrayer).toBeNull();
    controller.destroy();
  });

  it('prevents duplicate playback or notifications after page refresh for the same prayer', async () => {
    const now = DateTime.fromISO('2026-06-15T04:00:00', { zone: 'Asia/Riyadh' });
    const schedule = buildDailyAzanSchedule(21.4225, 39.8262, DEFAULT_SETTINGS, now);
    const fajr = schedule[0];

    const audio = createMockAudio();
    const showNotification = vi.fn();

    const controller1 = new AzanController({
      createAudio: () => audio,
      showNotification,
      getPermission: () => 'granted',
      now: () => fajr.at,
    });

    await controller1.triggerPrayer(fajr);
    expect(audio.playMock).toHaveBeenCalledTimes(1);
    expect(showNotification).toHaveBeenCalledTimes(1);
    controller1.destroy();

    // Simulate page refresh with a fresh controller instance
    const controller2 = new AzanController({
      createAudio: () => audio,
      showNotification,
      getPermission: () => 'granted',
      now: () => fajr.at.plus({ seconds: 10 }),
    });

    controller2.configure({
      settings: { ...DEFAULT_AZAN_SETTINGS },
      location: { lat: 21.4225, lng: 39.8262 },
      prayerSettings: DEFAULT_SETTINGS,
      lang: 'en',
    });

    await controller2.triggerPrayer(fajr);
    expect(audio.playMock).toHaveBeenCalledTimes(1);
    expect(showNotification).toHaveBeenCalledTimes(1);
    controller2.destroy();
  });

  it('silences active Azan immediately while keeping future prayers scheduled', async () => {
    const now = DateTime.fromISO('2026-06-15T04:00:00', { zone: 'Asia/Riyadh' });
    const schedule = buildDailyAzanSchedule(21.4225, 39.8262, DEFAULT_SETTINGS, now);
    const fajr = schedule[0];

    const audio = createMockAudio();
    const controller = new AzanController({
      createAudio: () => audio,
      showNotification: vi.fn(),
      getPermission: () => 'granted',
      now: () => fajr.at,
    });

    controller.configure({
      settings: { ...DEFAULT_AZAN_SETTINGS },
      location: { lat: 21.4225, lng: 39.8262 },
      prayerSettings: DEFAULT_SETTINGS,
      lang: 'en',
    });

    await controller.triggerPrayer(fajr);
    expect(controller.getState().status).toBe('playing');

    controller.silenceAzan();

    expect(audio.pauseMock).toHaveBeenCalled();
    expect(audio.currentTime).toBe(0);
    expect(controller.getState().status).toBe('idle');
    expect(controller.getState().activeAzan).toBeNull();
    expect(isAzanFiredOrSilenced(fajr.dateKey, 'fajr')).toBe(true);
    // Future prayer (Dhuhr) remains scheduled!
    expect(controller.getState().nextScheduledPrayer?.prayerId).toBe('dhuhr');

    controller.destroy();
  });

  it('skips disabled prayers and still plays audio when notification permission is denied', async () => {
    const now = DateTime.fromISO('2026-06-15T00:05:00', { zone: 'Asia/Riyadh' });
    const audio = createMockAudio();
    const showNotification = vi.fn();

    const controller = new AzanController({
      createAudio: () => audio,
      showNotification,
      getPermission: () => 'denied',
      now: () => now,
    });

    controller.configure({
      settings: {
        ...DEFAULT_AZAN_SETTINGS,
        prayers: { ...DEFAULT_AZAN_SETTINGS.prayers, fajr: false },
      },
      location: { lat: 21.4225, lng: 39.8262 },
      prayerSettings: DEFAULT_SETTINGS,
      lang: 'en',
    });

    // Fajr is disabled, so Dhuhr is next
    expect(controller.getState().nextScheduledPrayer?.prayerId).toBe('dhuhr');

    const schedule = buildDailyAzanSchedule(21.4225, 39.8262, DEFAULT_SETTINGS, now);
    await controller.triggerPrayer(schedule[1]); // Dhuhr

    expect(audio.playMock).toHaveBeenCalledTimes(1);
    expect(showNotification).not.toHaveBeenCalled();

    controller.destroy();
  });

  it('handles audio loading/autoplay errors gracefully without losing notification', async () => {
    const now = DateTime.fromISO('2026-06-15T12:00:00', { zone: 'Asia/Riyadh' });
    const schedule = buildDailyAzanSchedule(21.4225, 39.8262, DEFAULT_SETTINGS, now);
    const dhuhr = schedule[1];

    const blockedErr = new Error('play() failed because user gesture is required');
    blockedErr.name = 'NotAllowedError';
    const audio = createMockAudio(async () => {
      throw blockedErr;
    });
    const showNotification = vi.fn();

    const controller = new AzanController({
      createAudio: () => audio,
      showNotification,
      getPermission: () => 'granted',
      now: () => dhuhr.at,
    });

    await controller.triggerPrayer(dhuhr);

    expect(showNotification).toHaveBeenCalledTimes(1);
    expect(controller.getState().status).toBe('blocked');
    expect(controller.getState().errorMessage).toContain('blocked');

    controller.destroy();
  });

  it('triggers missed prayer on return from background within 2-minute arrival window only', async () => {
    const base = DateTime.fromISO('2026-06-15T12:00:00', { zone: 'Asia/Riyadh' });
    const schedule = buildDailyAzanSchedule(21.4225, 39.8262, DEFAULT_SETTINGS, base);
    const dhuhr = schedule[1];
    // Mark Fajr as already handled
    markAzanFired(dhuhr.dateKey, 'fajr', true);

    const audio = createMockAudio();
    const controller = new AzanController({
      createAudio: () => audio,
      showNotification: vi.fn(),
      getPermission: () => 'granted',
      now: () => dhuhr.at.plus({ seconds: 45 }), // 45s after Dhuhr
    });

    controller.configure({
      settings: { ...DEFAULT_AZAN_SETTINGS },
      location: { lat: 21.4225, lng: 39.8262 },
      prayerSettings: DEFAULT_SETTINGS,
      lang: 'en',
    });

    // Wait microtask for triggerPrayer
    await Promise.resolve();
    expect(audio.playMock).toHaveBeenCalledTimes(1);
    expect(controller.getState().activeAzan?.prayerId).toBe('dhuhr');
    controller.destroy();
  });
});
