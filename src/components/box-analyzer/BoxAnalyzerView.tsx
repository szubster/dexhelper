import { TacticalSegmentedControl } from '@dexhelper/ui';
import { useNavigate } from '@tanstack/react-router';
import React, { useMemo, useState } from 'react';
import { useParsedSaveData } from '../../contexts/EmulatorContext';
import { useBoxHighlight } from '../../contexts/pc-box/HighlightContext';
import { buildMatrixRows } from '../../engine/filtering/multiBoxFilter';
import { BoxAnalyzerMatrix } from '../../features/box-analyzer/components/BoxAnalyzerMatrix';
import type { MatrixColumn } from '../../features/box-analyzer/types/matrix';
import type { PokemonListItem } from '../../utils/pokemonQueries';
import { type LocationMatchSummary, MultiBoxSearchBar } from '../pc-box/search/MultiBoxSearchBar';
import { StorageGrid } from '../StorageGrid';

const MATRIX_COLUMNS: MatrixColumn[] = [
  { key: 'species', label: 'SPECIES', sortable: false },
  { key: 'location', label: 'BOX', sortable: false },
  { key: 'level', label: 'LEVEL', sortable: true },
  { key: 'gender', label: 'GENDER', sortable: true },
  { key: 'dvs', label: 'DVS/IVS', sortable: false },
  { key: 'total', label: 'TOTAL/AVG', sortable: true },
  { key: 'nature', label: 'NATURE', sortable: true },
  { key: 'hiddenPower', label: 'HIDDEN POWER', sortable: true },
  { key: 'shiny', label: 'SHINY', sortable: true },
];

interface BoxAnalyzerViewProps {
  pokemonList?: PokemonListItem[];
}

export function BoxAnalyzerView({ pokemonList = [] }: BoxAnalyzerViewProps) {
  const saveData = useParsedSaveData();
  const navigate = useNavigate();
  const [viewMode, setViewMode] = useState<'grid' | 'matrix'>('grid');
  const { isHighlighted, isSearchActive, lookupContext } = useBoxHighlight(pokemonList, saveData?.generation);

  const handleNavigate = React.useCallback(
    (id: number) => {
      void navigate({ to: `/pokemon/${id}`, search: { from: '/box-analyzer' } });
    },
    [navigate],
  );

  const { matchedPcPokemon, locationMatches, totalPcCount } = useMemo(() => {
    if (!saveData) {
      return { matchedPcPokemon: [], locationMatches: [] as LocationMatchSummary[], totalPcCount: 0 };
    }

    const byLoc = new Map<string, { matchCount: number; totalCount: number }>();
    const matched = [];
    let total = 0;

    for (const p of saveData.pcDetails) {
      const speciesName = lookupContext.speciesNameById.get(p.speciesId);
      if (!speciesName) continue;
      total += 1;

      const loc = p.storageLocation || 'PC';
      const entry = byLoc.get(loc) ?? { matchCount: 0, totalCount: 0 };
      entry.totalCount += 1;

      if (isHighlighted(p, speciesName)) {
        entry.matchCount += 1;
        matched.push(p);
      }
      byLoc.set(loc, entry);
    }

    const summaries: LocationMatchSummary[] = Array.from(byLoc.entries()).map(([location, counts]) => ({
      location,
      matchCount: counts.matchCount,
      totalCount: counts.totalCount,
    }));

    return { matchedPcPokemon: matched, locationMatches: summaries, totalPcCount: total };
  }, [saveData, lookupContext.speciesNameById, isHighlighted]);

  const matrixRows = useMemo(
    () => (viewMode === 'matrix' ? buildMatrixRows(matchedPcPokemon, lookupContext) : []),
    [viewMode, matchedPcPokemon, lookupContext],
  );

  if (!saveData) {
    return null;
  }

  const viewSwitcher = (
    <TacticalSegmentedControl
      ariaLabel="Box analyzer display mode"
      selectedValue={viewMode}
      onValueChange={setViewMode}
      containerClassName="shrink-0"
      buttonBaseClassName="px-2.5 py-1 text-[9px]"
      items={[
        { id: 'grid', label: 'GRID', testId: 'box-analyzer-view-grid' },
        { id: 'matrix', label: 'MATRIX', testId: 'box-analyzer-view-matrix' },
      ]}
    />
  );

  if (viewMode === 'matrix') {
    return (
      <div className="flex flex-col pb-[env(safe-area-inset-bottom,16px)]">
        <MultiBoxSearchBar
          title="Box Search Engine"
          trackingLabel="SYS.SEARCH.CORE"
          generation={saveData.generation}
          matchedCount={matchedPcPokemon.length}
          totalCount={totalPcCount}
          isSearchActive={isSearchActive}
          locationMatches={locationMatches}
          headerActions={viewSwitcher}
        />
        <BoxAnalyzerMatrix
          data={matrixRows}
          columns={MATRIX_COLUMNS}
          speciesNameById={lookupContext.speciesNameById}
          onSelectPokemon={handleNavigate}
        />
      </div>
    );
  }

  return (
    <div className="pb-[env(safe-area-inset-bottom,16px)]">
      <StorageGrid pokemonList={pokemonList} mode="analyzer" headerActions={viewSwitcher} />
    </div>
  );
}
