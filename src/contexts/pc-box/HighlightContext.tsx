import { useQuery } from '@tanstack/react-query';
import { createContext, type ReactNode, useCallback, useContext, useDeferredValue, useMemo } from 'react';
import {
  hasActiveMultiBoxFilters,
  type MultiBoxFilterQuery,
  type MultiBoxLookupContext,
  matchesMultiBoxQuery,
} from '../../engine/filtering/multiBoxFilter';
import type { PokemonInstance as Pokemon } from '../../engine/saveParser/parsers/common';
import { useStore } from '../../store';
import { itemListQueryOptions, type PokemonListItem, pokemonListQueryOptions } from '../../utils/pokemonQueries';

interface HighlightContextValue {
  isHighlighted: (pokemon: Pokemon | null, speciesNameOverride?: string) => boolean;
  isSearchActive: boolean;
  lookupContext: MultiBoxLookupContext;
  query: MultiBoxFilterQuery;
}

const HighlightContext = createContext<HighlightContextValue | undefined>(undefined);

function buildLookupContext(
  generation: number,
  pokemonList: readonly Pick<PokemonListItem, 'id' | 'name' | 'genderRate'>[] | undefined,
  items: readonly { name: string; gen2_id?: number | undefined; gen3_id?: number | undefined }[] | undefined,
): MultiBoxLookupContext {
  const speciesNameById = new Map<number, string>();
  const genderRateById = new Map<number, number>();

  if (pokemonList) {
    for (const p of pokemonList) {
      speciesNameById.set(p.id, p.name);
      if (p.genderRate !== undefined) {
        genderRateById.set(p.id, p.genderRate);
      }
    }
  }

  const itemNameByGameId = new Map<number, string>();
  if (items) {
    for (const item of items) {
      const gameId = generation === 3 ? item.gen3_id : generation === 2 ? item.gen2_id : undefined;
      if (gameId !== undefined && !itemNameByGameId.has(gameId)) {
        itemNameByGameId.set(gameId, item.name);
      }
    }
  }

  return {
    generation,
    speciesNameById,
    genderRateById,
    itemNameByGameId,
  };
}

export function HighlightProvider({ children }: { children: ReactNode }) {
  const searchTerm = useStore((s) => s.searchTerm);
  const attributeFilters = useStore((s) => s.attributeFilters);
  const statFilters = useStore((s) => s.statFilters);
  const generation = useStore((s) => s.saveData?.generation ?? 1);

  const deferredSearchTerm = useDeferredValue(searchTerm);
  const deferredAttributeFilters = useDeferredValue(attributeFilters);
  const deferredStatFilters = useDeferredValue(statFilters);

  const { data: pokemonList } = useQuery(pokemonListQueryOptions);
  const { data: itemList } = useQuery(itemListQueryOptions);

  const query = useMemo<MultiBoxFilterQuery>(
    () => ({
      searchTerm: deferredSearchTerm,
      attributeFilters: deferredAttributeFilters,
      statFilters: deferredStatFilters,
    }),
    [deferredSearchTerm, deferredAttributeFilters, deferredStatFilters],
  );

  const isSearchActive = useMemo(() => hasActiveMultiBoxFilters(query), [query]);

  const lookupContext = useMemo(
    () => buildLookupContext(generation, pokemonList, itemList),
    [generation, pokemonList, itemList],
  );

  const isHighlighted = useCallback(
    (pokemon: Pokemon | null, speciesNameOverride?: string): boolean => {
      if (!pokemon) return false;
      if (!isSearchActive) return true;
      return matchesMultiBoxQuery(pokemon, query, lookupContext, speciesNameOverride);
    },
    [isSearchActive, query, lookupContext],
  );

  const value = useMemo<HighlightContextValue>(
    () => ({ isHighlighted, isSearchActive, lookupContext, query }),
    [isHighlighted, isSearchActive, lookupContext, query],
  );

  return <HighlightContext.Provider value={value}>{children}</HighlightContext.Provider>;
}

export function useHighlight(): HighlightContextValue {
  const context = useContext(HighlightContext);
  if (!context) {
    throw new Error('useHighlight must be used within a HighlightProvider');
  }
  return context;
}

/**
 * Returns the active HighlightContext when rendered inside HighlightProvider,
 * or computes an equivalent matcher directly from the Zustand store + provided pokemonList
 * so isolated component tests do not require a separate provider wrapper.
 */
export function useBoxHighlight(
  pokemonList: readonly { id: number; name: string; genderRate?: number | undefined }[],
  generationOverride?: number,
): HighlightContextValue {
  const context = useContext(HighlightContext);
  const searchTerm = useStore((s) => s.searchTerm);
  const attributeFilters = useStore((s) => s.attributeFilters);
  const statFilters = useStore((s) => s.statFilters);
  const storeGeneration = useStore((s) => s.saveData?.generation ?? 1);

  const generation = generationOverride ?? storeGeneration;
  const deferredSearchTerm = useDeferredValue(searchTerm);
  const deferredAttributeFilters = useDeferredValue(attributeFilters);
  const deferredStatFilters = useDeferredValue(statFilters);

  const fallbackQuery = useMemo<MultiBoxFilterQuery>(
    () => ({
      searchTerm: deferredSearchTerm,
      attributeFilters: deferredAttributeFilters,
      statFilters: deferredStatFilters,
    }),
    [deferredSearchTerm, deferredAttributeFilters, deferredStatFilters],
  );

  const fallbackActive = useMemo(() => hasActiveMultiBoxFilters(fallbackQuery), [fallbackQuery]);

  const fallbackLookup = useMemo(
    () => buildLookupContext(generation, pokemonList, undefined),
    [generation, pokemonList],
  );

  const fallbackIsHighlighted = useCallback(
    (pokemon: Pokemon | null, speciesNameOverride?: string): boolean => {
      if (!pokemon) return false;
      if (!fallbackActive) return true;
      return matchesMultiBoxQuery(pokemon, fallbackQuery, fallbackLookup, speciesNameOverride);
    },
    [fallbackActive, fallbackQuery, fallbackLookup],
  );

  return useMemo<HighlightContextValue>(() => {
    if (context) return context;
    return {
      isHighlighted: fallbackIsHighlighted,
      isSearchActive: fallbackActive,
      lookupContext: fallbackLookup,
      query: fallbackQuery,
    };
  }, [context, fallbackIsHighlighted, fallbackActive, fallbackLookup, fallbackQuery]);
}
