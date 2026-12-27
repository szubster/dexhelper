import { expect, test } from '@playwright/test';
import { clearStorage, initializeWithSave, waitForSync } from './test-utils';

test.describe('Lazy Loading Components E2E Tests', () => {
  test.beforeEach(async ({ page }) => {
    await clearStorage(page);
    await initializeWithSave(page, 'tests/fixtures/emerald.sav');
  });

  test('Dashboard route loads lazy components', async ({ page }) => {
    const errors: Error[] = [];
    page.on('pageerror', (exception) => {
      errors.push(exception);
    });

    await page.goto('./dashboard');
    await waitForSync(page);

    const main = page.locator('main');
    // Concrete lazy dashboard chunk markers scoped to <main> (avoids AppHeader chrome like SYS.PWR)
    await expect(main.getByText('SYS.TIME_OVERRIDE', { exact: true })).toBeVisible({ timeout: 10000 });
    await expect(main.getByTestId('rtc-active-clock')).toBeVisible();
    await expect(main.getByText('COMBAT SIMULATION MATRIX', { exact: true })).toBeVisible();
    await expect(main.getByTestId('tactical-skeleton-fallback')).toBeHidden();

    expect(errors).toEqual([]);
  });

  test('Pokemon Details route loads lazy components', async ({ page }) => {
    const errors: Error[] = [];
    page.on('pageerror', (exception) => {
      errors.push(exception);
    });

    await page.goto('./pokemon/25'); // Pikachu
    await waitForSync(page);

    const dialog = page.getByRole('dialog');
    await expect(dialog).toBeVisible({ timeout: 10000 });
    await expect(dialog.getByText('Catch Probability', { exact: true })).toBeVisible({ timeout: 10000 });
    await expect(dialog.getByTestId('evolution-section')).toBeVisible();
    await expect(dialog.getByTestId('location-list')).toBeVisible();
    await expect(dialog.getByTestId('tactical-skeleton-fallback')).toBeHidden();

    expect(errors).toEqual([]);
  });
});
