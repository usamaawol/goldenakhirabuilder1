/**
 * Qibla Calculation & Compass Angle Utilities
 *
 * Kaaba Coordinates (Masjid al-Haram, Makkah):
 * Latitude: 21.422487° N, Longitude: 39.826206° E
 */

export const KAABA_LAT = 21.422487;
export const KAABA_LNG = 39.826206;

/**
 * Normalizes any angle in degrees into [0, 360).
 */
export function normalizeAngle(degrees: number): number {
  if (!Number.isFinite(degrees)) return 0;
  const normalized = ((degrees % 360) + 360) % 360;
  return normalized === 360 ? 0 : normalized;
}

/**
 * Returns the signed shortest angular difference from `fromDeg` to `toDeg` in [-180, 180).
 */
export function shortestAngleDelta(fromDeg: number, toDeg: number): number {
  const from = normalizeAngle(fromDeg);
  const to = normalizeAngle(toDeg);
  return ((to - from + 540) % 360) - 180;
}

/**
 * Unwraps a target angle relative to a previous continuous angle so CSS rotations
 * take the shortest path across the 0/360 boundary without spinning backwards.
 */
export function unwrapAngle(previousContinuous: number, nextNormalized: number): number {
  const delta = shortestAngleDelta(previousContinuous, nextNormalized);
  return previousContinuous + delta;
}

/**
 * Smooths a noisy compass heading using circular exponential moving average.
 */
export function smoothHeading(
  previousHeading: number | null,
  rawHeading: number,
  alpha = 0.25,
): number {
  const next = normalizeAngle(rawHeading);
  if (previousHeading === null || !Number.isFinite(previousHeading)) return next;
  const delta = shortestAngleDelta(previousHeading, next);
  return normalizeAngle(previousHeading + delta * alpha);
}

/**
 * Calculates the initial great-circle bearing (0–360° from True North)
 * from the given coordinates to the Kaaba in Makkah.
 */
export function calculateQibla(latitude: number, longitude: number): number {
  const phi1 = toRadians(latitude);
  const phi2 = toRadians(KAABA_LAT);
  const deltaLambda = toRadians(KAABA_LNG - longitude);

  const y = Math.sin(deltaLambda) * Math.cos(phi2);
  const x =
    Math.cos(phi1) * Math.sin(phi2) -
    Math.sin(phi1) * Math.cos(phi2) * Math.cos(deltaLambda);

  const bearing = toDegrees(Math.atan2(y, x));
  return normalizeAngle(bearing);
}

/**
 * Calculates the Qibla pointer angle relative to the device's current heading:
 * relativeQiblaAngle = normalizeAngle(qiblaBearing - deviceHeading)
 */
export function calculateRelativeQibla(qiblaBearing: number, deviceHeading: number): number {
  return normalizeAngle(qiblaBearing - deviceHeading);
}

/**
 * Returns true if the device heading is aligned with the Qibla bearing within tolerance.
 */
export function isAlignedWithQibla(
  qiblaBearing: number,
  deviceHeading: number,
  toleranceDegrees = 5,
): boolean {
  return Math.abs(shortestAngleDelta(deviceHeading, qiblaBearing)) <= toleranceDegrees;
}

/**
 * Calculates great-circle distance in kilometers from the given coordinates to the Kaaba.
 */
export function calculateDistanceToKaabaKm(latitude: number, longitude: number): number {
  const R = 6371;
  const dLat = toRadians(KAABA_LAT - latitude);
  const dLon = toRadians(KAABA_LNG - longitude);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRadians(latitude)) *
      Math.cos(toRadians(KAABA_LAT)) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.round(R * c);
}

function toRadians(degrees: number): number {
  return (degrees * Math.PI) / 180;
}

function toDegrees(radians: number): number {
  return (radians * 180) / Math.PI;
}
