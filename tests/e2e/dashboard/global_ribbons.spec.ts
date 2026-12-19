import { expect, test } from '@playwright/test';
import { initializeWithSave } from '../test-utils';

test.describe('Global Ribbon Dashboard', () => {
  test('should not show Global Ribbon Dashboard for Gen 2 saves', async ({ page }) => {
    await initializeWithSave(page, 'tests/fixtures/crystal.sav', './dashboard');
    await expect(page.getByRole('link', { name: /SYS\.G3DB/i })).toBeHidden();
    await expect(page.getByText('GLOBAL RIBBON CHECKLIST')).toBeHidden();
  });

  test.skip('should show Global Ribbon Checklist for Gen 3 saves', async () => {
    // TODO: Implement once a Gen 3 fixture is available.
    // await initializeWithSave(page, 'tests/fixtures/emerald.sav');
    // await page.getByRole('link', { name: /SYS\.DASH/i }).click();
    // await expect(page.getByText('GLOBAL RIBBON CHECKLIST')).toBeVisible();
  });
});
