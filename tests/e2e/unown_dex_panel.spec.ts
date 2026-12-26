import { expect, type Locator, type Page, test } from '@playwright/test';
import { patchGen2Save } from '../helpers/savPatcher';
import { initializeWithSave } from './test-utils';

const UNOWN_PANEL_TITLE = '[ UNOWN DATABASE ]';
const UNOWN_MODAL_NAME = /Details for Unown/i;

// Matches the current parser formula in src/engine/saveParser/parsers/gen2.ts (`value % 28`).
const UNOWN_FORM_A_DVS = { atk: 0, def: 0, spd: 0, spc: 0 }; // value = 0 -> 'A'
const UNOWN_FORM_Z_DVS = { atk: 0, def: 2, spd: 4, spc: 2 }; // 0x0242 (578), value = 25 -> 'Z'

function getUnownPanel(page: Page): Locator {
  return page.locator('.tactical-panel').filter({ hasText: UNOWN_PANEL_TITLE });
}

function getUnownTile(panel: Locator, page: Page, letter: string): Locator {
  return panel.locator('div.grid > div').filter({ has: page.getByText(letter, { exact: true }) });
}

test.describe('UnownDexPanel (Gen 2)', () => {
  test('shows acquired Unown forms from party and PC and deduplicates repeats', async ({ page }) => {
    const patchedSave = patchGen2Save('tests/fixtures/crystal.sav', {
      isCrystal: true,
      party: [{ speciesId: 201, nickname: 'UNOWNA', dvs: UNOWN_FORM_A_DVS }],
      clearPcBoxes: true,
      pcBoxMons: [
        {
          box: 1,
          mons: [
            { speciesId: 201, nickname: 'UNOWNZ', dvs: UNOWN_FORM_Z_DVS },
            { speciesId: 201, nickname: 'UNOWNA2', dvs: UNOWN_FORM_A_DVS },
          ],
        },
      ],
    });

    await initializeWithSave(page, patchedSave, './pokemon/201');
    await expect(page.getByRole('dialog', { name: UNOWN_MODAL_NAME })).toBeVisible();

    const panel = getUnownPanel(page);
    await expect(panel).toBeVisible();
    await expect(panel).toContainText('2 / 26 FORMS ACQUIRED');
    await expect(panel.locator('div.grid > div')).toHaveCount(26);
    await expect(panel.getByText('[ ACQUIRED ]')).toHaveCount(2);
    await expect(panel.getByText('[ ENCRYPTED ]')).toHaveCount(24);
    await expect(getUnownTile(panel, page, 'A')).toContainText('[ ACQUIRED ]');
    await expect(getUnownTile(panel, page, 'Z')).toContainText('[ ACQUIRED ]');
    await expect(getUnownTile(panel, page, 'B')).toContainText('[ ENCRYPTED ]');
  });

  test('shows 0 / 26 forms when Gen 2 save has no Unown', async ({ page }) => {
    const patchedSave = patchGen2Save('tests/fixtures/gold.sav', {
      isCrystal: false,
      party: [{ speciesId: 25, nickname: 'PIKA' }],
      clearPcBoxes: true,
    });

    await initializeWithSave(page, patchedSave, './pokemon/201');
    await expect(page.getByRole('dialog', { name: UNOWN_MODAL_NAME })).toBeVisible();

    const panel = getUnownPanel(page);
    await expect(panel).toBeVisible();
    await expect(panel).toContainText('0 / 26 FORMS ACQUIRED');
    await expect(panel.getByText('[ ACQUIRED ]')).toHaveCount(0);
    await expect(panel.getByText('[ ENCRYPTED ]')).toHaveCount(26);
  });

  test('hides UnownDexPanel on Gen 2 non-Unown species pages', async ({ page }) => {
    const patchedSave = patchGen2Save('tests/fixtures/crystal.sav', {
      isCrystal: true,
      party: [{ speciesId: 201, nickname: 'UNOWNA', dvs: UNOWN_FORM_A_DVS }],
      clearPcBoxes: true,
    });

    await initializeWithSave(page, patchedSave, './pokemon/25');
    await expect(page.getByRole('dialog', { name: /Details for Pikachu/i })).toBeVisible();
    await expect(getUnownPanel(page)).toBeHidden();
  });

  test('hides UnownDexPanel on Gen 1 saves at /pokemon/201', async ({ page }) => {
    await initializeWithSave(page, 'tests/fixtures/yellow.sav', './pokemon/201');
    await expect(page.getByRole('dialog', { name: UNOWN_MODAL_NAME })).toBeVisible();
    await expect(getUnownPanel(page)).toBeHidden();
  });

  test('hides UnownDexPanel on Gen 3 saves at /pokemon/201', async ({ page }) => {
    await initializeWithSave(page, 'tests/fixtures/emerald.sav', './pokemon/201');
    await expect(page.getByRole('dialog', { name: UNOWN_MODAL_NAME })).toBeVisible();
    await expect(getUnownPanel(page)).toBeHidden();
  });
});
