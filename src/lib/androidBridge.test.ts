import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  initializeAndroidSyncBridge,
  openPrivacyPolicyOutsideApp,
  resetAndroidSyncDedup,
  syncAndroidAzanAndReminders,
} from '@/lib/androidBridge';

const REQUEST = 'golden-akhira-azan-sync-v1';
const BROWSER_HANDOFF_REQUEST = 'golden-akhira-twa-bridge-v2';
const TRUSTED_ORIGIN = 'https://goldenakhirabuilder1.vercel.app';

function deliverNativeRequest(
  port: MessagePort,
  senderOrigin = TRUSTED_ORIGIN,
  request = REQUEST,
): void {
  const event = new MessageEvent('message', { data: request, origin: senderOrigin });
  Object.defineProperty(event, 'ports', { value: [port] });
  window.dispatchEvent(event);
}

function createPort() {
  return {
    postMessage: vi.fn(),
    start: vi.fn(),
    close: vi.fn(),
  } as unknown as MessagePort & {
    postMessage: ReturnType<typeof vi.fn>;
    start: ReturnType<typeof vi.fn>;
    close: ReturnType<typeof vi.fn>;
  };
}

describe('androidBridge native reminder sync', () => {
  let openSpy: ReturnType<typeof vi.spyOn>;
  const originalWindowLocation = window.location;

  beforeEach(() => {
    Object.defineProperty(window, 'location', {
      configurable: true,
      value: new URL(TRUSTED_ORIGIN),
    });
    localStorage.clear();
    sessionStorage.clear();
    resetAndroidSyncDedup();
    initializeAndroidSyncBridge();
    openSpy = vi.spyOn(window, 'open').mockReturnValue(window);
  });

  afterEach(() => {
    vi.restoreAllMocks();
    Object.defineProperty(window, 'location', {
      configurable: true,
      value: originalWindowLocation,
    });
  });

  it('does not navigate, open a window, or replace the TWA while waiting for the native channel', () => {
    sessionStorage.setItem('golden-akhira-twa-session', '1');
    localStorage.setItem('last-location', JSON.stringify({ lat: 24.7136, lng: 46.6753 }));

    expect(syncAndroidAzanAndReminders()).toBe('waiting');
    expect(window.location.href).toBe(TRUSTED_ORIGIN + '/');
    expect(openSpy).not.toHaveBeenCalled();

    const port = createPort();
    deliverNativeRequest(port);
    expect(port.start).toHaveBeenCalledOnce();
    expect(port.postMessage).toHaveBeenCalledOnce();
    expect(window.location.href).toBe(TRUSTED_ORIGIN + '/');
    expect(openSpy).not.toHaveBeenCalled();
  });

  it('sends one startup snapshot and suppresses repeated identical synchronization', () => {
    localStorage.setItem('last-location', JSON.stringify({ lat: 9.03, lng: 38.74 }));
    localStorage.setItem('prayer-settings', JSON.stringify({ method: 'UmmAlQura', madhab: 'Shafi' }));
    localStorage.setItem(
      'prayer-reminder-settings',
      JSON.stringify({
        enabled: true,
        offsetMinutes: 15,
        fajr: true,
        dhuhr: false,
        asr: true,
        maghrib: false,
        isha: true,
      }),
    );
    sessionStorage.setItem('golden-akhira-twa-session', '1');

    const port = createPort();
    deliverNativeRequest(port);
    const message = JSON.parse(port.postMessage.mock.calls[0][0]);

    expect(message).toMatchObject({
      type: 'golden-akhira/azan-settings',
      version: 1,
      settings: {
        location: { lat: 9.03, lng: 38.74 },
        method: 'UmmAlQura',
        reminder: { enabled: true, prayersMask: 21, offsetMinutes: 15 },
      },
    });
    expect(syncAndroidAzanAndReminders()).toBe('duplicate');
    expect(port.postMessage).toHaveBeenCalledOnce();
    expect(openSpy).not.toHaveBeenCalled();
  });

  it('sends a complete snapshot on every replacement channel while deduplicating within that channel', () => {
    localStorage.setItem('last-location', JSON.stringify({ lat: 9.03, lng: 38.74 }));
    sessionStorage.setItem('golden-akhira-twa-session', '1');
    const firstPort = createPort();
    deliverNativeRequest(firstPort);
    const firstSnapshot = firstPort.postMessage.mock.calls[0][0];

    expect(syncAndroidAzanAndReminders()).toBe('duplicate');
    expect(firstPort.postMessage).toHaveBeenCalledOnce();

    const replacementPort = createPort();
    deliverNativeRequest(replacementPort);

    expect(firstPort.close).toHaveBeenCalledOnce();
    expect(replacementPort.postMessage).toHaveBeenCalledOnce();
    expect(replacementPort.postMessage).toHaveBeenCalledWith(firstSnapshot);
    expect(syncAndroidAzanAndReminders()).toBe('duplicate');
    expect(replacementPort.postMessage).toHaveBeenCalledOnce();
  });

  it('queues a changed snapshot if the active port is closed and sends it on replacement', () => {
    localStorage.setItem('last-location', JSON.stringify({ lat: 9.03, lng: 38.74 }));
    sessionStorage.setItem('golden-akhira-twa-session', '1');
    const firstPort = createPort();
    deliverNativeRequest(firstPort);
    firstPort.postMessage.mockImplementationOnce(() => {
      throw new DOMException('The port is closed.', 'InvalidStateError');
    });
    const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});

    expect(syncAndroidAzanAndReminders({ volume: 0.5 })).toBe('waiting');
    expect(warnSpy).toHaveBeenCalledOnce();

    const replacementPort = createPort();
    deliverNativeRequest(replacementPort);
    expect(JSON.parse(replacementPort.postMessage.mock.calls[0][0]).settings.volume).toBe(0.5);
  });

  it('handles missing or invalid location without sending native settings', () => {
    sessionStorage.setItem('golden-akhira-twa-session', '1');
    expect(syncAndroidAzanAndReminders()).toBe('missing-location');

    localStorage.setItem('last-location', JSON.stringify({ lat: 91, lng: 0 }));
    expect(syncAndroidAzanAndReminders()).toBe('missing-location');

    const port = createPort();
    deliverNativeRequest(port);
    expect(port.postMessage).toHaveBeenCalledOnce();
    expect(JSON.parse(port.postMessage.mock.calls[0][0])).toEqual({
      type: 'golden-akhira/azan-settings',
      version: 1,
      status: 'missing-location',
    });
    expect(openSpy).not.toHaveBeenCalled();
  });

  it('ignores requests from a different origin', () => {
    localStorage.setItem('last-location', JSON.stringify({ lat: 9.03, lng: 38.74 }));
    const port = createPort();

    deliverNativeRequest(port, 'https://untrusted.example');

    expect(port.start).not.toHaveBeenCalled();
    expect(port.postMessage).not.toHaveBeenCalled();
  });

  it('rejects a trusted-origin request when the current page is not the trusted production origin', () => {
    Object.defineProperty(window, 'location', {
      configurable: true,
      value: new URL('https://untrusted.example'),
    });
    const port = createPort();

    deliverNativeRequest(port);

    expect(port.start).not.toHaveBeenCalled();
    expect(port.postMessage).not.toHaveBeenCalled();
  });

  it('does not synchronize normal browser windows or standalone PWAs', () => {
    localStorage.setItem('last-location', JSON.stringify({ lat: 9.03, lng: 38.74 }));
    expect(syncAndroidAzanAndReminders()).toBe('not-twa');
    expect(openSpy).not.toHaveBeenCalled();
  });

  it('requests the native browser to open the policy only from an active TWA channel', () => {
    sessionStorage.setItem('golden-akhira-twa-session', '1');
    const port = createPort();
    deliverNativeRequest(port, TRUSTED_ORIGIN, BROWSER_HANDOFF_REQUEST);

    expect(openPrivacyPolicyOutsideApp()).toBe(true);
    expect(port.postMessage).toHaveBeenLastCalledWith(
      JSON.stringify({ type: 'golden-akhira/open-privacy-policy', version: 1 }),
    );
    expect(openSpy).not.toHaveBeenCalled();
  });

  it('does not claim a browser handoff when outside the TWA or before the channel is ready', () => {
    expect(openPrivacyPolicyOutsideApp()).toBe(false);

    sessionStorage.setItem('golden-akhira-twa-session', '1');
    expect(openPrivacyPolicyOutsideApp()).toBe(false);
  });

  it('opens the policy in a browser tab from an installed standalone PWA', () => {
    vi.spyOn(window, 'matchMedia').mockImplementation(() => ({
      matches: true,
      media: '(display-mode: standalone)',
      onchange: null,
      addListener: () => {},
      removeListener: () => {},
      addEventListener: () => {},
      removeEventListener: () => {},
      dispatchEvent: () => true,
    }));

    expect(openPrivacyPolicyOutsideApp()).toBe(true);
    expect(openSpy).toHaveBeenCalledWith(
      'https://goldenakhirabuilder1.vercel.app/privacy-policypolicy',
      '_blank',
    );
  });

  it('falls back to a browser tab for a TWA version without native browser handoff support', () => {
    sessionStorage.setItem('golden-akhira-twa-session', '1');
    const port = createPort();
    deliverNativeRequest(port);
    vi.spyOn(window, 'matchMedia').mockImplementation(() => ({
      matches: true,
      media: '(display-mode: standalone)',
      onchange: null,
      addListener: () => {},
      removeListener: () => {},
      addEventListener: () => {},
      removeEventListener: () => {},
      dispatchEvent: () => true,
    }));

    expect(openPrivacyPolicyOutsideApp()).toBe(true);
    expect(openSpy).toHaveBeenCalledWith(
      'https://goldenakhirabuilder1.vercel.app/privacy-policypolicy',
      '_blank',
    );
  });
});
