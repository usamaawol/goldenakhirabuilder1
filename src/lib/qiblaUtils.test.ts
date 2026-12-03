import { describe, expect, it } from 'vitest';
import {
  KAABA_LAT,
  KAABA_LNG,
  calculateDistanceToKaabaKm,
  calculateQibla,
  calculateRelativeQibla,
  isAlignedWithQibla,
  normalizeAngle,
  shortestAngleDelta,
  smoothHeading,
  unwrapAngle,
} from './qiblaUtils';

describe('qiblaUtils', () => {
  it('uses exact Kaaba coordinates', () => {
    expect(KAABA_LAT).toBe(21.422487);
    expect(KAABA_LNG).toBe(39.826206);
  });

  it('normalizes angles across 0/360 boundaries', () => {
    expect(normalizeAngle(0)).toBe(0);
    expect(normalizeAngle(360)).toBe(0);
    expect(normalizeAngle(725)).toBe(5);
    expect(normalizeAngle(-30)).toBe(330);
    expect(normalizeAngle(-360)).toBe(0);
  });

  it('computes shortest signed angle delta across 0/360 wraparound', () => {
    expect(shortestAngleDelta(350, 10)).toBe(20);
    expect(shortestAngleDelta(10, 350)).toBe(-20);
    expect(shortestAngleDelta(0, 180)).toBe(-180);
    expect(shortestAngleDelta(90, 90)).toBe(0);
  });

  it('unwraps continuous rotation without backward 360 jumps', () => {
    const step1 = unwrapAngle(355, 5);
    expect(step1).toBe(365);
    const step2 = unwrapAngle(step1, 350);
    expect(step2).toBe(350);
  });

  it('smooths headings circularly across 0/360', () => {
    const smoothed = smoothHeading(358, 2, 0.5);
    expect(smoothed).toBeCloseTo(0, 5);
  });

  it('calculates accurate great-circle Qibla bearings for global cities', () => {
    // London (~118.99°)
    expect(calculateQibla(51.5074, -0.1278)).toBeCloseTo(118.99, 0);
    // New York (~58.48°)
    expect(calculateQibla(40.7128, -74.006)).toBeCloseTo(58.48, 0);
    // Jakarta (~295.15°)
    expect(calculateQibla(-6.2088, 106.8456)).toBeCloseTo(295.15, 0);
    // Addis Ababa (~4.6°)
    expect(calculateQibla(9.032, 38.7469)).toBeCloseTo(4.6, 0);
  });

  it('calculates relative Qibla angle for North, East, South, and West headings', () => {
    const qibla = 120; // ESE
    expect(calculateRelativeQibla(qibla, 0)).toBe(120);   // Facing North -> Qibla at 120°
    expect(calculateRelativeQibla(qibla, 90)).toBe(30);   // Facing East -> Qibla at 30°
    expect(calculateRelativeQibla(qibla, 180)).toBe(300); // Facing South -> Qibla at 300° (-60°)
    expect(calculateRelativeQibla(qibla, 270)).toBe(210); // Facing West -> Qibla at 210°
    expect(calculateRelativeQibla(qibla, 120)).toBe(0);   // Facing Qibla -> 0°
  });

  it('detects Qibla alignment across 0/360 wraparound', () => {
    expect(isAlignedWithQibla(2, 359, 5)).toBe(true);
    expect(isAlignedWithQibla(358, 2, 5)).toBe(true);
    expect(isAlignedWithQibla(120, 114, 5)).toBe(false);
  });

  it('calculates distance to Kaaba in km', () => {
    expect(calculateDistanceToKaabaKm(21.422487, 39.826206)).toBe(0);
    expect(calculateDistanceToKaabaKm(51.5074, -0.1278)).toBeGreaterThan(4700);
  });
});
