import { expect, test } from '@playwright/test';
import { patchGen2Save } from '../helpers/savPatcher';
import { clearStorage, initializeWithSave } from './test-utils';

const BASE_GOLD_FIXTURE = 'tests/fixtures/saves/gen2/Pokemon Gold - TID 15051.sav';

test.describe('Gen 2 Breeding Dashboard - DV Overlap and Shiny Odds', () => {
  test.beforeEach(async ({ page }) => {
    await clearStorage(page);
  });

  test('should not show breeding pairs due to DV overlap (Incest Prevention)', async ({ page }) => {
    const saveBytes = patchGen2Save(BASE_GOLD_FIXTURE, {
      isCrystal: false,
      clearPcBoxes: true,
      party: [
        { speciesId: 25, level: 25, dvs: { atk: 15, def: 10, spd: 10, spc: 10 } },
        { speciesId: 25, level: 25, dvs: { atk: 7, def: 10, spd: 10, spc: 10 } },
      ],
      pokedexOwned: [25],
      pokedexSeen: [25],
    });
    await initializeWithSave(page, saveBytes);
    await page.goto('./dashboard');

    await expect(page.getByText('NO SHINY CARRIER BREEDING PAIRS AVAILABLE').first()).toBeVisible({ timeout: 15000 });
  });

  test('should show shiny odds correctly for a valid pair', async ({ page }) => {
    const saveBytes = patchGen2Save(BASE_GOLD_FIXTURE, {
      isCrystal: false,
      clearPcBoxes: true,
      party: [
        { speciesId: 25, level: 25, dvs: { atk: 15, def: 10, spd: 10, spc: 10 } }, // Shiny Male Pikachu
        { speciesId: 132, level: 25, dvs: { atk: 7, def: 5, spd: 10, spc: 12 } }, // Non-shiny Ditto
      ],
      pokedexOwned: [25, 132],
      pokedexSeen: [25, 132],
    });
    await initializeWithSave(page, saveBytes);
    await page.goto('./dashboard');

    await expect(page.getByText('OPTIMAL BREEDING PAIRS').first()).toBeVisible({ timeout: 15000 });

    const panel = page.locator('.tactical-panel').filter({ hasText: 'OPTIMAL BREEDING PAIRS' }).first();
    await expect(panel).toBeVisible();

    const textContent = await panel.textContent();
    expect(textContent).toContain('MALE ODDS:1/64');
    expect(textContent).toContain('FEMALE ODDS:1/64');
  });

  test('should manually select breeding parents and calculate shiny odds', async ({ page }) => {
    const saveBytes = patchGen2Save(BASE_GOLD_FIXTURE, {
      isCrystal: false,
      clearPcBoxes: true,
      party: [
        { speciesId: 25, level: 25, dvs: { atk: 15, def: 10, spd: 10, spc: 10 } },
        { speciesId: 132, level: 25, dvs: { atk: 7, def: 5, spd: 10, spc: 12 } },
      ],
      pokedexOwned: [25, 132],
      pokedexSeen: [25, 132],
    });
    await initializeWithSave(page, saveBytes);
    await page.goto('./dashboard');
    const manualPanel = page.locator('.tactical-panel').filter({ hasText: 'MANUAL PAIR EVALUATION' }).first();
    await expect(manualPanel).toBeVisible({ timeout: 15000 });

    const dropdowns = manualPanel.locator('.tactical-select');
    await dropdowns.nth(0).selectOption({ index: 1 });
    await dropdowns.nth(1).selectOption({ index: 2 });

    await expect(page.getByText('MALE OFFSPRING: 1/64').first()).toBeVisible({ timeout: 15000 });
  });
});
