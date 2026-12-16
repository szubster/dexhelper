import { expect, test } from '@playwright/test';
import { patchGen2Save } from '../helpers/savPatcher';
import { clearStorage, initializeWithSave, waitForSync } from './test-utils';

test.describe('Gen 2 Roamer Dossier Rendering', () => {
  test.beforeEach(async ({ page }) => {
    await clearStorage(page);
  });

  test('renders active Gen 2 roamer correctly with binary-patched save data', async ({ page }) => {
    const saveBytes = patchGen2Save('tests/fixtures/crystal.sav', {
      isCrystal: true,
      roamers: [
        {
          slot: 0,
          speciesId: 243, // Raikou
          level: 40,
          mapGroup: 1,
          mapId: 1,
          hp: 120,
        },
      ],
    });

    await initializeWithSave(page, saveBytes);
    await page.goto('./dashboard');
    await waitForSync(page);

    await expect(page.getByText('Roamer Dossier')).toBeVisible();
    await expect(page.getByText('[ TRACKING ACTIVE ]')).toBeVisible();
    await expect(page.getByText('40').first()).toBeVisible();
    await expect(page.getByText('UNKNOWN')).not.toBeVisible();
    await expect(page.getByText('HP: 120')).toBeVisible();
    await expect(page.getByText('LOC: Olivine City (Group 1, ID 1)').first()).toBeVisible();
  });

  test('renders inactive Gen 2 roamer correctly', async ({ page }) => {
    const saveBytes = patchGen2Save('tests/fixtures/crystal.sav', {
      isCrystal: true,
      roamers: [
        {
          slot: 0,
          speciesId: 244, // Entei
          level: 40,
          mapGroup: 0,
          mapId: 0,
          hp: 0,
        },
      ],
    });

    await initializeWithSave(page, saveBytes);
    await page.goto('./dashboard');
    await waitForSync(page);

    await expect(page.getByText('Roamer Dossier')).toBeVisible();
    await expect(page.getByText('[ INACTIVE ]')).toBeVisible();
  });
});
