import {
  createMemoryHistory,
  createRootRoute,
  createRoute,
  createRouter,
  RouterProvider,
} from '@tanstack/react-router';
import type React from 'react';
import { beforeEach, describe, expect, it } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-react';
import { EmulatorProvider } from '../../contexts/EmulatorContext';
import type { BaseSaveData, PokemonInstance } from '../../engine/saveParser/parsers/common';
import { useStore } from '../../store';
import { BoxAnalyzerView } from './BoxAnalyzerView';

const createMockPokemon = (overrides: Partial<PokemonInstance>): PokemonInstance =>
  ({
    speciesId: 1,
    level: 5,
    isShiny: false,
    moves: [],
    storageLocation: 'Box 1',
    ...overrides,
  }) as PokemonInstance;

const createBaseSaveData = (generation: 1 | 2 | 3 = 2): BaseSaveData & { generation: 1 | 2 | 3 } => ({
  owned: new Set(),
  seen: new Set(),
  party: [],
  pc: [],
  partyDetails: [],
  pcDetails: [],
  gameVersion: generation === 3 ? 'emerald' : 'crystal',
  schemaVersion: 1,
  generation,
  badges: 0,
  trainerName: 'TEST',
  trainerId: 12345,
  currentMapId: 0,
  inventory: [],
  currentBoxCount: 0,
  hallOfFameCount: 0,
});

const mockPokemonList = [
  { id: 1, name: 'Bulbasaur', nameLower: 'bulbasaur', idString: '1', genderRate: 1 },
  { id: 4, name: 'Charmander', nameLower: 'charmander', idString: '4', genderRate: 1 },
  { id: 7, name: 'Squirtle', nameLower: 'squirtle', idString: '7', genderRate: 1 },
];

function renderWithRouter(ui: React.ReactElement) {
  const rootRoute = createRootRoute();
  const componentRoute = createRoute({
    getParentRoute: () => rootRoute,
    path: '/',
    component: () => ui,
  });

  const routeTree = rootRoute.addChildren([componentRoute]);

  const router = createRouter({
    routeTree,
    history: createMemoryHistory({ initialEntries: ['/'] }),
  });

  return render(
    <EmulatorProvider>
      <RouterProvider router={router} />
    </EmulatorProvider>,
  );
}

describe('BoxAnalyzerView', () => {
  beforeEach(() => {
    useStore.getState().resetMultiBoxFilters();
    useStore.setState({ saveData: null });
  });

  it('renders nothing when no save data', async () => {
    await renderWithRouter(<BoxAnalyzerView pokemonList={mockPokemonList} />);

    await expect.element(page.getByText('Box Search Engine')).not.toBeInTheDocument();
  });

  it('highlights matching Pokemon by species name and dims non-matches', async () => {
    const pcDetails = [
      createMockPokemon({ speciesId: 1, storageLocation: 'Box 1', slot: 1 }),
      createMockPokemon({ speciesId: 4, storageLocation: 'Box 1', slot: 2 }),
    ];

    useStore.setState({
      saveData: { ...createBaseSaveData(), pcDetails },
      searchTerm: 'bulba',
    });

    await renderWithRouter(<BoxAnalyzerView pokemonList={mockPokemonList} />);

    const bulbaBtn = page.getByRole('button', { name: /View details for Bulbasaur/i });
    const charBtn = page.getByRole('button', { name: /View details for Charmander/i });

    await expect.element(bulbaBtn).toBeVisible();
    await expect.element(bulbaBtn).toHaveAttribute('data-match-state', 'highlighted');
    await expect.element(charBtn).toBeVisible();
    await expect.element(charBtn).toHaveAttribute('data-match-state', 'dimmed');
    await expect.element(charBtn).toHaveClass(/opacity-20/);
  });

  it('highlights matching Pokemon by nickname', async () => {
    const pcDetails = [
      createMockPokemon({ speciesId: 1, nickname: 'VINES', storageLocation: 'Box 1', slot: 1 }),
      createMockPokemon({ speciesId: 4, nickname: 'FLAME', storageLocation: 'Box 1', slot: 2 }),
    ];

    useStore.setState({
      saveData: { ...createBaseSaveData(), pcDetails },
      searchTerm: 'vines',
    });

    await renderWithRouter(<BoxAnalyzerView pokemonList={mockPokemonList} />);

    await expect
      .element(page.getByRole('button', { name: /View details for Bulbasaur/i }))
      .toHaveAttribute('data-match-state', 'highlighted');
    const charBtn = page.getByRole('button', { name: /View details for Charmander/i });
    await expect.element(charBtn).toHaveClass(/opacity-20/);
  });

  it('highlights matching Pokemon by OT name', async () => {
    const pcDetails = [
      createMockPokemon({ speciesId: 1, otName: 'ASH', storageLocation: 'Box 1', slot: 1 }),
      createMockPokemon({ speciesId: 4, otName: 'GARY', storageLocation: 'Box 1', slot: 2 }),
    ];

    useStore.setState({
      saveData: { ...createBaseSaveData(), pcDetails },
      searchTerm: 'gary',
    });

    await renderWithRouter(<BoxAnalyzerView pokemonList={mockPokemonList} />);

    await expect
      .element(page.getByRole('button', { name: /View details for Charmander/i }))
      .toHaveAttribute('data-match-state', 'highlighted');
    const bulbaBtn = page.getByRole('button', { name: /View details for Bulbasaur/i });
    await expect.element(bulbaBtn).toHaveClass(/opacity-20/);
  });

  it('shows non-destructive no-matches alert while keeping spatial cards mounted', async () => {
    const pcDetails = [createMockPokemon({ speciesId: 1, storageLocation: 'Box 1', slot: 1 })];

    useStore.setState({
      saveData: { ...createBaseSaveData(), pcDetails },
      searchTerm: 'xyz',
    });

    await renderWithRouter(<BoxAnalyzerView pokemonList={mockPokemonList} />);

    await expect.element(page.getByText('NO TARGETS FOUND IN DB')).toBeVisible();
    await expect
      .element(page.getByRole('button', { name: /View details for Bulbasaur/i }))
      .toHaveAttribute('data-match-state', 'dimmed');
  });

  it('filters Gen 3 PC boxes by IV/Nature and switches to Matrix view', async () => {
    const pcDetails = [
      createMockPokemon({
        speciesId: 1,
        nickname: 'ACE',
        level: 50,
        nature: 13, // jolly
        ivs: { hp: 31, atk: 31, def: 31, spatk: 31, spdef: 31, spd: 31 },
        hiddenPower: { type: 'Dark', power: 70 },
        isShiny: true,
        storageLocation: 'Box 1',
      }),
      createMockPokemon({
        speciesId: 4,
        level: 20,
        nature: 15, // modest
        ivs: { hp: 10, atk: 10, def: 10, spatk: 10, spdef: 10, spd: 10 },
        hiddenPower: { type: 'Fighting', power: 40 },
        isShiny: false,
        storageLocation: 'Box 2',
      }),
    ];

    useStore.setState({
      saveData: { ...createBaseSaveData(3), pcDetails },
    });

    await renderWithRouter(<BoxAnalyzerView pokemonList={mockPokemonList} />);

    // Open filters and select Jolly nature + IV ATK >= 31
    await page.getByTestId('toggle-advanced-filters').click();
    await userEvent.selectOptions(page.getByTestId('attribute-filter-nature'), 'jolly');
    await userEvent.selectOptions(page.getByTestId('iv-filter-stat'), 'atk');
    await page.getByTestId('iv-filter-value').fill('31');
    await page.getByTestId('iv-filter-add').click();

    await expect
      .element(page.getByRole('button', { name: /View details for Bulbasaur/i }))
      .toHaveAttribute('data-match-state', 'highlighted');
    await expect
      .element(page.getByRole('button', { name: /View details for Charmander/i }))
      .toHaveAttribute('data-match-state', 'dimmed');

    // Switch to Matrix view and verify only matched Pokemon appear with Gen 3 details
    await page.getByTestId('box-analyzer-view-matrix').click();
    await expect.element(page.getByTestId('box-analyzer-matrix')).toBeVisible();
    await expect.element(page.getByText('Dark (70)')).toBeVisible();
    await expect.element(page.getByText('★ SHINY')).toBeVisible();
    await expect.element(page.getByText('Modest')).not.toBeInTheDocument();
  });
});
