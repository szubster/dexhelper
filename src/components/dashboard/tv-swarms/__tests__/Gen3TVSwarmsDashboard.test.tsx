import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-react';
import { TimeOverrideProvider } from '../../../../contexts/TimeOverrideContext';
import { pokeDB } from '../../../../db/PokeDB';
import type { MoveMetadata, PokemonMetadata, UnifiedLocation } from '../../../../db/schema';
import type { Gen3SaveData } from '../../../../engine/saveParser/parsers/common';
import { TimeOverrideControls } from '../../../time/TimeOverrideControls';
import { Gen3TVSwarmsDashboard } from '../Gen3TVSwarmsDashboard';

const makeSave = (overrides: Partial<Gen3SaveData> = {}) =>
  ({ generation: 3, gameVersion: 'emerald', ...overrides }) as Gen3SaveData;

describe('Gen3TVSwarmsDashboard', () => {
  let queryClient: QueryClient;

  beforeEach(() => {
    queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    vi.spyOn(pokeDB, 'getPokemon').mockResolvedValue({ id: 273, n: 'Seedot' } as PokemonMetadata);
    vi.spyOn(pokeDB, 'getLocation').mockResolvedValue({ id: 196625, n: 'Route102' } as UnifiedLocation);
    vi.spyOn(pokeDB, 'getMovesBulk').mockResolvedValue([
      { id: 117, name: 'Bide' } as MoveMetadata,
      { id: 106, name: 'Harden' } as MoveMetadata,
    ]);
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('renders active Mass Outbreak, PokéNews, Mix Records, and live ADR-025 day override', async () => {
    const saveData = makeSave({
      gen3ActiveSwarm: {
        speciesId: 273,
        mapGroup: 0,
        mapId: 17,
        daysRemaining: 2,
        probability: 50,
        level: 3,
        moves: [117, 106, 0, 0],
      },
      gen3PokeNews: [
        { kind: 2, state: 1, dayCountdown: 3 },
        { kind: 1, state: 2, dayCountdown: 0 },
      ],
      gen3TVShows: [
        { kind: 5, active: true, itemOffset: 0 },
        { kind: 21, active: true, itemOffset: 36 },
        { kind: 33, active: false, itemOffset: 72 },
      ],
    });

    await render(
      <QueryClientProvider client={queryClient}>
        <TimeOverrideProvider>
          <TimeOverrideControls />
          <Gen3TVSwarmsDashboard saveData={saveData} />
        </TimeOverrideProvider>
      </QueryClientProvider>,
    );

    const swarmCard = page.getByTestId('tv-swarm-card');
    await expect.element(swarmCard.getByText('SEEDOT')).toBeVisible();
    await expect.element(swarmCard.getByText('Route 102 (G:0 M:17)')).toBeVisible();
    await expect.element(swarmCard.getByText('Lv. 3')).toBeVisible();
    await expect.element(swarmCard.getByText('50%')).toBeVisible();
    await expect.element(swarmCard.getByText('Bide')).toBeVisible();
    await expect.element(swarmCard.getByText('Harden')).toBeVisible();

    const newsCard = page.getByTestId('tv-pokenews-card');
    await expect.element(newsCard.getByText('Slateport Energy Guru Sale')).toBeVisible();
    await expect.element(newsCard.getByText('Mauville Game Corner Service Day')).toBeVisible();

    const broadcastsCard = page.getByTestId('tv-broadcasts-card');
    await expect.element(broadcastsCard.getByText('Pokémon Today (Caught) [ACTIVE]')).toBeVisible();
    await expect.element(broadcastsCard.getByText('Battle Seminar [QUEUED]')).toBeVisible();

    await userEvent.selectOptions(page.getByTestId('rtc-day-input'), 'Friday');
    await expect
      .element(page.getByTestId('tv-swarms-clock-ref'))
      .toHaveTextContent('ADR-025 Reference Day: Friday (Manual Override) — SaveBlock1 Section 3');
  });

  it('renders empty states and hides panel for FRLG', async () => {
    const emptyRender = await render(
      <QueryClientProvider client={queryClient}>
        <TimeOverrideProvider>
          <Gen3TVSwarmsDashboard saveData={makeSave()} />
        </TimeOverrideProvider>
      </QueryClientProvider>,
    );
    await expect.element(page.getByText('[NO ACTIVE SWARM]')).toBeVisible();
    await expect.element(page.getByText(/No active or upcoming PokéNews/i)).toBeVisible();

    await emptyRender.rerender(
      <QueryClientProvider client={queryClient}>
        <TimeOverrideProvider>
          <Gen3TVSwarmsDashboard saveData={makeSave({ gameVersion: 'leafgreen' })} />
        </TimeOverrideProvider>
      </QueryClientProvider>,
    );
    await expect.element(page.getByTestId('gen3-tv-swarms-dashboard')).not.toBeInTheDocument();
  });
});
