import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { page } from 'vitest/browser';
import { render } from 'vitest-browser-react';
import { pokeDB } from '../../db/PokeDB';
import type { ItemMetadata, PokemonMetadata } from '../../db/schema';
import type { PokemonInstance } from '../../engine/saveParser/parsers/common';
import { useStore } from '../../store';
import { HighlightProvider, useHighlight } from './HighlightContext';

vi.mock('../../db/PokeDB', () => ({
  pokeDB: {
    getAllPokemon: vi.fn<() => Promise<PokemonMetadata[]>>(),
    getAllItems: vi.fn<() => Promise<ItemMetadata[]>>(),
  },
}));

const sampleMon = {
  speciesId: 25,
  level: 50,
  isShiny: false,
  moves: [85],
  storageLocation: 'Box 1',
  nickname: 'SPARKY',
  otName: 'BRENDAN',
  nature: 13, // jolly
  personalityValue: 0x00000010, // female (rate 4)
  item: 200, // Leftovers
  ivs: { hp: 31, atk: 31, def: 20, spd: 31, spatk: 10, spdef: 20 },
  evs: { hp: 4, atk: 252, def: 0, spa: 0, spd: 0, spe: 252 },
  hash: 'pika-1',
} as PokemonInstance;

function Probe({ mon }: { mon: PokemonInstance }) {
  const { isHighlighted, isSearchActive } = useHighlight();
  return (
    <div>
      <span data-testid="active">{String(isSearchActive)}</span>
      <span data-testid="match">{String(isHighlighted(mon))}</span>
    </div>
  );
}

describe('HighlightContext', () => {
  let queryClient: QueryClient;

  beforeEach(() => {
    queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    vi.mocked(pokeDB.getAllPokemon).mockResolvedValue([{ id: 25, n: 'pikachu', gr: 4 } as unknown as PokemonMetadata]);
    vi.mocked(pokeDB.getAllItems).mockResolvedValue([{ id: 211, name: 'Leftovers', gen3_id: 200 } as ItemMetadata]);
    useStore.setState({
      saveData: { generation: 3 } as never,
      searchTerm: '',
      attributeFilters: {},
      statFilters: {},
    });
  });

  it('evaluates text, attribute, and IV/EV stat filters via unified engine', async () => {
    useStore.setState({
      searchTerm: 'brendan',
      attributeFilters: { nature: 'jolly', gender: 'Female', heldItem: 'leftovers' },
      statFilters: {
        ivConditions: [{ stat: 'spe', operator: 'eq', value: 31 }],
        evConditions: [{ stat: 'attack', operator: 'gte', value: 252 }],
      },
    });

    await render(
      <QueryClientProvider client={queryClient}>
        <HighlightProvider>
          <Probe mon={sampleMon} />
        </HighlightProvider>
      </QueryClientProvider>,
    );

    await expect.element(page.getByTestId('active')).toHaveTextContent('true');
    await expect.element(page.getByTestId('match')).toHaveTextContent('true');
  });

  it('returns false when stat filter does not match', async () => {
    useStore.setState({
      statFilters: {
        ivConditions: [{ stat: 'spa', operator: 'gte', value: 30 }],
      },
    });

    await render(
      <QueryClientProvider client={queryClient}>
        <HighlightProvider>
          <Probe mon={sampleMon} />
        </HighlightProvider>
      </QueryClientProvider>,
    );

    await expect.element(page.getByTestId('active')).toHaveTextContent('true');
    await expect.element(page.getByTestId('match')).toHaveTextContent('false');
  });
});
