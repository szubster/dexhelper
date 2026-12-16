import { expect, test } from '@playwright/test';
import { patchGen2Save } from '../helpers/savPatcher';
import { clearStorage, initializeWithSave } from './test-utils';

test.describe('Pokerus State Exfiltration', () => {
  test.beforeEach(async ({ page }) => {
    await clearStorage(page);
  });

  test('displays pokerus badge for infected pokemon', async ({ page }) => {
    const saveBytes = patchGen2Save('tests/fixtures/gold-pokerus.sav', {
      isCrystal: false,
      patchPartySlots: {
        0: { speciesId: 155, pokerus: { strain: 1, daysRemaining: 10 } },
      },
      pokedexOwned: [155],
      pokedexSeen: [155],
    });
    await initializeWithSave(page, saveBytes);

    // Search for CYNDAQUIL to bring it into the virtualized viewport
    const searchInput = page.getByTestId('search-input');
    await searchInput.click({ force: true });
    await searchInput.fill('CYNDAQUIL');

    // Wait for CYNDAQUIL to appear
    await expect(page.getByText('CYNDAQUIL', { exact: false }).first()).toBeVisible({ timeout: 15000 });

    await page
      .locator('button', { hasText: /CYNDAQUIL/i })
      .first()
      .click();

    // The details dialog or panel should have the badge.
    const badge = page.locator('.tactical-badge', { hasText: '[PKRS INF: 10D]' }).first();
    await expect(badge).toBeVisible();
    await expect(badge).toHaveText('[PKRS INF: 10D]');
  });

  test('displays pokerus badge for PC pokemon', async ({ page }) => {
    // 148 is Dragonair, placed cleanly in PC Box 1 with active Pokerus (strain 1, 15 days)
    const saveBytes = patchGen2Save('tests/fixtures/gold-tid-15051.sav', {
      isCrystal: false,
      clearPcBoxes: true,
      pcBoxMons: [
        {
          box: 1,
          mons: [{ speciesId: 148, level: 45, pokerus: { strain: 1, daysRemaining: 15 } }],
        },
      ],
      pokedexOwned: [148],
      pokedexSeen: [148],
    });
    await initializeWithSave(page, saveBytes);

    // Search for DRAGONAIR to bring it into the virtualized viewport
    const searchInput = page.getByTestId('search-input');
    await searchInput.click({ force: true });
    await searchInput.fill('DRAGONAIR');

    // Wait for the PC list to render
    await expect(page.getByText('DRAGONAIR', { exact: false }).first()).toBeVisible({ timeout: 15000 });

    await page
      .locator('button', { hasText: /DRAGONAIR/i })
      .first()
      .click();

    // The details dialog or panel should have the badge.
    const badge = page.locator('.tactical-badge', { hasText: '[PKRS INF: 15D]' }).first();
    await expect(badge).toBeVisible();
    await expect(badge).toHaveText('[PKRS INF: 15D]');
  });

  test('displays uninfected pokerus badge for pokemon with strain 0', async ({ page }) => {
    // 160 is Feraligatr (party slot 0): raw byte 0x01 decodes to { strain: 0, daysRemaining: 1 },
    // which exercises PokerusBadge's strain === 0 branch via the real binary parser.
    const saveBytes = patchGen2Save('tests/fixtures/gold-tid-15051.sav', {
      isCrystal: false,
      patchPartySlots: {
        0: { pokerus: { strain: 0, daysRemaining: 1 } },
      },
    });
    await initializeWithSave(page, saveBytes);

    const searchInput = page.getByTestId('search-input');
    await searchInput.click({ force: true });
    await searchInput.fill('FERALIGATR');

    await expect(page.getByText('FERALIGATR', { exact: false }).first()).toBeVisible({ timeout: 15000 });

    await page
      .locator('button', { hasText: /FERALIGATR/i })
      .first()
      .click();

    const badge = page.locator('.tactical-badge', { hasText: '[PKRS STRN: 0]' }).first();
    await expect(badge).toBeVisible();
    await expect(badge).toHaveText('[PKRS STRN: 0]');
  });

  test('displays cured pokerus badge for pokemon with strain > 0 but daysRemaining = 0', async ({ page }) => {
    // 176 is Togetic (party slot 1), binary-patched as cured (0x30: strain 3, 0 days remaining)
    const saveBytes = patchGen2Save('tests/fixtures/gold-tid-15051.sav', {
      isCrystal: false,
      patchPartySlots: {
        1: { pokerus: { strain: 3, daysRemaining: 0 } },
      },
    });
    await initializeWithSave(page, saveBytes);

    const searchInput = page.getByTestId('search-input');
    await searchInput.click({ force: true });
    await searchInput.fill('TOGETIC');

    await expect(page.getByText('TOGETIC', { exact: false }).first()).toBeVisible({ timeout: 15000 });

    await page
      .locator('button', { hasText: /TOGETIC/i })
      .first()
      .click();

    const badge = page.locator('.tactical-badge', { hasText: '[PKRS CURED]' }).first();
    await expect(badge).toBeVisible();
    await expect(badge).toHaveText('[PKRS CURED]');
  });
});

test.describe('Pokerus Spread Planner', () => {
  test.beforeEach(async ({ page }) => {
    await clearStorage(page);
  });

  test('displays spread planner when party has pokerus, showing warnings and risk suggestions', async ({ page }) => {
    const saveBytes = patchGen2Save('tests/fixtures/gold-tid-15051.sav', {
      isCrystal: false,
      party: [
        { speciesId: 1, level: 20, nickname: 'BULBASAUR', pokerus: { strain: 1, daysRemaining: 1 } },
        { speciesId: 2, level: 21, nickname: 'IVYSAUR', pokerus: null },
        { speciesId: 3, level: 32, nickname: 'VENUSAUR', pokerus: { strain: 1, daysRemaining: 0 } },
      ],
      pokedexOwned: [1, 2, 3],
      pokedexSeen: [1, 2, 3],
    });
    await initializeWithSave(page, saveBytes);

    const searchInput = page.getByTestId('search-input');
    await searchInput.click({ force: true });
    await searchInput.fill('BULBASAUR');
    await expect(page.getByText('BULBASAUR', { exact: false }).first()).toBeVisible({ timeout: 15000 });

    await page
      .locator('button', { hasText: /BULBASAUR/i })
      .first()
      .click();

    const planner = page
      .locator('.tactical-panel')
      .filter({ hasText: /Pokérus Spread Planner/i })
      .first();
    await expect(planner).toBeVisible({ timeout: 5000 });

    await expect(planner.getByText('[WARNING]')).toBeVisible();
    await expect(planner.getByText('Clock approaching midnight. Curing possible.')).toBeVisible();

    const bulbaRow = planner.locator('> div > div').filter({ hasText: '#1' }).first();
    await expect(bulbaRow).toBeVisible();
    await expect(bulbaRow).toContainText('BULBASAUR');
    await expect(bulbaRow.locator('.tactical-badge', { hasText: '[PKRS INF: 1D]' })).toBeVisible();

    const ivyRow = planner.locator('> div > div').filter({ hasText: '#2' }).first();
    await expect(ivyRow).toContainText('IVYSAUR');
    await expect(ivyRow.getByText('[AT RISK]')).toBeVisible();

    const venuRow = planner.locator('> div > div').filter({ hasText: '#3' }).first();
    await expect(venuRow).toContainText('VENUSAUR');
    await expect(venuRow.locator('.tactical-badge', { hasText: '[PKRS CURED]' })).toBeVisible();

    // Move Bulbasaur down
    await bulbaRow.locator('button[aria-label*="down"]').first().click();

    // Now Slot 1: Ivysaur, Slot 2: Bulbasaur
    const newIvyRow = planner.locator('> div > div').filter({ hasText: '#1' }).first();
    await expect(newIvyRow).toBeVisible();
    await expect(newIvyRow).toContainText('IVYSAUR');
    await expect(newIvyRow.getByText('[AT RISK]')).toBeVisible();

    const newBulbaRow = planner.locator('> div > div').filter({ hasText: '#2' }).first();
    await expect(newBulbaRow).toBeVisible();
    await expect(newBulbaRow).toContainText('BULBASAUR');

    // Move Bulbasaur down again
    await newBulbaRow.locator('button[aria-label*="down"]').first().click();

    // Now Slot 1: Ivysaur, Slot 2: Venusaur, Slot 3: Bulbasaur
    const finalIvyRow = planner.locator('> div > div').filter({ hasText: '#1' }).first();
    await expect(finalIvyRow).toBeVisible();
    await expect(finalIvyRow).toContainText('IVYSAUR');
    await expect(finalIvyRow.getByText('[AT RISK]')).toBeHidden();

    const finalVenuRow = planner.locator('> div > div').filter({ hasText: '#2' }).first();
    await expect(finalVenuRow).toBeVisible();
    await expect(finalVenuRow).toContainText('VENUSAUR');
  });
});
