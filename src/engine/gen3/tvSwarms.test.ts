import { describe, expect, it } from 'vitest';
import { formatGen3LocationName, getGen3LocationId, getScheduledPokeNews, summarizeGen3TVShows } from './tvSwarms';

describe('Gen 3 TV Shows, PokéNews & Swarms Logic', () => {
  it('encodes Gen 3 locations into PokeDB namespace 3 and formats names', () => {
    expect(getGen3LocationId(0, 0)).toBe(196608);
    expect(getGen3LocationId(0, 17)).toBe(196625);
    expect(formatGen3LocationName('Route102')).toBe('Route 102');
    expect(formatGen3LocationName('EverGrandeCity')).toBe('Ever Grande City');
    expect(formatGen3LocationName('route-114')).toBe('route 114');
  });

  it('filters inactive PokéNews and sorts ACTIVE before UPCOMING by countdown', () => {
    expect(getScheduledPokeNews(undefined)).toEqual([]);
    expect(getScheduledPokeNews([{ kind: 2, state: 0, dayCountdown: 3 }])).toEqual([]);

    const result = getScheduledPokeNews([
      { kind: 3, state: 1, dayCountdown: 3 },
      { kind: 2, state: 1, dayCountdown: 1 },
      { kind: 1, state: 2, dayCountdown: 0 },
      { kind: 4, state: 0, dayCountdown: 2 },
      { kind: 9, state: 1, dayCountdown: 5 },
    ]);

    expect(result.map((e) => [e.slotIndex, e.kind, e.status, e.label, e.dayCountdown])).toEqual([
      [2, 1, 'ACTIVE', 'Slateport Energy Guru Sale', 0],
      [1, 2, 'UPCOMING', 'Mauville Game Corner Service Day', 1],
      [0, 3, 'UPCOMING', 'Lilycove Dept. Store Clearance Sale', 3],
      [4, 9, 'UPCOMING', 'PokéNews Event #9', 5],
    ]);
  });

  it('summarizes normal shows, active/queued mix records, and empty fallback', () => {
    expect(summarizeGen3TVShows(undefined, undefined)).toEqual({
      totalBroadcasts: 0,
      activeBroadcasts: 0,
      normalShowsCount: 0,
      mixRecordCount: 0,
      mixRecords: [],
    });

    const summary = summarizeGen3TVShows(
      [
        { kind: 5, active: true, itemOffset: 0 },
        { kind: 7, active: false, itemOffset: 36 },
        { kind: 21, active: false, itemOffset: 72 },
        { kind: 28, active: true, itemOffset: 108 },
      ],
      [],
    );
    expect(summary).toEqual({
      totalBroadcasts: 4,
      activeBroadcasts: 2,
      normalShowsCount: 2,
      mixRecordCount: 2,
      mixRecords: [
        { slotIndex: 2, kind: 21, label: 'Pokémon Today (Caught)', active: false },
        { slotIndex: 3, kind: 28, label: 'Mix Record #28', active: true },
      ],
    });

    const fallback = summarizeGen3TVShows(undefined, [{ kind: 24, active: true }]);
    expect(fallback.totalBroadcasts).toBe(1);
    expect(fallback.mixRecords).toEqual([{ slotIndex: 0, kind: 24, label: 'Fishing Advice', active: true }]);
  });
});
