import { useSuspenseQuery } from '@tanstack/react-query';
import { createFileRoute, useNavigate } from '@tanstack/react-router';
import { PokemonDetails } from '../components/PokemonDetails';
import { useParsedSaveData } from '../contexts/EmulatorContext';
import { useStore } from '../store';
import { pokemonListQueryOptions } from '../utils/pokemonQueries';

function isSafeInternalRoute(value: unknown): value is string {
  if (
    typeof value !== 'string' ||
    !value.startsWith('/') ||
    value.startsWith('//') ||
    value.includes('\\') ||
    /\s/.test(value)
  ) {
    return false;
  }
  for (let i = 0; i < value.length; i++) {
    const code = value.charCodeAt(i);
    if (code < 0x20 || code === 0x7f) {
      return false;
    }
  }
  return true;
}

export const Route = createFileRoute('/pokemon/$pokemonId')({
  validateSearch: (search: Record<string, unknown>) => {
    return {
      from: isSafeInternalRoute(search['from']) ? search['from'] : '/',
    };
  },
  component: PokemonPage,
});

function PokemonPage() {
  const { pokemonId } = Route.useParams();
  const { from } = Route.useSearch();
  const navigate = useNavigate();
  const saveData = useParsedSaveData();
  const isLivingDex = useStore((s) => s.isLivingDex);
  const globalPokeball = useStore((s) => s.globalPokeball);
  const manualVersion = useStore((s) => s.manualVersion);

  const { data: pokemonList } = useSuspenseQuery(pokemonListQueryOptions);

  const selectedPokemon = pokemonList.find((p) => p.id === parseInt(pokemonId, 10));
  const effectiveVersion = manualVersion || saveData?.gameVersion || 'unknown';

  return (
    <>
      {selectedPokemon && (
        <PokemonDetails
          pokemonId={selectedPokemon.id}
          pokemonName={selectedPokemon.name}
          gameVersion={effectiveVersion}
          saveData={saveData}
          isLivingDex={isLivingDex}
          pokeball={globalPokeball}
          onClose={() => navigate({ to: from })}
          onNavigate={(id) =>
            navigate({
              to: `/pokemon/${id}`,
              search: { from },
            })
          }
        />
      )}
    </>
  );
}
