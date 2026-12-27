import { expect, test } from '@playwright/test';
import { PokedexGridModel } from './models/PokedexGridModel';
import { clearStorage, initializeWithSave } from './test-utils';

test.describe('PokedexGrid Virtualization', () => {
  test.beforeEach(async ({ page }) => {
    await clearStorage(page);
    await initializeWithSave(page);
  });

  test('should render cards within the viewport', async ({ page }) => {
    const errors: Error[] = [];
    page.on('pageerror', (exception) => errors.push(exception));

    const gridModel = new PokedexGridModel(page);
    await gridModel.waitForGridToLoad();

    // Check first card is visible
    await gridModel.expectCardToBeVisible(1);

    // Since it is virtualized (overscan: 2), card 151 shouldn't be in the DOM initially
    await expect(gridModel.getPokemonCard(151)).not.toBeAttached();
    const initialCount = await gridModel.pokemonCards.count();
    expect(initialCount).toBeGreaterThan(0);
    expect(initialCount).toBeLessThan(151);

    expect(errors).toEqual([]);
  });

  test('should render subsequent cards when scrolling down', async ({ page }) => {
    const errors: Error[] = [];
    page.on('pageerror', (exception) => errors.push(exception));

    const gridModel = new PokedexGridModel(page);
    await gridModel.waitForGridToLoad();

    // Scroll down to the bottom using the real scroll container
    await gridModel.scrollToBottom();

    await expect(gridModel.getPokemonCard(151)).toBeVisible({ timeout: 5000 });
    await expect(gridModel.getPokemonCard(1)).not.toBeAttached();
    const bottomCount = await gridModel.pokemonCards.count();
    expect(bottomCount).toBeGreaterThan(0);
    expect(bottomCount).toBeLessThan(151);

    expect(errors).toEqual([]);
  });
});
