import { expect, test } from '@playwright/test';
import { initializeWithSave } from './test-utils';

test.describe('Bike Requirement Route Mapping E2E', () => {
  test.beforeEach(async ({ page }) => {
    await initializeWithSave(page, 'tests/fixtures/emerald.sav');
  });

  test('verifies Emerald Smart Route Radar and Mach/Acro bike Safari Zone areas', async ({ page, isMobile }) => {
    if (isMobile) {
      const assistantLink = page.getByRole('link', { name: 'Assistant' });
      await expect(assistantLink).toBeVisible();
      await assistantLink.click();
    } else {
      const assistantLink = page.getByRole('link', { name: /SYS\.ASST/i });
      await expect(assistantLink).toBeVisible();
      await assistantLink.click();
    }

    await page.waitForURL('**/assistant');
    await expect(page.getByText(/Active Route Radar/i)).toBeVisible({ timeout: 15000 });
    await expect(
      page
        .locator('main')
        .getByRole('button', { name: /View Route\d+ details/i })
        .first(),
    ).toBeVisible({
      timeout: 15000,
    });

    await page.goto('./safari-zone');
    await expect(
      page.locator('main').getByRole('heading', { name: 'hoenn-safari-zone-nwmach-bike-area', exact: true }),
    ).toBeVisible({ timeout: 15000 });
    await expect(
      page.locator('main').getByRole('heading', { name: 'hoenn-safari-zone-neacro-bike-area', exact: true }),
    ).toBeVisible({ timeout: 15000 });
  });
});
