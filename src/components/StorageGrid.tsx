import { PokerusBadge, ScanlineOverlay, ShinyBadge, TacticalBadge } from '@dexhelper/ui';
import { useNavigate } from '@tanstack/react-router';
import { useVirtualizer } from '@tanstack/react-virtual';
import { Skull } from 'lucide-react';
import React, { useEffect, useState } from 'react';
import { useParsedSaveData } from '../contexts/EmulatorContext';
import { useBoxHighlight } from '../contexts/pc-box/HighlightContext';
import { NATURES } from '../engine/gen3/nature';
import type { PokemonInstance } from '../engine/saveParser/index';
import { cn } from '../utils/cn';
import { getGenerationConfig } from '../utils/generationConfig';
import { getTimeCapsuleValidation } from '../utils/timeCapsule';
import { CapacitySegmentedBar } from './CapacitySegmentedBar';
import { HexStreamDecoration } from './HexStreamDecoration';
import { HoverScanner } from './HoverScanner';
import { LcdGrid } from './LcdGrid';
import { type LocationMatchSummary, MultiBoxSearchBar } from './pc-box/search/MultiBoxSearchBar';
import { PokemonSprite } from './pokemon/PokemonSprite';
import { RackHandle } from './RackHandle';
import { TacticalCard } from './TacticalCard';
import { TacticalPanel } from './TacticalPanel';
import { TargetingRings } from './TargetingRings';
import { TargetLockOverlay } from './TargetLockOverlay';

function formatHighlightTelemetry(p: PokemonInstance): string | null {
  const parts: string[] = [];
  if (p.ivs) {
    const total = p.ivs.hp + p.ivs.atk + p.ivs.def + p.ivs.spatk + p.ivs.spdef + p.ivs.spd;
    parts.push(`IV:${total}`);
  } else if (p.dvs) {
    const total = p.dvs.hp + p.dvs.atk + p.dvs.def + p.dvs.spd + p.dvs.spc;
    parts.push(`DV:${total}`);
  }
  if (p.nature !== undefined) {
    const nature = NATURES[p.nature];
    if (nature) {
      parts.push(nature.slice(0, 3).toUpperCase());
    }
  }
  return parts.length > 0 ? parts.join(' ') : null;
}

export const StorageCard = React.memo(
  ({
    p,
    pokemon,
    location,
    generation,
    onNavigate,
    isDead,
    isDimmed,
    isHighlighted,
    timeCapsuleValidation,
  }: {
    p: PokemonInstance;
    pokemon: { id: number; name: string };
    location: string;
    generation: number;
    onNavigate: (id: number) => void;
    isDead?: boolean;
    isDimmed?: boolean;
    isHighlighted?: boolean;
    timeCapsuleValidation?: { isEligible: boolean; reason?: string } | undefined;
  }) => {
    const handleClick = React.useCallback(() => onNavigate(pokemon.id), [onNavigate, pokemon.id]);

    let variant: 'storage-default' | 'storage-emerald' | 'storage-amber' | 'storage-red' | 'storage-cyan' =
      'storage-default';
    if (isDead) {
      variant = 'storage-red';
    } else if (p.isShiny) {
      variant = 'storage-amber';
    } else if (p.isShinyCarrier) {
      variant = 'storage-cyan';
    } else if (location === 'Party') {
      variant = 'storage-red';
    } else {
      variant = 'storage-emerald';
    }

    const matchState: 'neutral' | 'highlighted' | 'dimmed' = isDimmed
      ? 'dimmed'
      : isHighlighted
        ? 'highlighted'
        : 'neutral';

    const highlightTelemetry = isHighlighted ? formatHighlightTelemetry(p) : null;
    const hasDistinctNickname = Boolean(p.nickname) && p.nickname?.toLowerCase() !== pokemon.name.toLowerCase();

    return (
      <TacticalCard
        ariaLabel={`View details for ${pokemon.name} in ${location}`}
        title={`View details for ${pokemon.name} in ${location}`}
        onClick={handleClick}
        variant={variant}
        matchState={matchState}
        className={cn(
          'min-h-16 !p-0',
          isDimmed && 'pointer-events-none opacity-20 grayscale',
          isHighlighted &&
            '!border-cyan-400 !bg-cyan-950/30 shadow-[0_0_16px_rgba(34,211,238,0.35)] ring-1 ring-cyan-400/70',
        )}
      >
        <div className="group/card relative flex h-full w-full flex-col">
          {/* Sprite Container - Top Side */}
          <div className="relative flex aspect-square w-full shrink-0 items-center justify-center overflow-hidden border-b border-dashed border-zinc-800 bg-black/40 transition-colors duration-500 group-hover:bg-black/60">
            {/* Target overlay */}
            <TargetLockOverlay />

            <LcdGrid className="opacity-[0.05]" />
            <HoverScanner />

            {/* Massive Faded ID Background */}
            <div className="pointer-events-none absolute inset-0 flex items-center justify-center opacity-0 transition-opacity duration-500 group-hover/card:opacity-100">
              <span className="font-display text-[4rem] leading-none font-black text-cyan-500/10 italic select-none">
                {pokemon.id.toString().padStart(3, '0')}
              </span>
            </div>

            {/* Matrix Targeting Ring (Appears on Hover) */}
            <TargetingRings />

            <PokemonSprite
              pokemonId={pokemon.id}
              generation={generation}
              isShiny={p.isShiny}
              alt={pokemon.name}
              className={`z-10 h-[60%] w-[60%] object-contain drop-shadow-[0_0_15px_rgba(255,255,255,0.1)] transition-transform duration-500 group-hover/card:scale-110 group-hover/card:drop-shadow-[0_0_20px_rgba(34,211,238,0.3)] ${isDead ? 'opacity-50 grayscale' : ''}`}
            />
            {isDead && (
              <Skull
                size={32}
                className="pointer-events-none absolute inset-0 z-20 m-auto text-red-500/50 drop-shadow-md"
              />
            )}

            {/* Extra intense scanline on hover */}
            <ScanlineOverlay opacityClass="opacity-20 group-hover/card:opacity-40" />

            {isHighlighted && (
              <div
                data-testid="match-highlight-badge"
                className="absolute top-1 left-1 z-30 rounded-none border border-cyan-400 bg-cyan-950/90 px-1 py-0.5 font-mono text-[8px] leading-none font-black tracking-widest text-cyan-300 uppercase shadow-[0_0_8px_rgba(34,211,238,0.6)]"
              >
                MATCH
              </div>
            )}

            {highlightTelemetry && (
              <div
                data-testid="match-telemetry-badge"
                className="absolute bottom-1 left-1 z-30 rounded-none border border-dashed border-cyan-500/60 bg-black/85 px-1 py-0.5 font-mono text-[8px] leading-none text-cyan-300 uppercase"
              >
                {highlightTelemetry}
              </div>
            )}

            <div className="absolute top-1 right-1 z-30">
              {p.pokerus && p.pokerus.strain > 0 && <PokerusBadge strain={p.pokerus.strain} />}
              <ShinyBadge isShiny={p.isShiny || false} isShinyCarrier={p.isShinyCarrier || false} size="sm" />
            </div>
          </div>

          {/* Data Container - Bottom Side */}
          <div className="relative flex flex-1 flex-col justify-between overflow-hidden p-2">
            {/* Data stream overlay on hover */}
            <div className="pointer-events-none absolute inset-0 z-0 flex flex-col justify-end p-1 opacity-0 transition-opacity duration-300 group-hover/card:opacity-[0.03]">
              <HexStreamDecoration active={true} />
            </div>

            <div className="relative z-10 flex flex-col gap-1">
              <div className="flex items-center justify-between gap-1">
                <span className="font-mono text-[8px] tracking-widest text-zinc-500 uppercase sm:text-[10px]">
                  LV.{p.level.toString().padStart(3, '0')}
                </span>
                {p.otName && (
                  <span className="truncate font-mono text-[8px] text-zinc-600 sm:text-[10px]">
                    <span aria-hidden="true">[</span>
                    {p.otName}
                    <span aria-hidden="true">]</span>
                  </span>
                )}
              </div>
              <h3 className="truncate font-mono text-sm font-bold tracking-tight text-white uppercase sm:text-base">
                {pokemon.name}
              </h3>
              {hasDistinctNickname && (
                <span className="truncate font-mono text-[9px] tracking-wider text-cyan-400/80 uppercase">
                  "{p.nickname}"
                </span>
              )}
            </div>

            {timeCapsuleValidation && (
              <div className="mt-1 flex justify-end">
                {timeCapsuleValidation.isEligible ? (
                  <TacticalBadge
                    variant="emerald"
                    className="rounded-none px-1.5 py-0.5 font-mono text-[8px] leading-none sm:text-[10px]"
                  >
                    <span aria-hidden="true">[ </span>READY<span aria-hidden="true"> ]</span>
                  </TacticalBadge>
                ) : (
                  <TacticalBadge
                    variant="red"
                    className="rounded-none px-1.5 py-0.5 font-mono text-[8px] leading-none sm:text-[10px]"
                    title={timeCapsuleValidation.reason}
                  >
                    <span aria-hidden="true">[ </span>ERR<span aria-hidden="true"> ]</span>
                  </TacticalBadge>
                )}
              </div>
            )}
          </div>
        </div>
      </TacticalCard>
    );
  },
);

export interface StorageGridProps {
  pokemonList: readonly { id: number; name: string; genderRate?: number | undefined }[];
  mode?: 'storage' | 'analyzer' | undefined;
  headerActions?: React.ReactNode;
}

// ⚡ Bolt: Wrapped StorageGrid in React.memo and memoized storageLocations array creation to prevent
// unnecessary re-renders and eliminate array allocations on every render pass.
export const StorageGrid = React.memo(function StorageGrid({
  pokemonList,
  mode = 'storage',
  headerActions,
}: StorageGridProps) {
  const saveData = useParsedSaveData();
  const navigate = useNavigate();
  const { isHighlighted, isSearchActive } = useBoxHighlight(pokemonList, saveData?.generation);

  const fromRoute = mode === 'analyzer' ? '/box-analyzer' : '/storage';
  const handleNavigate = React.useCallback(
    (id: number) => {
      void navigate({ to: `/pokemon/${id}`, search: { from: fromRoute } });
    },
    [navigate, fromRoute],
  );

  const pokemonMap = React.useMemo(() => {
    const map = new Map<number, { id: number; name: string }>();
    pokemonList.forEach((p) => {
      map.set(p.id, p);
    });
    return map;
  }, [pokemonList]);

  const pokemonByLocation = React.useMemo(() => {
    const map = new Map<string, { p: PokemonInstance; pokemon: { id: number; name: string } }[]>();
    if (!saveData) return map;

    let lastLocation: string | undefined;
    let currentArray: { p: PokemonInstance; pokemon: { id: number; name: string } }[] | undefined;

    const processArray = (arr: PokemonInstance[]) => {
      for (const p of arr) {
        if (!p.storageLocation) continue;
        const pokemon = pokemonMap.get(p.speciesId);
        if (!pokemon) continue;

        if (p.storageLocation !== lastLocation || currentArray === undefined) {
          currentArray = map.get(p.storageLocation);
          if (!currentArray) {
            currentArray = [];
            map.set(p.storageLocation, currentArray);
          }
          lastLocation = p.storageLocation;
        }
        currentArray.push({ p, pokemon });
      }
    };

    if (mode === 'storage') {
      processArray(saveData.partyDetails);
    }
    processArray(saveData.pcDetails);

    return map;
  }, [saveData, pokemonMap, mode]);

  const storageLocations = React.useMemo(() => {
    if (!saveData) return [];
    const genConfig = getGenerationConfig(saveData.generation);
    if (mode === 'analyzer') {
      const locations: string[] = [];
      for (let i = 1; i <= genConfig.boxCount; i++) {
        const loc = `Box ${i}`;
        if ((pokemonByLocation.get(loc)?.length ?? 0) > 0) {
          locations.push(loc);
        }
      }
      return locations;
    }

    const locations = ['Party', 'Daycare'];
    for (let i = 1; i <= genConfig.boxCount; i++) {
      locations.push(`Box ${i}`);
    }
    return locations;
  }, [saveData, mode, pokemonByLocation]);

  const { matchStatsByLocation, locationMatches, matchedCount, totalCount } = React.useMemo(() => {
    const statsMap = new Map<string, number>();
    const summaries: LocationMatchSummary[] = [];
    let matched = 0;
    let total = 0;

    for (const location of storageLocations) {
      const entries = pokemonByLocation.get(location) ?? [];
      let locMatched = 0;
      for (const entry of entries) {
        total += 1;
        if (isHighlighted(entry.p, entry.pokemon.name)) {
          locMatched += 1;
          matched += 1;
        }
      }
      statsMap.set(location, locMatched);
      summaries.push({ location, matchCount: locMatched, totalCount: entries.length });
    }

    return {
      matchStatsByLocation: statsMap,
      locationMatches: summaries,
      matchedCount: matched,
      totalCount: total,
    };
  }, [storageLocations, pokemonByLocation, isHighlighted]);

  const [columns, setColumns] = useState(2);
  const [containerNode, setContainerNode] = useState<HTMLDivElement | null>(null);

  const containerRef = React.useCallback((node: HTMLDivElement | null) => {
    setContainerNode(node);
  }, []);

  useEffect(() => {
    if (!containerNode) return;

    const observer = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const width = entry.contentRect.width;
        if (width >= 1280) setColumns(6);
        else if (width >= 1024) setColumns(5);
        else if (width >= 768) setColumns(4);
        else if (width >= 640) setColumns(3);
        else setColumns(2);
      }
    });

    observer.observe(containerNode);
    return () => observer.disconnect();
  }, [containerNode]);

  const { flatList, locationHeaderIndexMap } = React.useMemo(() => {
    if (!saveData) {
      return {
        flatList: [] as (
          | { type: 'header'; location: string; count: number }
          | { type: 'empty'; location: string }
          | {
              type: 'row';
              location: string;
              items: { p: PokemonInstance; pokemon: { id: number; name: string } }[];
              startIndex: number;
            }
        )[],
        locationHeaderIndexMap: new Map<string, number>(),
      };
    }

    type FlatListItem =
      | { type: 'header'; location: string; count: number }
      | { type: 'empty'; location: string }
      | {
          type: 'row';
          location: string;
          items: { p: PokemonInstance; pokemon: { id: number; name: string } }[];
          startIndex: number;
        };

    const list: FlatListItem[] = [];
    const headerIndexMap = new Map<string, number>();

    storageLocations.forEach((location) => {
      const pokemonInLocation = pokemonByLocation.get(location) || [];
      headerIndexMap.set(location, list.length);
      list.push({ type: 'header', location, count: pokemonInLocation.length });

      if (pokemonInLocation.length === 0) {
        list.push({ type: 'empty', location });
      } else {
        for (let i = 0; i < pokemonInLocation.length; i += columns) {
          list.push({
            type: 'row',
            location,
            items: pokemonInLocation.slice(i, i + columns),
            startIndex: i,
          });
        }
      }
    });

    return { flatList: list, locationHeaderIndexMap: headerIndexMap };
  }, [saveData, storageLocations, pokemonByLocation, columns]);

  // oxlint-disable-next-line react/incompatible-library
  const virtualizer = useVirtualizer({
    count: flatList.length,
    getScrollElement: () =>
      (containerNode?.closest('.custom-scrollbar') as HTMLElement | null) ??
      (typeof document !== 'undefined' ? document.documentElement : null),
    estimateSize: (index) => {
      const item = flatList[index];
      if (!item) return 80;
      if (item.type === 'header') return 80;
      if (item.type === 'empty') return 80;
      return 220;
    },
    overscan: 5,
  });

  const handleJumpToLocation = React.useCallback(
    (location: string) => {
      const index = locationHeaderIndexMap.get(location);
      if (index !== undefined) {
        virtualizer.scrollToIndex(index, { align: 'start' });
      }
    },
    [locationHeaderIndexMap, virtualizer],
  );

  if (!saveData) return null;

  const genConfig = getGenerationConfig(saveData.generation);

  return (
    <div ref={containerRef} className="fade-in animate-in pb-20 duration-500">
      <MultiBoxSearchBar
        title={mode === 'analyzer' ? 'Box Search Engine' : 'Storage Matrix'}
        trackingLabel={mode === 'analyzer' ? 'SYS.SEARCH.CORE' : 'SYS.STORAGE.SEARCH'}
        generation={saveData.generation}
        matchedCount={matchedCount}
        totalCount={totalCount}
        isSearchActive={isSearchActive}
        locationMatches={locationMatches}
        onJumpToLocation={handleJumpToLocation}
        headerActions={headerActions}
      />

      {flatList.length === 0 ? (
        <TacticalPanel className="flex min-h-[140px] items-center justify-center p-6 text-center">
          <span className="font-mono text-xs tracking-[0.3em] text-zinc-500 uppercase">[ PC STORAGE EMPTY ]</span>
        </TacticalPanel>
      ) : (
        <div
          style={{
            height: `${virtualizer.getTotalSize()}px`,
            width: '100%',
            position: 'relative',
          }}
        >
          {virtualizer.getVirtualItems().map((virtualItem) => {
            const rowData = flatList[virtualItem.index];
            if (!rowData) return null;

            const locationMatchCount = matchStatsByLocation.get(rowData.location) ?? 0;

            return (
              <div
                key={virtualItem.key}
                ref={virtualizer.measureElement}
                data-index={virtualItem.index}
                style={{
                  position: 'absolute',
                  top: 0,
                  left: 0,
                  width: '100%',
                  transform: `translateY(${virtualItem.start}px)`,
                  paddingBottom: rowData.type === 'header' ? '0px' : '20px',
                }}
              >
                {rowData.type === 'header' && 'count' in rowData && (
                  <div
                    className={cn(
                      'relative mt-12 mb-6 overflow-hidden rounded-none border border-dashed bg-zinc-950 p-1 transition-opacity first:mt-0',
                      virtualItem.index === 0 && 'mt-0',
                      isSearchActive && locationMatchCount > 0
                        ? 'border-cyan-500/60'
                        : isSearchActive && locationMatchCount === 0
                          ? 'border-zinc-800 opacity-45'
                          : 'border-zinc-800',
                    )}
                  >
                    <div className="relative flex items-stretch gap-4 bg-zinc-900/50 p-3">
                      <RackHandle />
                      <div className="flex flex-1 flex-col justify-between gap-2 py-1 sm:flex-row sm:items-center">
                        <div className="flex items-center gap-3">
                          <span className="border border-dashed border-[var(--theme-primary)]/30 bg-[var(--theme-primary)]/10 px-1.5 font-mono text-[9px] tracking-[0.2em] text-[var(--theme-primary)] uppercase">
                            SYS.DIR
                          </span>
                          <h2 className="font-mono text-xl font-black tracking-tight text-white uppercase">
                            {rowData.location}
                          </h2>
                          {isSearchActive && locationMatchCount > 0 && (
                            <span
                              data-testid={`box-match-badge-${rowData.location.toLowerCase().replaceAll(' ', '-')}`}
                              className="rounded-none border border-dashed border-cyan-400/60 bg-cyan-950/70 px-1.5 py-0.5 font-mono text-[9px] font-bold tracking-widest text-cyan-300 uppercase"
                            >
                              {locationMatchCount} {locationMatchCount === 1 ? 'MATCH' : 'MATCHES'}
                            </span>
                          )}
                        </div>
                        <div className="flex items-center gap-4">
                          <CapacitySegmentedBar
                            current={rowData.count}
                            max={
                              rowData.location === 'Party'
                                ? 6
                                : rowData.location === 'Daycare'
                                  ? 2
                                  : genConfig.boxCapacity
                            }
                          />
                          <div className="h-6 w-px border-r border-dashed border-zinc-700" />
                          <div className="flex gap-2">
                            <div
                              className={`h-2 w-2 rounded-none border ${(pokemonByLocation.get(rowData.location) || []).some((p) => !p.p.isShiny && p.p.isShinyCarrier) ? 'animate-[pulse_1.5s_ease-in-out_infinite] border-dashed border-cyan-400 bg-cyan-400 shadow-[0_0_8px_rgba(34,211,238,0.8)]' : 'border-zinc-700 bg-zinc-900'}`}
                              title="Carrier Detector"
                            />
                            <div
                              className={`h-2 w-2 rounded-none border ${(pokemonByLocation.get(rowData.location) || []).some((p) => p.p.isShiny) ? 'animate-pulse border-amber-400 bg-amber-400 shadow-[0_0_8px_rgba(251,191,36,0.8)]' : 'border-zinc-700 bg-zinc-900'}`}
                              title="Anomaly Detector"
                            />
                            <div
                              className={`h-2 w-2 rounded-none border ${(pokemonByLocation.get(rowData.location) || []).some((p) => rowData.location === 'Party' && p.p.currentHp === 0) ? 'animate-[pulse_0.5s_ease-in-out_infinite] border-red-500 bg-red-500 shadow-[0_0_8px_rgba(239,68,68,0.8)]' : 'border-zinc-700 bg-zinc-900'}`}
                              title="System Error / Quarantine"
                            />
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {rowData.type === 'empty' && (
                  <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6">
                    <TacticalPanel className="col-span-full flex min-h-[60px] flex-col items-center justify-center p-2 text-center transition-all duration-300 hover:border-zinc-700/50">
                      <span className="font-mono text-[10px] font-black tracking-[0.3em] text-zinc-600 uppercase">
                        <span aria-hidden="true">[ </span>EMPTY<span aria-hidden="true"> ]</span>
                      </span>
                    </TacticalPanel>
                  </div>
                )}

                {rowData.type === 'row' && 'items' in rowData && 'startIndex' in rowData && (
                  <div className="grid h-full grid-cols-2 gap-3 pb-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6">
                    {rowData.items.map(({ p, pokemon }, idx) => {
                      const matches = isHighlighted(p, pokemon.name);
                      return (
                        <StorageCard
                          // biome-ignore lint/suspicious/noArrayIndexKey: Array index is stable and required for duplicates
                          key={`${rowData.location}-${p.speciesId}-${rowData.startIndex + idx}`}
                          p={p}
                          pokemon={pokemon}
                          location={rowData.location}
                          generation={saveData?.generation ?? 1}
                          onNavigate={handleNavigate}
                          isDead={rowData.location === 'Party' && p.currentHp === 0}
                          isDimmed={isSearchActive && !matches}
                          isHighlighted={isSearchActive && matches}
                          timeCapsuleValidation={
                            saveData?.generation === 2 ? getTimeCapsuleValidation(p.speciesId, p.moves) : undefined
                          }
                        />
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
});
