import { expect, test } from '@playwright/test';
import { clearStorage, initializeWithSave } from '../test-utils';

test.describe('Gen 3 Static Encounters Dashboard', () => {
  test('should not show Gen 3 Static Encounters Dashboard for Gen 2 saves', async ({ page }) => {
    await initializeWithSave(page, 'tests/fixtures/crystal.sav', './dashboard');

    await expect(page.getByRole('link', { name: /SYS\.G3DB/i })).toBeHidden();
    await expect(page.getByText('STATIC ENCOUNTERS DB')).toBeHidden();
  });

  test('should show Gen 3 Static Encounters Dashboard for Gen 3 saves', async ({ page }) => {
    await clearStorage(page);
    await initializeWithSave(page, 'tests/fixtures/emerald.sav', './dashboard');
    await expect(page.getByText('STATIC ENCOUNTERS DB')).toBeVisible();
  });
});
