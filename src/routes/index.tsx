import { useSuspenseQuery } from '@tanstack/react-query';
import { createFileRoute } from '@tanstack/react-router';
import { lazy, Suspense } from 'react';
import { LivingDexGrid } from '../components/LivingDexGrid';
import { PokedexGrid } from '../components/PokedexGrid';
import { SearchAndFilters } from '../components/SearchAndFilters';
import { useStore } from '../store';
import { pokemonListQueryOptions } from '../utils/pokemonQueries';

const TacticalKitchenSink = lazy(() =>
  import('../components/TacticalKitchenSink').then((m) => ({ default: m.TacticalKitchenSink })),
);

export const Route = createFileRoute('/')({
  component: Index,
});

function Index() {
  const { data: pokemonList } = useSuspenseQuery(pokemonListQueryOptions);
  const isLivingDex = useStore((s) => s.isLivingDex);
  const isKitchenSink = new URLSearchParams(window.location.search).has('kitchen_sink');
  if (isKitchenSink) {
    return (
      <Suspense fallback={null}>
        <TacticalKitchenSink />
      </Suspense>
    );
  }

  return (
    <>
      <SearchAndFilters />
      {isLivingDex ? <LivingDexGrid /> : <PokedexGrid pokemonList={pokemonList} />}
    </>
  );
}
