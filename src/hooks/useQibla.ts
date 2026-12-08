import { useState, useEffect, useCallback, useRef } from 'react';
import {
  calculateDistanceToKaabaKm,
  calculateQibla,
  calculateRelativeQibla,
  isAlignedWithQibla,
  normalizeAngle,
  smoothHeading,
  unwrapAngle,
} from '@/lib/qiblaUtils';

export interface QiblaCoords {
  latitude: number;
  longitude: number;
}

export interface QiblaState {
  qiblaDirection: number | null;
  relativeQiblaAngle: number | null;
  unwrappedRoseRotation: number;
  unwrappedNeedleRotation: number;
  distanceKm: number | null;
  compassHeading: number | null;
  isAligned: boolean;
  locationError: string | null;
  sensorError: string | null;
  isLoading: boolean;
  isPermissionGranted: boolean;
  requiresOrientationPermission: boolean;
  isSupported: boolean;
  hasLiveSensor: boolean;
  sensorUnavailable: boolean;
  needsCalibration: boolean;
  sensorSource: 'absolute' | 'webkit' | 'relative' | 'magnetometer' | null;
}

type DeviceOrientationPermissionConstructor = typeof DeviceOrientationEvent & {
  requestPermission?: () => Promise<PermissionState>;
};

interface WebkitDeviceOrientationEvent extends DeviceOrientationEvent {
  webkitCompassHeading?: number;
  webkitCompassAccuracy?: number;
}

interface GenericMagnetometer {
  x?: number;
  y?: number;
  start: () => void;
  stop: () => void;
  addEventListener: (type: string, listener: () => void) => void;
  removeEventListener: (type: string, listener: () => void) => void;
}

interface GenericAbsoluteOrientationSensor {
  quaternion?: [number, number, number, number] | number[];
  start: () => void;
  stop: () => void;
  addEventListener: (type: string, listener: () => void) => void;
  removeEventListener: (type: string, listener: () => void) => void;
}

function readSavedQiblaCoords(): QiblaCoords | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = localStorage.getItem('last-location');
    if (!raw) return null;
    const parsed = JSON.parse(raw) as { lat?: unknown; lng?: unknown };
    if (
      typeof parsed.lat === 'number' &&
      typeof parsed.lng === 'number' &&
      Number.isFinite(parsed.lat) &&
      Number.isFinite(parsed.lng) &&
      Math.abs(parsed.lat) <= 90 &&
      Math.abs(parsed.lng) <= 180
    ) {
      return { latitude: parsed.lat, longitude: parsed.lng };
    }
  } catch {
    // Ignore malformed saved location
  }
  return null;
}

function hasRequestPermission(
  value: unknown,
): value is DeviceOrientationPermissionConstructor {
  return (
    value !== null &&
    (typeof value === 'object' || typeof value === 'function') &&
    'requestPermission' in value &&
    typeof (value as DeviceOrientationPermissionConstructor).requestPermission === 'function'
  );
}

function geolocationErrorMessage(error: unknown): string {
  if (typeof error === 'object' && error !== null && 'code' in error) {
    if (error.code === 1) {
      return 'Location permission denied. Please allow location access in your browser settings to calculate the Qibla direction.';
    }
    if (error.code === 2) {
      return 'Location unavailable. Please check that GPS or location services are enabled.';
    }
    if (error.code === 3) {
      return 'Location request timed out. Tap Retry to try again.';
    }
  }
  if (error instanceof Error && error.message === 'Geolocation not supported') {
    return 'Geolocation is not supported by this browser.';
  }
  return 'Unable to determine your location.';
}

function getScreenOrientationAngle(): number {
  if (typeof window === 'undefined') return 0;
  return window.screen?.orientation?.angle ?? 0;
}

export function useQibla(sensorTimeoutMs = 3500) {
  const isOrientationSupported =
    typeof window !== 'undefined' && typeof window.DeviceOrientationEvent !== 'undefined';
  const requiresOrientationPermission =
    isOrientationSupported && hasRequestPermission(window.DeviceOrientationEvent);

  const [initialSavedCoords] = useState<QiblaCoords | null>(() => readSavedQiblaCoords());
  const [coords, setCoords] = useState<QiblaCoords | null>(initialSavedCoords);
  const [state, setState] = useState<QiblaState>(() => {
    const initialQibla = initialSavedCoords
      ? calculateQibla(initialSavedCoords.latitude, initialSavedCoords.longitude)
      : null;
    const initialDist = initialSavedCoords
      ? calculateDistanceToKaabaKm(initialSavedCoords.latitude, initialSavedCoords.longitude)
      : null;
    return {
      qiblaDirection: initialQibla,
      relativeQiblaAngle: initialQibla,
      unwrappedRoseRotation: 0,
      unwrappedNeedleRotation: initialQibla ?? 0,
      distanceKm: initialDist,
      compassHeading: null,
      isAligned: false,
      locationError: null,
      sensorError: null,
      isLoading: initialSavedCoords === null,
      isPermissionGranted: isOrientationSupported && !requiresOrientationPermission,
      requiresOrientationPermission,
      isSupported: isOrientationSupported,
      hasLiveSensor: false,
      sensorUnavailable: !isOrientationSupported,
      needsCalibration: false,
      sensorSource: null,
    };
  });

  const absoluteActiveRef = useRef(false);
  const smoothedHeadingRef = useRef<number | null>(null);
  const unwrappedRoseRef = useRef(0);
  const unwrappedNeedleRef = useRef(initialSavedCoords ? calculateQibla(initialSavedCoords.latitude, initialSavedCoords.longitude) : 0);
  const qiblaDirectionRef = useRef<number | null>(initialSavedCoords ? calculateQibla(initialSavedCoords.latitude, initialSavedCoords.longitude) : null);
  const hasCoordsRef = useRef<boolean>(initialSavedCoords !== null);

  const applyCoords = useCallback((latitude: number, longitude: number) => {
    hasCoordsRef.current = true;
    setCoords({ latitude, longitude });
    const qibla = calculateQibla(latitude, longitude);
    const distanceKm = calculateDistanceToKaabaKm(latitude, longitude);
    qiblaDirectionRef.current = qibla;

    setState((prev) => {
      const heading = prev.compassHeading;
      const relative =
        heading !== null ? calculateRelativeQibla(qibla, heading) : qibla;
      const nextNeedle = unwrapAngle(unwrappedNeedleRef.current, relative);
      unwrappedNeedleRef.current = nextNeedle;

      return {
        ...prev,
        qiblaDirection: qibla,
        relativeQiblaAngle: relative,
        unwrappedNeedleRotation: nextNeedle,
        distanceKm,
        isAligned:
          prev.hasLiveSensor && heading !== null
            ? isAlignedWithQibla(qibla, heading)
            : false,
        isLoading: false,
        locationError: null,
      };
    });
  }, []);

  const applyHeading = useCallback(
    (
      rawHeading: number,
      source: QiblaState['sensorSource'],
      needsCalibration = false,
    ) => {
      if (!Number.isFinite(rawHeading)) return;

      const smoothed = smoothHeading(smoothedHeadingRef.current, rawHeading, 0.25);
      smoothedHeadingRef.current = smoothed;

      const nextRose = unwrapAngle(unwrappedRoseRef.current, -smoothed);
      unwrappedRoseRef.current = nextRose;

      const qibla = qiblaDirectionRef.current;
      const relative =
        qibla !== null ? calculateRelativeQibla(qibla, smoothed) : null;
      const nextNeedle =
        relative !== null
          ? unwrapAngle(unwrappedNeedleRef.current, relative)
          : unwrappedNeedleRef.current;
      unwrappedNeedleRef.current = nextNeedle;

      setState((prev) => ({
        ...prev,
        compassHeading: smoothed,
        relativeQiblaAngle: relative,
        unwrappedRoseRotation: nextRose,
        unwrappedNeedleRotation: nextNeedle,
        isAligned: qibla !== null ? isAlignedWithQibla(qibla, smoothed) : false,
        hasLiveSensor: true,
        sensorUnavailable: false,
        needsCalibration,
        sensorSource: source,
        sensorError: null,
      }));
    },
    [],
  );

  const requestLocation = useCallback(async () => {
    const savedFallback = readSavedQiblaCoords();
    setState((prev) => ({
      ...prev,
      isLoading: savedFallback === null && !hasCoordsRef.current,
      locationError: null,
    }));

    const getPos = (highAccuracy: boolean, timeoutMs: number, maxAgeMs: number) =>
      new Promise<GeolocationPosition>((resolve, reject) => {
        navigator.geolocation.getCurrentPosition(resolve, reject, {
          enableHighAccuracy: highAccuracy,
          timeout: timeoutMs,
          maximumAge: maxAgeMs,
        });
      });

    try {
      if (typeof navigator === 'undefined' || !('geolocation' in navigator)) {
        throw new Error('Geolocation not supported');
      }

      let position: GeolocationPosition;
      try {
        position = await getPos(true, 10000, 60000);
      } catch (firstErr: unknown) {
        const firstCode =
          typeof firstErr === 'object' && firstErr !== null && 'code' in firstErr
            ? Number((firstErr as { code?: unknown }).code)
            : 0;
        if (firstCode === 1) throw firstErr;
        position = await getPos(false, 10000, 300000);
      }

      const { latitude, longitude } = position.coords;
      if (Number.isFinite(latitude) && Number.isFinite(longitude)) {
        try {
          localStorage.setItem('last-location', JSON.stringify({ lat: latitude, lng: longitude }));
        } catch {
          // Ignore storage restrictions
        }
        applyCoords(latitude, longitude);
      }
    } catch (error: unknown) {
      if (savedFallback) {
        applyCoords(savedFallback.latitude, savedFallback.longitude);
        return;
      }
      setState((prev) => ({
        ...prev,
        isLoading: false,
        locationError: geolocationErrorMessage(error),
      }));
    }
  }, [applyCoords]);

  // Initial location fetch + continuous watch for location changes
  useEffect(() => {
    void requestLocation();

    if (typeof navigator === 'undefined' || !('geolocation' in navigator)) {
      return;
    }

    const watchId = navigator.geolocation.watchPosition(
      (position) => {
        applyCoords(position.coords.latitude, position.coords.longitude);
      },
      () => {
        // Initial requestLocation handles surfacing permission/availability errors
      },
      { enableHighAccuracy: true, maximumAge: 15000 },
    );

    return () => navigator.geolocation.clearWatch(watchId);
  }, [requestLocation, applyCoords]);

  // Explicit user-triggered permission request (required by iOS 13+ Safari)
  const enableCompass = useCallback(async () => {
    if (!isOrientationSupported) {
      setState((prev) => ({
        ...prev,
        isSupported: false,
        sensorUnavailable: true,
        sensorError: 'Compass orientation sensors are not supported on this device.',
      }));
      return;
    }

    if (hasRequestPermission(window.DeviceOrientationEvent)) {
      try {
        const response = await window.DeviceOrientationEvent.requestPermission();
        const granted = response === 'granted';
        setState((prev) => ({
          ...prev,
          isPermissionGranted: granted,
          sensorError: granted
            ? null
            : 'Compass permission denied. Enable Motion & Orientation access in Safari settings to use live rotation.',
        }));
      } catch {
        setState((prev) => ({
          ...prev,
          isPermissionGranted: false,
          sensorError: 'Could not request compass sensor permission.',
        }));
      }
    } else {
      setState((prev) => ({ ...prev, isPermissionGranted: true, sensorError: null }));
    }
  }, [isOrientationSupported]);

  // Automatic orientation & magnetometer tracking once permitted
  useEffect(() => {
    if (!state.isPermissionGranted || !isOrientationSupported) return;

    let receivedReading = false;
    let magnetometer: GenericMagnetometer | null = null;
    let absSensor: GenericAbsoluteOrientationSensor | null = null;

    const handleAbsolute = (event: DeviceOrientationEvent) => {
      if (event.alpha === null) return;
      receivedReading = true;
      absoluteActiveRef.current = true;
      const screenAngle = getScreenOrientationAngle();
      const heading = normalizeAngle(360 - event.alpha + screenAngle);
      applyHeading(heading, 'absolute', false);
    };

    const handleOrientation = (event: DeviceOrientationEvent) => {
      if (absoluteActiveRef.current) return;
      const webkitEvent = event as WebkitDeviceOrientationEvent;
      const screenAngle = getScreenOrientationAngle();

      if (typeof webkitEvent.webkitCompassHeading === 'number') {
        receivedReading = true;
        const accuracy = webkitEvent.webkitCompassAccuracy;
        const needsCal =
          typeof accuracy === 'number' && (accuracy < 0 || accuracy > 25);
        const heading = normalizeAngle(webkitEvent.webkitCompassHeading + screenAngle);
        applyHeading(heading, 'webkit', needsCal);
        return;
      }

      if (event.alpha !== null) {
        receivedReading = true;
        const isAbs = event.absolute === true;
        const heading = normalizeAngle(360 - event.alpha + screenAngle);
        applyHeading(heading, isAbs ? 'absolute' : 'relative', !isAbs);
      }
    };

    window.addEventListener('deviceorientationabsolute', handleAbsolute as EventListener, true);
    window.addEventListener('deviceorientation', handleOrientation, true);

    // Optional Generic Sensor API fallback (AbsoluteOrientationSensor -> Magnetometer)
    const timeoutId = window.setTimeout(() => {
      if (receivedReading) return;

      const AbsOrientationCtor = (
        window as unknown as {
          AbsoluteOrientationSensor?: new (opts?: { frequency?: number; referenceFrame?: string }) => GenericAbsoluteOrientationSensor;
        }
      ).AbsoluteOrientationSensor;

      if (typeof AbsOrientationCtor === 'function') {
        try {
          absSensor = new AbsOrientationCtor({ frequency: 15, referenceFrame: 'device' });
          const onAbsReading = () => {
            if (receivedReading || !absSensor?.quaternion || absSensor.quaternion.length < 4) return;
            const [qx, qy, qz, qw] = absSensor.quaternion;
            const sinyCosp = 2 * (qw * qz + qx * qy);
            const cosyCosp = 1 - 2 * (qy * qy + qz * qz);
            const yawDeg = (Math.atan2(sinyCosp, cosyCosp) * 180) / Math.PI;
            const screenAngle = getScreenOrientationAngle();
            const heading = normalizeAngle(-yawDeg + screenAngle);
            applyHeading(heading, 'absolute', false);
          };
          absSensor.addEventListener('reading', onAbsReading);
          absSensor.start();
          return;
        } catch {
          // Fall through to Magnetometer fallback
        }
      }

      const MagnetometerCtor = (
        window as unknown as { Magnetometer?: new (opts?: { frequency?: number }) => GenericMagnetometer }
      ).Magnetometer;

      if (typeof MagnetometerCtor === 'function') {
        try {
          magnetometer = new MagnetometerCtor({ frequency: 15 });
          const onReading = () => {
            if (receivedReading || !magnetometer) return;
            const { x, y } = magnetometer;
            if (typeof x === 'number' && typeof y === 'number') {
              const screenAngle = getScreenOrientationAngle();
              const magHeading = normalizeAngle(
                (Math.atan2(-x, y) * 180) / Math.PI + screenAngle,
              );
              applyHeading(magHeading, 'magnetometer', true);
            }
          };
          magnetometer.addEventListener('reading', onReading);
          magnetometer.start();
          return;
        } catch {
          // Blocked by permissions policy or unsupported
        }
      }

      setState((prev) =>
        prev.hasLiveSensor
          ? prev
          : { ...prev, sensorUnavailable: true },
      );
    }, sensorTimeoutMs);

    return () => {
      window.clearTimeout(timeoutId);
      window.removeEventListener('deviceorientationabsolute', handleAbsolute as EventListener, true);
      window.removeEventListener('deviceorientation', handleOrientation, true);
      try {
        absSensor?.stop();
        magnetometer?.stop();
      } catch {
        // Ignore stop errors
      }
    };
  }, [state.isPermissionGranted, isOrientationSupported, applyHeading, sensorTimeoutMs]);

  return {
    ...state,
    coords,
    requestLocation,
    enableCompass,
  };
}
