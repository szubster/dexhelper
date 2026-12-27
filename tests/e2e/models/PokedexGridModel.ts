import { expect, type Locator, type Page } from '@playwright/test';

export class PokedexGridModel {
  readonly page: Page;
  readonly pokemonCards: Locator;

  constructor(page: Page) {
    this.page = page;
    this.pokemonCards = page.getByTestId('pokedex-card');
  }

  /**
   * Retrieves all secured cards (in party or PC).
   */
  getSecuredCards(): Locator {
    return this.pokemonCards.filter({ has: this.page.locator('.text-emerald-500') });
  }

  /**
   * Retrieves all dex-only cards (owned in dex but not in PC/party).
   */
  getDexOnlyCards(): Locator {
    return this.pokemonCards.filter({ has: this.page.locator('.text-amber-500') });
  }

  /**
   * Waits for the grid to become visible and cards to load.
   */
  async waitForGridToLoad() {
    await expect(this.pokemonCards.first()).toBeVisible();
  }

  /**
   * Retrieves a specific Pokemon card by its Dex ID.
   */
  getPokemonCard(pokemonId: number | string): Locator {
    return this.page.locator(`[data-testid="pokedex-card"][data-pokemon-id="${pokemonId}"]`);
  }

  /**
   * Verifies that a specific Pokemon card is visible.
   */
  async expectCardToBeVisible(pokemonId: number | string) {
    await expect(this.getPokemonCard(pokemonId)).toBeVisible();
  }

  /**
   * Scrolls to the bottom of the virtualized grid scroll container.
   */
  async scrollToBottom() {
    const customScrollbar = this.page.locator('.custom-scrollbar').first();
    if (await customScrollbar.isVisible()) {
      await customScrollbar.evaluate((node) => {
        node.scrollTop = node.scrollHeight;
      });
    } else {
      await this.page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
    }
  }
}
