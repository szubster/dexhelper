import type { Gen3MixRecord, Gen3PokeNews, Gen3TVShow } from '../saveParser/parsers/common';

const GEN3_LOCATION_NAMESPACE = 3;
const POKENEWS_STATE_INACTIVE = 0;
const POKENEWS_STATE_ACTIVE = 2;
const TVSHOW_NORMAL_MAX = 20;
const TVSHOW_MIX_RECORD_MIN = 21;
const TVSHOW_MIX_RECORD_MAX = 40;

const POKENEWS_CATALOG: Record<number, { label: string; description: string }> = {
  1: { label: 'Slateport Energy Guru Sale', description: 'Vitamin discounts available at Slateport Market' },
  2: { label: 'Mauville Game Corner Service Day', description: 'Boosted roulette payouts at Mauville Game Corner' },
  3: {
    label: 'Lilycove Dept. Store Clearance Sale',
    description: 'Rooftop clearance sale for rare Secret Base decorations',
  },
  4: {
    label: 'Blend Master Appearance',
    description: 'Blend Master visits Lilycove Contest Hall for Gold Pokéblocks',
  },
};

const KNOWN_TVSHOW_LABELS: Record<number, string> = {
  21: 'Pokémon Today (Caught)',
  22: 'Smart Shopper',
  23: 'Pokémon Today (Failed)',
  24: 'Fishing Advice',
  25: 'World of Masters',
  31: 'Secret Base Visit',
  33: 'Battle Seminar',
};

const isMixRecordKind = (kind: number) => kind >= TVSHOW_MIX_RECORD_MIN && kind <= TVSHOW_MIX_RECORD_MAX;

const getMixRecordLabel = (kind: number) => KNOWN_TVSHOW_LABELS[kind] ?? `Mix Record #${kind}`;

const mapMixRecords = (items: readonly { kind: number; active: boolean }[]) =>
  items.flatMap((item, slotIndex) =>
    isMixRecordKind(item.kind)
      ? [{ slotIndex, kind: item.kind, label: getMixRecordLabel(item.kind), active: item.active }]
      : [],
  );

export function getGen3LocationId(mapGroup: number, mapId: number): number {
  return (GEN3_LOCATION_NAMESPACE << 16) | ((mapGroup & 0xff) << 8) | (mapId & 0xff);
}

export function formatGen3LocationName(rawName: string): string {
  return rawName
    .replace(/([a-z])([A-Z0-9])/g, '$1 $2')
    .replace(/([A-Z])([A-Z][a-z])/g, '$1 $2')
    .replace(/[-_]+/g, ' ')
    .trim();
}

export function getScheduledPokeNews(entries: readonly Gen3PokeNews[] | undefined) {
  if (!entries?.length) return [];

  return entries
    .flatMap((entry, slotIndex) => {
      if (entry.kind === 0 || entry.state === POKENEWS_STATE_INACTIVE) return [];
      const catalog = POKENEWS_CATALOG[entry.kind];
      return [
        {
          slotIndex,
          kind: entry.kind,
          state: entry.state,
          status: entry.state === POKENEWS_STATE_ACTIVE ? ('ACTIVE' as const) : ('UPCOMING' as const),
          label: catalog?.label ?? `PokéNews Event #${entry.kind}`,
          description: catalog?.description ?? 'Scheduled Hoenn broadcast event',
          dayCountdown: entry.dayCountdown,
        },
      ];
    })
    .sort((a, b) => b.state - a.state || a.dayCountdown - b.dayCountdown || a.kind - b.kind);
}

export function summarizeGen3TVShows(
  tvShows: readonly Gen3TVShow[] | undefined,
  mixRecords: readonly Gen3MixRecord[] | undefined,
) {
  const validShows = (tvShows ?? []).filter((show) => show.kind !== 0);
  const activeBroadcasts = validShows.filter((show) => show.active).length;
  const normalShowsCount = validShows.filter((show) => show.kind >= 1 && show.kind <= TVSHOW_NORMAL_MAX).length;

  const fromShows = mapMixRecords(validShows);
  const fromRecords = mapMixRecords(mixRecords ?? []);
  const resolvedMixRecords = fromShows.length >= fromRecords.length ? fromShows : fromRecords;

  return {
    totalBroadcasts: validShows.length || resolvedMixRecords.length,
    activeBroadcasts,
    normalShowsCount,
    mixRecordCount: resolvedMixRecords.length,
    mixRecords: resolvedMixRecords,
  };
}
