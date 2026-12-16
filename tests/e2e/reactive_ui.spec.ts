import { expect, test } from '@playwright/test';
import { patchGen1Save } from '../helpers/savPatcher';
import { clearStorage, initializeWithSave, waitForSync } from './test-utils';

test.describe('Reactive UI E2E Verification', () => {
  test('UI header re-renders reactively when a new binary-patched save is uploaded', async ({ page }) => {
    await clearStorage(page);

    const initialSave = patchGen1Save('tests/fixtures/yellow.sav', { trainerName: 'ALPHA' });
    await initializeWithSave(page, initialSave);

    await expect(page.locator('header').getByText('ALPHA').first()).toBeVisible({ timeout: 15000 });

    const updatedSave = patchGen1Save('tests/fixtures/yellow.sav', { trainerName: 'BETA' });
    const fileInput = page.locator('input[type="file"]').first();
    await fileInput.setInputFiles({
      name: 'beta.sav',
      mimeType: 'application/octet-stream',
      buffer: Buffer.from(updatedSave),
    });
    await waitForSync(page);

    await expect(page.locator('header').getByText('BETA').first()).toBeVisible({ timeout: 15000 });
    await expect(page.locator('header').getByText('ALPHA')).toHaveCount(0);
  });
});
