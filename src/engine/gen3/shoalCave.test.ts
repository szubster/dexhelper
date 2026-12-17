import { describe, expect, it } from 'vitest';
import { isHoennVersion } from '../saveParser/parsers/common';
import { calculateShoalCaveTide, getShoalCaveLootNote, getShoalCaveTideWindowLabel } from './shoalCave';

function makeLocalTime(hour: number, minute: number, second = 0): Date {
  return new Date(2026, 4, 15, hour, minute, second, 0);
}

describe('Shoal Cave Tide Logic (ADR 025)', () => {
  it.each([
    { hour: 0, minute: 0, tide: 'High', hours: 3, minutes: 0 },
    { hour: 2, minute: 30, tide: 'High', hours: 0, minutes: 30 },
    { hour: 2, minute: 59, tide: 'High', hours: 0, minutes: 1 },
    { hour: 3, minute: 0, tide: 'Low', hours: 6, minutes: 0 },
    { hour: 8, minute: 45, tide: 'Low', hours: 0, minutes: 15 },
    { hour: 8, minute: 59, tide: 'Low', hours: 0, minutes: 1 },
    { hour: 9, minute: 0, tide: 'High', hours: 6, minutes: 0 },
    { hour: 12, minute: 15, tide: 'High', hours: 2, minutes: 45 },
    { hour: 14, minute: 59, tide: 'High', hours: 0, minutes: 1 },
    { hour: 15, minute: 0, tide: 'Low', hours: 6, minutes: 0 },
    { hour: 18, minute: 30, tide: 'Low', hours: 2, minutes: 30 },
    { hour: 20, minute: 59, tide: 'Low', hours: 0, minutes: 1 },
    { hour: 21, minute: 0, tide: 'High', hours: 6, minutes: 0 },
    { hour: 21, minute: 15, tide: 'High', hours: 5, minutes: 45 },
    { hour: 23, minute: 30, tide: 'High', hours: 3, minutes: 30 },
  ])('computes $tide tide ($hours h $minutes m left) at $hour:$minute', ({ hour, minute, tide, hours, minutes }) => {
    const result = calculateShoalCaveTide(makeLocalTime(hour, minute));
    expect(result).toEqual({
      tide,
      hoursUntilNextTide: hours,
      minutesUntilNextTide: minutes,
    });
  });

  it('returns window labels and loot notes for both tides', () => {
    expect(getShoalCaveTideWindowLabel('High')).toContain('09:00');
    expect(getShoalCaveTideWindowLabel('Low')).toContain('03:00');
    expect(getShoalCaveLootNote('High')).toContain('Shoal Shells');
    expect(getShoalCaveLootNote('Low')).toContain('Shoal Salt');
  });

  it('identifies Hoenn Gen 3 versions accurately', () => {
    expect(isHoennVersion('ruby')).toBe(true);
    expect(isHoennVersion('sapphire')).toBe(true);
    expect(isHoennVersion('emerald')).toBe(true);
    expect(isHoennVersion('firered')).toBe(false);
    expect(isHoennVersion('leafgreen')).toBe(false);
    expect(isHoennVersion('crystal')).toBe(false);
    expect(isHoennVersion('unknown')).toBe(false);
  });
});
