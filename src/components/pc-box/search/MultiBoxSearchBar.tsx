import { Database, Network, RotateCcw, SlidersHorizontal } from 'lucide-react';
import type React from 'react';
import { useMemo, useState } from 'react';
import { useStore } from '../../../store';
import { cn } from '../../../utils/cn';
import { MultiBoxSearchInput } from '../../box-analyzer/MultiBoxSearchInput';
import { TacticalBlockHeader } from '../../TacticalBlockHeader';
import { TacticalPanel } from '../../TacticalPanel';
import { AttributeFilters } from './AttributeFilters';
import { StatFilters } from './StatFilters';

export interface LocationMatchSummary {
  location: string;
  matchCount: number;
  totalCount: number;
}

interface MultiBoxSearchBarProps {
  title: string;
  trackingLabel: string;
  generation: number;
  matchedCount: number;
  totalCount: number;
  isSearchActive: boolean;
  locationMatches: readonly LocationMatchSummary[];
  onJumpToLocation?: ((location: string) => void) | undefined;
  headerActions?: React.ReactNode;
}

export function MultiBoxSearchBar({
  title,
  trackingLabel,
  generation,
  matchedCount,
  totalCount,
  isSearchActive,
  locationMatches,
  onJumpToLocation,
  headerActions,
}: MultiBoxSearchBarProps) {
  const [showFilters, setShowFilters] = useState(false);
  const attributeFilters = useStore((s) => s.attributeFilters);
  const statFilters = useStore((s) => s.statFilters);
  const resetMultiBoxFilters = useStore((s) => s.resetMultiBoxFilters);

  const activeAdvancedCount = useMemo(() => {
    let count = 0;
    if (attributeFilters.nature) count += 1;
    if (attributeFilters.gender) count += 1;
    if (attributeFilters.heldItem?.trim()) count += 1;
    if (statFilters.perfectIvsOnly) count += 1;
    if (statFilters.shinyOnly) count += 1;
    if (statFilters.shinyCarrierOnly) count += 1;
    if (statFilters.pokerusOnly) count += 1;
    if (statFilters.minLevel !== undefined && statFilters.minLevel > 0) count += 1;
    count += statFilters.ivConditions?.length ?? 0;
    count += statFilters.evConditions?.length ?? 0;
    return count;
  }, [attributeFilters, statFilters]);

  const matchingLocations = useMemo(() => locationMatches.filter((loc) => loc.matchCount > 0), [locationMatches]);

  return (
    <TacticalPanel className="mb-4 flex flex-col p-3 sm:p-4" variant="cyan">
      {/* Header Row */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <TacticalBlockHeader
          title={title}
          trackingLabel={trackingLabel}
          icon={<Network size={14} className="text-cyan-400" />}
          variant="primary"
          className="border-b-0 pb-0"
        />

        <div className="flex flex-wrap items-center gap-2">
          {headerActions}
          <div
            data-testid="multi-box-match-count"
            className="flex items-center gap-2 rounded-none border border-dashed border-cyan-500/30 bg-black/50 px-2.5 py-1.5"
          >
            <Database size={12} className="text-cyan-500" />
            <span className="font-mono text-[10px] tracking-widest text-cyan-400 uppercase">
              MATCHES: {matchedCount} / {totalCount}
            </span>
          </div>
        </div>
      </div>

      {/* Search + Controls Row */}
      <div className="mt-3 flex flex-col gap-2 sm:flex-row sm:items-end">
        <div className="min-w-0 flex-1">
          <MultiBoxSearchInput />
        </div>

        <div className="flex shrink-0 items-center gap-2">
          <button
            type="button"
            data-testid="toggle-advanced-filters"
            aria-expanded={showFilters}
            onClick={() => setShowFilters((prev) => !prev)}
            className={cn(
              'inline-flex h-10 cursor-pointer items-center gap-1.5 rounded-none border border-dashed px-3 font-mono text-[10px] font-bold tracking-widest uppercase transition-colors',
              showFilters || activeAdvancedCount > 0
                ? 'border-cyan-400 bg-cyan-950/60 text-cyan-300'
                : 'border-zinc-700 bg-zinc-900/70 text-zinc-400 hover:border-cyan-500/50 hover:text-zinc-100',
            )}
          >
            <SlidersHorizontal size={12} />
            FILTERS
            {activeAdvancedCount > 0 && <span>[{activeAdvancedCount}]</span>}
          </button>

          <button
            type="button"
            data-testid="multi-box-clear-filters"
            disabled={!isSearchActive}
            onClick={resetMultiBoxFilters}
            className={cn(
              'inline-flex h-10 items-center gap-1.5 rounded-none border border-dashed px-3 font-mono text-[10px] font-bold tracking-widest uppercase transition-colors',
              isSearchActive
                ? 'cursor-pointer border-red-500/50 bg-red-950/30 text-red-400 hover:border-red-400 hover:bg-red-950/50'
                : 'cursor-not-allowed border-zinc-800 bg-zinc-950/50 text-zinc-600 opacity-50',
            )}
          >
            <RotateCcw size={12} />
            CLEAR
          </button>
        </div>
      </div>

      {/* Fixed-height telemetry & quick-jump strip (prevents virtualizer height shifts on search) */}
      <div className="mt-2.5 flex h-7 items-center gap-1.5 overflow-x-auto border-t border-dashed border-cyan-500/20 pt-2">
        {!isSearchActive ? (
          <span className="font-mono text-[9px] tracking-widest whitespace-nowrap text-zinc-500 uppercase">
            SCAN_READY {'//'} {totalCount} UNITS ACROSS {locationMatches.length} SECTORS
          </span>
        ) : matchedCount === 0 ? (
          <span
            data-testid="multi-box-no-matches"
            className="font-mono text-[10px] font-bold tracking-widest whitespace-nowrap text-amber-400 uppercase"
          >
            NO TARGETS FOUND IN DB
          </span>
        ) : (
          <>
            <span className="shrink-0 font-mono text-[9px] tracking-widest text-cyan-500 uppercase">TARGETS:</span>
            {matchingLocations.map((loc) => (
              <button
                key={loc.location}
                type="button"
                data-testid={`box-jump-${loc.location.toLowerCase().replaceAll(' ', '-')}`}
                onClick={() => onJumpToLocation?.(loc.location)}
                className="shrink-0 cursor-pointer rounded-none border border-dashed border-cyan-400/50 bg-cyan-950/50 px-2 py-0.5 font-mono text-[9px] font-bold tracking-wider whitespace-nowrap text-cyan-300 uppercase transition-colors hover:border-cyan-300 hover:bg-cyan-900/60"
              >
                {loc.location} [{loc.matchCount}]
              </button>
            ))}
          </>
        )}
      </div>

      {/* Collapsible Advanced Filters Drawer */}
      {showFilters && (
        <div
          data-testid="multi-box-advanced-filters"
          className="mt-4 flex flex-col gap-4 border-t border-dashed border-cyan-500/20 pt-4"
        >
          <StatFilters generation={generation} />
          <AttributeFilters generation={generation} />
        </div>
      )}
    </TacticalPanel>
  );
}
