import { expect, test } from '@playwright/test';
import { clearStorage, initializeWithSave, waitForSync } from './test-utils';

test.describe('Assistant Heatmap UI', () => {
  test.beforeEach(async ({ page }) => {
    await clearStorage(page);
  });

  test('should display active route radar when heatmap data exists', async ({ page, isMobile }) => {
    await initializeWithSave(page, 'tests/fixtures/yellow.sav');

    if (isMobile) {
      const assistantLink = page.getByRole('link', { name: 'Assistant' });
      await expect(assistantLink).toBeVisible();
      await assistantLink.click();
    } else {
      const assistantLink = page.getByRole('link', { name: /SYS\.ASST/i });
      await expect(assistantLink).toBeVisible();
      await assistantLink.click();
    }

    await expect(page.getByText(/Wild Encounters/i)).toBeVisible({ timeout: 15000 });

    const routeRadar = page.getByText(/Active Route Radar/i);
    await expect(routeRadar).toBeVisible();

    const areaButtons = page
      .locator('button', { hasText: /AREA/i })
      .first()
      .or(page.locator('button', { hasText: /ROUTE/i }).first())
      .or(page.locator('button', { hasText: /FOREST/i }).first())
      .first();
    await expect(areaButtons).toBeVisible();

    const densityBar = areaButtons.locator('.bg-gradient-to-r');
    await expect(densityBar).toBeVisible();

    await expect(areaButtons.getByText(/\[\d+\]/)).toBeVisible();
    await areaButtons.hover();
  });

  test('should reflect mach/acro bike requirements in UI from Emerald save', async ({ page }) => {
    await initializeWithSave(page, 'tests/fixtures/emerald.sav');
    await page.goto('./assistant');
    await waitForSync(page);

    await expect(page.getByText(/Active Route Radar/i)).toBeVisible({ timeout: 15000 });

    const bikeBadge = page.locator('.flex.gap-1 > div');
    await expect(bikeBadge.first()).toBeVisible({ timeout: 15000 });
  });

  test('should hide route radar when no save data exists', async ({ page }) => {
    await page.goto('./assistant');
    await waitForSync(page);

    await expect(page.getByText(/Active Route Radar/i)).toBeHidden();
  });
});
