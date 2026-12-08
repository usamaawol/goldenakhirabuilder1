import { act, renderHook, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useQibla } from './useQibla';

function mockGeolocationSuccess(latitude: number, longitude: number) {
  const watchCallbacks: Array<(pos: GeolocationPosition) => void> = [];
  Object.defineProperty(navigator, 'geolocation', {
    configurable: true,
    value: {
      getCurrentPosition: vi.fn((success: PositionCallback) => {
        success({
          coords: { latitude, longitude, accuracy: 10 },
          timestamp: Date.now(),
        } as GeolocationPosition);
      }),
      watchPosition: vi.fn((success: PositionCallback) => {
        watchCallbacks.push(success);
        return 1;
      }),
      clearWatch: vi.fn(),
    },
  });
  return watchCallbacks;
}

describe('useQibla', () => {
  const originalDeviceOrientation = window.DeviceOrientationEvent;
  const originalScreen = window.screen;

  beforeEach(() => {
    localStorage.clear();
    vi.useFakeTimers({ shouldAdvanceTime: true });
    Object.defineProperty(window, 'DeviceOrientationEvent', {
      configurable: true,
      value: function DeviceOrientationEventMock() {},
    });
    Object.defineProperty(window, 'screen', {
      configurable: true,
      value: { orientation: { angle: 0 } },
    });
  });

  afterEach(() => {
    vi.useRealTimers();
    Object.defineProperty(window, 'DeviceOrientationEvent', {
      configurable: true,
      value: originalDeviceOrientation,
    });
    Object.defineProperty(window, 'screen', {
      configurable: true,
      value: originalScreen,
    });
    vi.restoreAllMocks();
  });

  it('automatically tracks deviceorientationabsolute and updates relative Qibla angle', async () => {
    mockGeolocationSuccess(51.5074, -0.1278); // London (~119°)

    const { result } = renderHook(() => useQibla(500));

    await waitFor(() => {
      expect(result.current.coords).toEqual({ latitude: 51.5074, longitude: -0.1278 });
    });

    act(() => {
      const event = new Event('deviceorientationabsolute') as DeviceOrientationEvent;
      Object.defineProperty(event, 'alpha', { value: 270 }); // heading = 360 - 270 = 90° (East)
      window.dispatchEvent(event);
    });

    expect(result.current.hasLiveSensor).toBe(true);
    expect(result.current.compassHeading).toBe(90);
    expect(result.current.relativeQiblaAngle).toBeCloseTo(29, 0); // 119 - 90 = 29°
    expect(result.current.sensorSource).toBe('absolute');
  });

  it('compensates for landscape screen orientation without confusing screen rotation with heading', async () => {
    mockGeolocationSuccess(51.5074, -0.1278);
    Object.defineProperty(window, 'screen', {
      configurable: true,
      value: { orientation: { angle: 90 } },
    });

    const { result } = renderHook(() => useQibla(500));
    await waitFor(() => expect(result.current.coords).not.toBeNull());

    act(() => {
      const event = new Event('deviceorientationabsolute') as DeviceOrientationEvent;
      Object.defineProperty(event, 'alpha', { value: 0 }); // 360 - 0 + 90 = 90°
      window.dispatchEvent(event);
    });

    expect(result.current.compassHeading).toBe(90);
  });

  it('handles iOS requestPermission granted and webkitCompassHeading', async () => {
    mockGeolocationSuccess(40.7128, -74.006); // New York (~58.5°)
    const requestPermission = vi.fn().mockResolvedValue('granted');
    Object.defineProperty(window, 'DeviceOrientationEvent', {
      configurable: true,
      value: Object.assign(function DeviceOrientationEventMock() {}, { requestPermission }),
    });

    const { result } = renderHook(() => useQibla(500));
    await waitFor(() => expect(result.current.coords).not.toBeNull());

    expect(result.current.requiresOrientationPermission).toBe(true);
    expect(result.current.isPermissionGranted).toBe(false);

    await act(async () => {
      await result.current.enableCompass();
    });

    expect(requestPermission).toHaveBeenCalledTimes(1);
    expect(result.current.isPermissionGranted).toBe(true);

    act(() => {
      const event = new Event('deviceorientation') as DeviceOrientationEvent & {
        webkitCompassHeading?: number;
        webkitCompassAccuracy?: number;
      };
      Object.defineProperty(event, 'webkitCompassHeading', { value: 58 });
      Object.defineProperty(event, 'webkitCompassAccuracy', { value: 10 });
      window.dispatchEvent(event);
    });

    expect(result.current.compassHeading).toBe(58);
    expect(result.current.isAligned).toBe(true);
    expect(result.current.needsCalibration).toBe(false);
  });

  it('surfaces denied location permission cleanly without inventing coordinates', async () => {
    Object.defineProperty(navigator, 'geolocation', {
      configurable: true,
      value: {
        getCurrentPosition: vi.fn((_s, error: PositionErrorCallback) => {
          error({ code: 1, message: 'User denied' } as GeolocationPositionError);
        }),
        watchPosition: vi.fn(() => 1),
        clearWatch: vi.fn(),
      },
    });

    const { result } = renderHook(() => useQibla(500));

    await waitFor(() => {
      expect(result.current.isLoading).toBe(false);
    });

    expect(result.current.coords).toBeNull();
    expect(result.current.qiblaDirection).toBeNull();
    expect(result.current.locationError).toContain('Location permission denied');
  });

  it('marks sensorUnavailable when no orientation readings arrive', async () => {
    mockGeolocationSuccess(21.422487, 39.826206);
    const { result } = renderHook(() => useQibla(100));

    await waitFor(() => expect(result.current.coords).not.toBeNull());

    act(() => {
      vi.advanceTimersByTime(150);
    });

    expect(result.current.hasLiveSensor).toBe(false);
    expect(result.current.sensorUnavailable).toBe(true);
  });

  it('uses saved last-location fallback when geolocation is unavailable and falls back to network accuracy', async () => {
    localStorage.setItem('last-location', JSON.stringify({ lat: 9.03, lng: 38.74 }));
    const getCurrentPosition = vi
      .fn()
      .mockImplementationOnce((_s, error: PositionErrorCallback, opts: PositionOptions) => {
        expect(opts.enableHighAccuracy).toBe(true);
        error({ code: 2, message: 'Unavailable' } as GeolocationPositionError);
      })
      .mockImplementationOnce((_s, error: PositionErrorCallback, opts: PositionOptions) => {
        expect(opts.enableHighAccuracy).toBe(false);
        error({ code: 2, message: 'Unavailable' } as GeolocationPositionError);
      });

    Object.defineProperty(navigator, 'geolocation', {
      configurable: true,
      value: {
        getCurrentPosition,
        watchPosition: vi.fn(() => 1),
        clearWatch: vi.fn(),
      },
    });

    const { result } = renderHook(() => useQibla(500));

    await waitFor(() => {
      expect(getCurrentPosition).toHaveBeenCalledTimes(2);
    });

    expect(result.current.coords).toEqual({ latitude: 9.03, longitude: 38.74 });
    expect(result.current.qiblaDirection).not.toBeNull();
    expect(result.current.locationError).toBeNull();
  });

  it('falls back to AbsoluteOrientationSensor when deviceorientation events do not fire', async () => {
    mockGeolocationSuccess(51.5074, -0.1278);
    let readingCb: (() => void) | null = null;
    class MockAbsoluteOrientationSensor {
      quaternion = [0, 0, 0, 1]; // yaw = 0 -> North (0°)
      addEventListener = vi.fn((type: string, cb: () => void) => {
        if (type === 'reading') readingCb = cb;
      });
      removeEventListener = vi.fn();
      start = vi.fn(() => {
        readingCb?.();
      });
      stop = vi.fn();
    }
    Object.defineProperty(window, 'AbsoluteOrientationSensor', {
      configurable: true,
      value: MockAbsoluteOrientationSensor,
    });

    const { result } = renderHook(() => useQibla(100));
    await waitFor(() => expect(result.current.coords).not.toBeNull());

    act(() => {
      vi.advanceTimersByTime(150);
    });

    expect(result.current.hasLiveSensor).toBe(true);
    expect(result.current.sensorSource).toBe('absolute');
    expect(result.current.compassHeading).toBe(0);

    delete (window as unknown as { AbsoluteOrientationSensor?: unknown }).AbsoluteOrientationSensor;
  });
});
