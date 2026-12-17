const SHOAL_CAVE_TIDE_PERIOD_HOURS = 6;
const SHOAL_CAVE_CYCLE_OFFSET_HOURS = 3;
const MINUTES_PER_HOUR = 60;
const HOURS_PER_DAY = 24;
const MINUTES_PER_DAY = HOURS_PER_DAY * MINUTES_PER_HOUR;
const MINUTES_PER_TIDE_PERIOD = SHOAL_CAVE_TIDE_PERIOD_HOURS * MINUTES_PER_HOUR;
const CYCLE_OFFSET_MINUTES = SHOAL_CAVE_CYCLE_OFFSET_HOURS * MINUTES_PER_HOUR;

export type ShoalCaveTide = 'High' | 'Low';

export interface ShoalCaveTideState {
  tide: ShoalCaveTide;
  hoursUntilNextTide: number;
  minutesUntilNextTide: number;
}

/**
 * Computes the current Shoal Cave tide state from a host or user-overridden Date (ADR 025).
 *
 * Gen 3 Hoenn (Ruby / Sapphire / Emerald) 6-hour tide schedule:
 * - Low Tide:  03:00–08:59 and 15:00–20:59 (Shoal Salt & icy Snorunt room)
 * - High Tide: 09:00–14:59 and 21:00–02:59 (Shoal Shells)
 */
export function calculateShoalCaveTide(date: Date): ShoalCaveTideState {
  const totalMinutes = date.getHours() * MINUTES_PER_HOUR + date.getMinutes();
  const shiftedMinutes = (totalMinutes - CYCLE_OFFSET_MINUTES + MINUTES_PER_DAY) % MINUTES_PER_DAY;
  const windowIndex = Math.floor(shiftedMinutes / MINUTES_PER_TIDE_PERIOD);
  const tide: ShoalCaveTide = windowIndex % 2 === 0 ? 'Low' : 'High';

  const minutesIntoWindow = shiftedMinutes % MINUTES_PER_TIDE_PERIOD;
  const minutesRemaining = MINUTES_PER_TIDE_PERIOD - minutesIntoWindow;

  return {
    tide,
    hoursUntilNextTide: Math.floor(minutesRemaining / MINUTES_PER_HOUR),
    minutesUntilNextTide: minutesRemaining % MINUTES_PER_HOUR,
  };
}

export function getShoalCaveTideWindowLabel(tide: ShoalCaveTide): string {
  return tide === 'High' ? '09:00–14:59 / 21:00–02:59' : '03:00–08:59 / 15:00–20:59';
}

export function getShoalCaveLootNote(tide: ShoalCaveTide): string {
  return tide === 'High'
    ? 'Shoal Shells accessible (4 Shells + 4 Salts = Shell Bell)'
    : 'Shoal Salt & Snorunt ice room accessible (4 Shells + 4 Salts = Shell Bell)';
}
