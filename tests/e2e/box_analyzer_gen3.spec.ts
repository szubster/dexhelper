import { expect, test } from '@playwright/test';
import { patchGen3Save } from '../helpers/savPatcher';
import { clearStorage, initializeWithSave, waitForSync } from './test-utils';

test.describe('Gen 3 Box Analyzer Save Parsing Validation E2E', () => {
  test('extracts Gen 3 PC Box stats, excludes Party duplicates, and renders Matrix telemetry', async ({ page }) => {
    test.setTimeout(120000);

    const patchedGen3 = patchGen3Save('tests/fixtures/emerald-vithuang.sav', {
      patchPartySlots: {
        0: {
          pv: 0x00000001,
          otId: 0x11112222,
          speciesId: 150, // Mewtwo (Party only)
          level: 80,
          nickname: 'PARTYONLY',
          otName: 'BRENDAN',
        },
      },
      patchPcSlots: [
        {
          box: 1,
          slot: 0,
          patch: {
            pv: 0x000000ee, // Jolly, Shiny with otId 0x000000ee
            otId: 0x000000ee,
            speciesId: 149, // Dragonite
            nickname: 'SKYACE',
            otName: 'BRENDAN',
            ivs: { hp: 31, atk: 31, def: 31, spd: 31, spAtk: 31, spDef: 31 },
          },
        },
      ],
    });

    await clearStorage(page);
    await initializeWithSave(page, patchedGen3);

    await page.goto('./box-analyzer');
    await waitForSync(page);

    await expect(page.getByText(/Box Search Engine/i)).toBeVisible({ timeout: 15000 });

    // PC Box Pokemon (Dragonite in Box 1) is rendered, while Party-only Mewtwo is excluded
    const dragoniteCard = page.getByRole('button', { name: /View details for Dragonite in Box 1/i }).first();
    await expect(dragoniteCard).toBeVisible({ timeout: 15000 });

    const searchInput = page.getByTestId('multi-box-search-input');
    await searchInput.fill('PARTYONLY');
    await expect(page.getByTestId('multi-box-no-matches')).toBeVisible();

    // Filter to SKYACE and verify parsed Gen 3 IVs, Nature, Hidden Power, and Shiny in Matrix mode
    await searchInput.fill('SKYACE');
    await expect(dragoniteCard).toHaveAttribute('data-match-state', 'highlighted');

    await page.getByTestId('box-analyzer-view-matrix').click();
    const matrix = page.getByTestId('box-analyzer-matrix');
    await expect(matrix).toBeVisible();
    await expect(matrix.getByText('Dragonite', { exact: false })).toBeVisible();
    await expect(matrix.getByText('Jolly', { exact: true })).toBeVisible();
    await expect(matrix.getByText('Dark (70)', { exact: true })).toBeVisible();
    await expect(matrix.getByText('★ SHINY', { exact: true })).toBeVisible();
    await expect(matrix.getByText('186', { exact: true })).toBeVisible();

    // Switch back to Grid and verify navigation carries from=/box-analyzer
    await page.getByTestId('box-analyzer-view-grid').click();
    await dragoniteCard.click();
    await expect(page).toHaveURL(/.*\/pokemon\/149\?from=%2Fbox-analyzer/);
  });
});
