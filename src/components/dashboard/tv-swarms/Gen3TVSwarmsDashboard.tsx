import { TacticalLed } from '@dexhelper/ui';
import { useQuery } from '@tanstack/react-query';
import React from 'react';
import { useTimeOverride } from '../../../contexts/TimeOverrideContext';
import { pokeDB } from '../../../db/PokeDB';
import {
  formatGen3LocationName,
  getGen3LocationId,
  getScheduledPokeNews,
  summarizeGen3TVShows,
} from '../../../engine/gen3/tvSwarms';
import { type Gen3SaveData, isHoennVersion } from '../../../engine/saveParser/parsers/common';
import { cn } from '../../../utils/cn';
import { DataPoint } from '../../DataPoint';
import { TacticalHeaderDivider } from '../../TacticalHeaderDivider';
import { TacticalPanel } from '../../TacticalPanel';
import { TelemetryDecoration } from '../../TelemetryDecoration';

export interface Gen3TVSwarmsDashboardProps {
  saveData: Gen3SaveData;
}

export const Gen3TVSwarmsDashboard = React.memo(({ saveData }: Gen3TVSwarmsDashboardProps) => {
  const { state } = useTimeOverride();
  const isHoenn = isHoennVersion(saveData.gameVersion);
  const swarm = isHoenn ? saveData.gen3ActiveSwarm : undefined;
  const moveSlots = (swarm?.moves ?? []).map((moveId, slot) => ({ slot, moveId })).filter((entry) => entry.moveId > 0);

  const { data: swarmMeta } = useQuery({
    queryKey: [
      'gen3-swarm-meta',
      swarm?.speciesId,
      swarm?.mapGroup,
      swarm?.mapId,
      moveSlots.map((m) => m.moveId).join(','),
    ],
    queryFn: async () => {
      if (!swarm) return null;
      const [pokemon, location, movesResult] = await Promise.all([
        pokeDB.getPokemon(swarm.speciesId).catch(() => undefined),
        pokeDB.getLocation(getGen3LocationId(swarm.mapGroup, swarm.mapId)).catch(() => undefined),
        moveSlots.length > 0
          ? pokeDB.getMovesBulk(moveSlots.map((m) => m.moveId)).catch(() => [])
          : Promise.resolve([]),
      ]);
      return {
        speciesName: pokemon?.n?.toUpperCase(),
        locationName: location?.n ? formatGen3LocationName(location.n) : undefined,
        moves: moveSlots.map(({ slot, moveId }, i) => {
          const entry = movesResult[i];
          return {
            slot,
            moveId,
            name: entry && !(entry instanceof Error) && entry.name ? entry.name : `Move #${moveId}`,
          };
        }),
      };
    },
    enabled: Boolean(swarm),
  });

  if (!isHoenn) return null;

  const scheduledNews = getScheduledPokeNews(saveData.gen3PokeNews);
  const tvSummary = summarizeGen3TVShows(saveData.gen3TVShows, saveData.gen3MixRecords);
  const swarmMoves =
    swarmMeta?.moves ?? moveSlots.map(({ slot, moveId }) => ({ slot, moveId, name: `Move #${moveId}` }));

  return (
    <TacticalPanel
      className="mt-4 flex flex-col gap-4 border-t-2 border-[var(--theme-primary)]/50 p-4 pt-6 font-mono text-zinc-100"
      aria-label="Gen 3 TV and Swarms Tracker"
      data-testid="gen3-tv-swarms-dashboard"
    >
      <TelemetryDecoration label="SYS.HOENN_TV_SWARMS" className="-top-[17px] left-[-1px]" />

      <div className="z-10 flex flex-wrap items-center justify-between gap-2 border-b border-dashed border-zinc-800 pb-3">
        <div className="flex flex-col">
          <h2 className="tactical-text text-lg text-white">HOENN TV &amp; SWARMS</h2>
          <span className="text-[10px] tracking-wider text-zinc-500" data-testid="tv-swarms-clock-ref">
            ADR-025 Reference Day: {state.effectiveDay} ({state.isOverridden ? 'Manual Override' : 'Host Clock'}) —
            SaveBlock1 Section 3
          </span>
        </div>
        <div className="flex items-center gap-2">
          <div className="relative h-4 w-4">
            <TacticalLed variant={swarm ? 'emerald' : 'amber'} pipe={false} position="top-1/2" />
          </div>
          <span className={cn('tactical-text text-xs font-bold', swarm ? 'text-emerald-400' : 'text-zinc-400')}>
            {swarm ? '[SWARM ACTIVE]' : '[NO ACTIVE SWARM]'}
          </span>
        </div>
      </div>

      <div className="z-10 grid grid-cols-1 gap-4 lg:grid-cols-2">
        <TacticalPanel className="p-4" data-testid="tv-swarm-card">
          <TacticalHeaderDivider className="mb-4">
            <h3 className="tactical-text text-xs font-black text-zinc-400">Active Mass Outbreak</h3>
            <span className="text-[10px] text-zinc-500 uppercase">TVSHOW_MASS_OUTBREAK</span>
          </TacticalHeaderDivider>
          {swarm ? (
            <div className="flex flex-col gap-4">
              <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
                <DataPoint
                  label="Species"
                  value={swarmMeta?.speciesName ?? `SPECIES #${swarm.speciesId}`}
                  valueClassName="text-[var(--theme-primary)]"
                />
                <DataPoint
                  label="Location"
                  value={
                    swarmMeta?.locationName
                      ? `${swarmMeta.locationName} (G:${swarm.mapGroup} M:${swarm.mapId})`
                      : `Group ${swarm.mapGroup} / Map ${swarm.mapId}`
                  }
                />
                <DataPoint label="Level" value={swarm.level ? `Lv. ${swarm.level}` : '—'} />
                <DataPoint
                  label="Encounter Rate"
                  value={swarm.probability !== undefined ? `${swarm.probability}%` : '—'}
                />
                <DataPoint label="Countdown" value={`${swarm.daysRemaining}d`} />
              </div>
              {swarmMoves.length > 0 && (
                <div className="border-t border-dashed border-zinc-800 pt-3">
                  <span className="tactical-text mb-2 block text-[10px] text-zinc-500">Outbreak Moveset</span>
                  <div className="flex flex-wrap gap-2">
                    {swarmMoves.map((move) => (
                      <span
                        key={`move-${move.slot}-${move.moveId}`}
                        className="border border-dashed border-zinc-700 bg-zinc-900/70 px-2 py-0.5 text-[11px] text-zinc-200 uppercase"
                      >
                        {move.name}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div className="border border-dashed border-zinc-800 bg-zinc-950/60 p-4 text-xs text-zinc-500 uppercase">
              No active Mass Outbreak detected in SaveBlock1 TV slots.
            </div>
          )}
        </TacticalPanel>

        <TacticalPanel className="p-4" data-testid="tv-pokenews-card">
          <TacticalHeaderDivider className="mb-4">
            <h3 className="tactical-text text-xs font-black text-zinc-400">PokéNews Schedule</h3>
            <span className="text-[10px] text-zinc-500 uppercase">{scheduledNews.length} Scheduled</span>
          </TacticalHeaderDivider>
          {scheduledNews.length > 0 ? (
            <ul className="flex flex-col gap-2">
              {scheduledNews.map((item) => (
                <li
                  key={`pokenews-${item.slotIndex}-${item.kind}`}
                  className="flex flex-col gap-1 border border-dashed border-zinc-800 bg-zinc-950/50 p-3"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-bold text-zinc-100">{item.label}</span>
                    <div className="flex items-center gap-2 text-[10px] font-bold">
                      <span className={item.status === 'ACTIVE' ? 'text-emerald-400' : 'text-amber-400'}>
                        [{item.status}]
                      </span>
                      <span className="text-zinc-400">
                        {item.status === 'ACTIVE' || item.dayCountdown === 0 ? 'TODAY' : `IN ${item.dayCountdown}D`}
                      </span>
                    </div>
                  </div>
                  <span className="text-[11px] text-zinc-400">{item.description}</span>
                </li>
              ))}
            </ul>
          ) : (
            <div className="border border-dashed border-zinc-800 bg-zinc-950/60 p-4 text-xs text-zinc-500 uppercase">
              No active or upcoming PokéNews events in save.
            </div>
          )}
        </TacticalPanel>
      </div>

      <TacticalPanel className="z-10 p-4" data-testid="tv-broadcasts-card">
        <TacticalHeaderDivider className="mb-4">
          <h3 className="tactical-text text-xs font-black text-zinc-400">TV Broadcast Slots &amp; Mix Records</h3>
          <span className="text-[10px] text-zinc-500 uppercase">25-Slot TV Buffer</span>
        </TacticalHeaderDivider>
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
          <DataPoint label="Populated Slots" value={tvSummary.totalBroadcasts} />
          <DataPoint label="Active Broadcasts" value={tvSummary.activeBroadcasts} />
          <DataPoint label="Normal Shows" value={tvSummary.normalShowsCount} />
          <DataPoint label="Mix Records" value={tvSummary.mixRecordCount} />
        </div>
        {tvSummary.mixRecords.length > 0 && (
          <div className="mt-4 border-t border-dashed border-zinc-800 pt-3">
            <span className="tactical-text mb-2 block text-[10px] text-zinc-500">Inherited Mix Record Shows</span>
            <div className="flex flex-wrap gap-2">
              {tvSummary.mixRecords.map((record) => (
                <span
                  key={`mix-${record.slotIndex}-${record.kind}`}
                  className={cn(
                    'border border-dashed px-2 py-1 text-[11px]',
                    record.active
                      ? 'border-emerald-500/50 bg-emerald-950/30 text-emerald-300'
                      : 'border-zinc-700 bg-zinc-900/60 text-zinc-300',
                  )}
                >
                  {record.label} {record.active ? '[ACTIVE]' : '[QUEUED]'}
                </span>
              ))}
            </div>
          </div>
        )}
      </TacticalPanel>
    </TacticalPanel>
  );
});
